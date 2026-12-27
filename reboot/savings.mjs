// A municipal counter offers the mutual bank's fully backed personal savings
// service. Existing bank operating cash is distinct from deposits. The clerk's
// actual municipal work reservation supplies the service, not a new employee.
import { clockUnits, forced, isOccupied } from './action-time.mjs';
import { publicDeskSlot, visitDesk } from './public-desk.mjs';
import { pay } from './market.mjs';

const alive = p => p && !p.dead && !p.departed;
export const savingsBalance = (s,p) => s.bank?.savings?.accounts[p.id]?.balance ?? 0;
const vault = s => s.bank.savings ??= {cash:0, accounts:{}, interestPercent:2};
export function verifySavings(s){
 const v=s.bank?.savings;if(!v)return true;
 if(!Number.isSafeInteger(v.cash)||v.cash<0||!Number.isSafeInteger(v.interestPercent)||v.interestPercent<0||v.interestPercent>100)throw Error('Invalid savings vault');
 let total=0;
 for(const [id,a] of Object.entries(v.accounts)){
  if(!Number.isSafeInteger(a.balance)||a.balance<=0||!alive(s.people[id]))throw Error('Invalid savings owner or amount');
  total+=a.balance;
 }
 if(total!==v.cash)throw Error('Savings cash does not match customer claims');
 return true;
}
export function savingsView(s,p){
 if(s.people[p?.id]!==p)throw Error('Choose an actual account owner');
 const q=publicDeskSlot(s,p),available=!s.gameOver&&!!q&&q!==p&&alive(p)&&!!p.rep&&p.age>=18&&!p.sick&&!forced(p)&&!isOccupied(p,clockUnits(s))&&!(p.restrictedUntil>clockUnits(s));
 return {balance:savingsBalance(s,p),available,rate:s.bank?.savings?.interestPercent??2,
  location:'Old Borough municipal savings counter',
  ...(available?{clerk:q.name}:{}),
  ...(p.lastSavingsReceipt?{receipt:{...p.lastSavingsReceipt}}:{})};
}
export function savingsTransaction(s,p,line,advance){
 const [command,amount,...rest]=line.trim().split(/\s+/),n=Number(amount);
 if(!['bankdeposit','bankwithdraw'].includes(command)||rest.length||!/^\d+$/.test(amount??'')||!Number.isSafeInteger(n)||n<1)throw Error('Choose a positive whole-penny amount');
 if(s.people[p?.id]!==p||!alive(p)||p.age<18||!p.rep||p.sick||forced(p)||isOccupied(p,clockUnits(s))||p.restrictedUntil>clockUnits(s))throw Error('The account owner is unavailable');
 const deposit=command==='bankdeposit';
 const available=()=>deposit?p.cash:savingsBalance(s,p);
 if(available()<n)throw Error('Insufficient funds');
 verifySavings(s);
 const q=visitDesk(s,p,advance);
 if(available()<n||!alive(p)||s.people[p.id]!==p)throw Error('Savings transaction interrupted');
 const v=vault(s);
 if(deposit){pay(p,v,n,'personal savings deposit');(v.accounts[p.id]??={balance:0}).balance+=n;}
 else{pay(v,p,n,'personal savings withdrawal');v.accounts[p.id].balance-=n;if(!v.accounts[p.id].balance)delete v.accounts[p.id];}
 const receipt={kind:deposit?'deposit':'withdrawal',amount:n,balance:savingsBalance(s,p),clerk:q.id,clerkName:q.name,unit:clockUnits(s)};
 p.lastSavingsReceipt=receipt;
 (v.journal??=[]).push({owner:p.id,...receipt});
 verifySavings(s);
 return receipt;
}
// Interest is a funded bank expense, not currency creation. No claim to an
// unfunded dividend; if reserves are short, proportional allocation rounds
// downward and the actual credited amount is recorded. No effect if unused.
export function settleSavings(s){
 const v=s.bank?.savings;if(!v||s.week%52!==0)return;
 verifySavings(s);
 const due=Object.entries(v.accounts).map(([id,a])=>[id,Math.floor(a.balance*v.interestPercent/100)]);
 const sum=due.reduce((n,[,d])=>n+d,0),budget=Math.min(s.bank.cash,sum);
 if(!sum)return;
 for(const [id,d] of due){const paid=Math.floor(d*budget/sum);if(!paid)continue;pay(s.bank,v,paid,'savings interest');v.accounts[id].balance+=paid;v.accounts[id].lastInterest={week:s.week,paid};(v.journal??=[]).push({owner:Number(id),kind:'interest',amount:paid,balance:v.accounts[id].balance,week:s.week});}
 verifySavings(s);
}
export function inheritSavings(s,p,heir){
 const v=s.bank?.savings;if(!v?.accounts[p.id])return;
 const amount=v.accounts[p.id].balance;
 (v.accounts[heir.id]??={balance:0}).balance+=amount;delete v.accounts[p.id];
 const receipt={kind:"inheritance",amount,balance:v.accounts[heir.id].balance,unit:clockUnits(s)};
 (v.journal??=[]).push({owner:heir.id,previousOwner:p.id,...receipt});
 heir.lastSavingsReceipt=receipt;
 verifySavings(s);
 return amount;
}


// Unclaimed personal deposits are actual cash, not an additional estate wallet.
export function custodyUnclaimedSavings(s,p){
 const v=s.bank?.savings;if(!v?.accounts[p.id])return 0;
 const amount=v.accounts[p.id].balance;
 pay(v,s.town,amount,'unclaimed savings estate custody');
 delete v.accounts[p.id];
 (v.journal??=[]).push({owner:p.id,kind:'unclaimed estate custody',amount,balance:0,unit:clockUnits(s),recipient:'town'});
 verifySavings(s);
 return amount;
}
