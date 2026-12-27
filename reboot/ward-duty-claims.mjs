// Contractual completed ward shifts are distinct from next settlement's raw
// volume. Collect actual dated receivables, never an assumed coarse workweek.
import {payNamedWage} from './named-income.mjs';
import {pay} from './market.mjs';
import {actionUnits,WORK_DAYS_PER_WEEK} from './action-time.mjs';
export const WARD_DUTY_RATE=6,WARD_DUTY_FULL_UNITS=WORK_DAYS_PER_WEEK*32;
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const alive=p=>p&&!p.dead&&!p.departed;
const amountFor=units=>Math.floor(WARD_DUTY_RATE*units/WARD_DUTY_FULL_UNITS);
const outstanding=c=>c.amount-c.paid;
function book(w){return w.earnedDuty??={claims:[],closedThroughWeek:0,closedClaims:0,closedPaid:0};}
function valid(c){return [c.person,c.earnedWeek,c.units,c.amount,c.paid].every(whole)&&c.earnedWeek>0&&c.dueWeek===c.earnedWeek+1&&c.units<=WARD_DUTY_FULL_UNITS&&c.units%actionUnits('work')===0&&c.amount===amountFor(c.units)&&c.paid<=c.amount&&[c.ordinaryPaid??0,c.extraPaid??0].every(whole)&&c.paid===(c.ordinaryPaid??0)+(c.extraPaid??0)&&(c.paid?whole(c.lastPaidWeek)&&c.lastPaidWeek>=c.dueWeek:c.lastPaidWeek===undefined);}
function check(b){if(!b||!Array.isArray(b.claims)||!whole(b.closedThroughWeek)||!whole(b.closedClaims)||!whole(b.closedPaid)||b.claims.some(c=>!valid(c)))throw Error('Invalid cooperative earned duty ledger');const keys=b.claims.map(c=>c.person+':'+c.earnedWeek);if(new Set(keys).size!==keys.length)throw Error('Duplicate cooperative earned duty claim');}
export function outstandingWardDutyClaims(w,throughWeek=Infinity){const b=w.earnedDuty;if(!b)return 0;check(b);return b.claims.reduce((n,c)=>n+(c.dueWeek<=throughWeek?outstanding(c):0),0);}
export function recordWardDutyClaim(s,p,i){
 if(!s.cooperativeEarnedDutyClaims)return null;
 const r=p.wardWorkEarned,w=s.wards[i];
 if(!r||r.ward!==i||!w||s.people[p.id]!==p||![s.week,s.week-1].includes(r.week))return null;
 const units=r.units,amount=amountFor(units);
 if(!whole(units)||units>WARD_DUTY_FULL_UNITS||units%actionUnits('work')!==0)throw Error('Invalid recorded cooperative duty');
 if(!amount)return null;
 const b=book(w);check(b);
 if(r.week<=b.closedThroughWeek)throw Error('Closed cooperative duty cannot be reopened');
 let c=b.claims.find(c=>c.person===p.id&&c.earnedWeek===r.week);
 if(!c){c={person:p.id,earnedWeek:r.week,dueWeek:r.week+1,units,amount,paid:0};b.claims.push(c);}
 else if(c.units!==units){if(c.paid||r.week!==s.week||units<c.units)throw Error('Invalid change to earned cooperative duty');c.units=units;c.amount=amount;}
 return c;
}
export function prepareWardDutyClaims(s,i){
 const w=s.wards[i],b=w.earnedDuty;if(!s.cooperativeEarnedDutyClaims){if(b)throw Error('Saved cooperative earned duty ledger cannot silently revert');return;}
 if(b){check(b);if(b.claims.some(c=>!s.people[c.person]))throw Error('Unknown cooperative duty claimant');if(b.last?.week>=s.week)throw Error('Cooperative duty already settled');}
 // Recognize actual previous-week duty from a save opened midweek. Current
 // normally paid history is not inferred from appointments or aggregate jobs.
 for(const p of s.people)if(p.wardWorkEarned?.week===s.week-1&&p.wardWorkEarned.ward===i)recordWardDutyClaim(s,p,i);
}
export function creditWardDutyOrdinaryPayment(s,i,p,paid){
 if(!s.cooperativeEarnedDutyClaims||!paid)return;
 const b=s.wards[i].earnedDuty;
 const c=b?.claims.find(c=>c.person===p.id&&c.dueWeek===s.week);
 if(!c)return;
 const matched=Math.min(paid,outstanding(c));
 if(matched){c.paid+=matched;c.ordinaryPaid=(c.ordinaryPaid??0)+matched;c.lastPaidWeek=s.week;}
}
function recipient(s,id){
 const visited=new Set();let actor=s.people[id],estate;
 while(actor?.dead){
  if(visited.has(actor.id))return null;visited.add(actor.id);
  estate=s.estateRegistry?.filter(e=>e.subject.id===actor.id).at(-1);
  if(!estate)return null;
  // Detailed town custody is explicit; the existing background probate route
  // transfers heirless cash to the town, evidenced by its settled record.
  if(estate.settlement.recipient==null)return estate.settlement.custody==='town'||estate.mode==='background'?{account:s.town,estate:estate.id}:null;
  actor=s.people[estate.settlement.recipient];
 }
 return alive(actor)?{account:actor,...(estate?{estate:estate.id}:{})}:null;
}
export function settleWardDutyClaims(s,i,budgetAfterOrdinary){
 if(!s.cooperativeEarnedDutyClaims)return {};
 const w=s.wards[i],b=w.earnedDuty;if(!b)return {};
 check(b);if(b.claims.some(c=>!s.people[c.person]))throw Error('Unknown cooperative duty claimant');if(b.last?.week>=s.week)throw Error('Cooperative duty already settled');
 if(!whole(budgetAfterOrdinary))throw Error('Invalid remaining cooperative wage budget');
 let paidTotal=0,applied=0;const payments=[];
 const due=b.claims.filter(c=>c.dueWeek<=s.week).sort((a,b)=>a.dueWeek-b.dueWeek||a.person-b.person);
 for(const c of due){
  if(!outstanding(c))continue;
  const target=recipient(s,c.person),amount=Math.min(w.cash,outstanding(c));if(!target||!amount)continue;
  const p=s.people[c.person];
  if(target.estate)pay(w,target.account,amount,'cooperative earned duty estate');
  else payNamedWage(s,w,p,amount,'cooperative earned duty payroll','cooperative',i);
  c.paid+=amount;c.extraPaid=(c.extraPaid??0)+amount;c.lastPaidWeek=s.week;
  paidTotal+=amount;
  // A newly due claim shares the same representative current payroll
  // envelope if it remains. An older arrear is separate from this week's
  // intended payroll, but its real payment still uses cash.
  const currentApplied=c.dueWeek===s.week?Math.min(amount,budgetAfterOrdinary-applied):0;applied+=currentApplied;
  const payment={person:c.person,earnedWeek:c.earnedWeek,paid:amount,applied:currentApplied,recipient:target.account===s.town?'town':target.account.id,...(target.estate?{estate:target.estate}:{})};payments.push(payment);
  if(!target.estate&&c.dueWeek===s.week){
   if(p.lastWardPay?.week===s.week&&p.lastWardPay.ward===i)p.lastWardPay.amount+=amount;
   else p.lastWardPay={week:s.week,ward:i,amount,units:c.units,fullWage:WARD_DUTY_RATE};
   if(p.wardJob?.ward===i)p.wardJob.earned+=amount;
  }
 }
 const ordinaryPaid=due.filter(c=>c.dueWeek===s.week).reduce((n,c)=>n+(c.ordinaryPaid??0),0);
 const dueOutstanding=due.reduce((n,c)=>n+outstanding(c),0);
 const closedThrough=Math.max(b.closedThroughWeek,s.week-5);
 const closed=b.claims.filter(c=>c.earnedWeek<=closedThrough&&!outstanding(c));
 b.closedThroughWeek=closedThrough;b.closedClaims+=closed.length;b.closedPaid+=closed.reduce((n,c)=>n+c.paid,0);
 b.claims=b.claims.filter(c=>!closed.includes(c));b.last={week:s.week,ordinaryPaid,extraPaid:paidTotal,appliedToCurrentBudget:applied,outstanding:dueOutstanding,payments};check(b);
 return paidTotal?{earnedDutyPayroll:paidTotal,earnedDutyBudgetApplied:applied,earnedDutyPayments:payments}:{};
}
