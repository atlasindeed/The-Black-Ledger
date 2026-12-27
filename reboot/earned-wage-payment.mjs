// Shared cash settlement for an already established actual earned-wage
// obligation. Accrual, contracts, precedence, recipients and ledger history
// remain the employer-specific policies.
import {pay} from './market.mjs';
import {payNamedWage} from './named-income.mjs';
const whole=n=>Number.isSafeInteger(n)&&n>=0;
export function validEarnedWageClaim(c){
 return !!c&&[c.person,c.dueWeek,c.amount,c.paid].every(whole)&&c.paid<=c.amount;
}
export function earnedWageOutstanding(c){
 if(!validEarnedWageClaim(c))throw Error('Invalid earned wage claim');
 return c.amount-c.paid;
}
// Credit a receipt that has already been paid through ordinary payroll.
// Existing receipts may include a separate wage, so do not credit beyond
// the remaining obligation or make a second cash transfer.
export function creditEarnedWageReceipt(c,actualPaid){
 if(!whole(actualPaid))throw Error('Invalid actual earned wage receipt');
 const credited=Math.min(actualPaid,earnedWageOutstanding(c));
 c.paid+=credited;
 return credited;
}
export function settleEarnedWagePayment(s,employer,c,{resolve,namedCategory,estateCategory,channel,employerId}){
 const outstanding=earnedWageOutstanding(c);
 if(!whole(s.week))throw Error('Invalid earned wage settlement week');
 if(c.dueWeek>s.week||!outstanding)return null;
 if(!whole(employer.cash))throw Error('Invalid earned wage employer cash');
 const amount=Math.min(employer.cash,outstanding);
 if(!amount)return null;
 // Caller owns recipient policy (including what an unresolved estate does).
 // A resolver returns an actual account with direct=true only for the original
 // live worker. Returning null leaves the claim unpaid.
 const target=resolve(c.person);
 if(!target)return null;
 if(!target.account||typeof target.direct!=='boolean')throw Error('Invalid earned wage payment recipient');
 if(target.direct){
  if(s.people[c.person]!==target.account||target.account.dead||target.account.departed)throw Error('Invalid direct earned wage claimant');
  payNamedWage(s,employer,target.account,amount,namedCategory,channel,employerId);
 }else{
  if(target.account!==s.town&&(s.people[target.account.id]!==target.account||target.account.dead||target.account.departed))throw Error('Invalid earned wage estate account');
  pay(employer,target.account,amount,estateCategory);
 }
 // Mark paid only after the actual transfer succeeds. Policy-specific dated
 // receipt metadata, ordering and history are maintained by the caller.
 c.paid+=amount;
 return {amount,target};
}
