import {WORK_DAYS_PER_WEEK,clockUnits} from './action-time.mjs';
import {lawfulStandaloneFirm} from './market.mjs';
import {validEarnedWageClaim,earnedWageOutstanding,settleEarnedWagePayment} from './earned-wage-payment.mjs';
import {eligibleRelation} from './estate-evidence.mjs';
import {event} from './actor-records.mjs';

const FULL=WORK_DAYS_PER_WEEK*32,whole=n=>Number.isSafeInteger(n)&&n>=0;
const alive=p=>p&&!p.dead&&!p.departed;
const rows=b=>b?.firmWageClaims||[];
function verify(b){
 const seen=new Set();
 for(const r of rows(b)){
  const key=r.person+':'+r.dueWeek;
  if(!validEarnedWageClaim(r)||r.firm!==b.id||![r.earnedWeek,r.receiptUnit,r.contractDue,r.paidAtPayroll,r.recordedWorkUnits].every(whole)||r.dueWeek!==r.earnedWeek+1||r.recordedWorkUnits<FULL||r.amount!==r.contractDue-r.paidAtPayroll||r.amount<=0||seen.has(key)||!Array.isArray(r.payments)||r.payments.some(p=>![p.week,p.unit,p.amount,p.recipient].every(whole)||!p.amount||p.week<r.dueWeek||!['worker','estate'].includes(p.kind))||r.payments.reduce((n,p)=>n+p.amount,0)!==r.paid)throw Error('Invalid standing firm wage claim');
  seen.add(key);
 }
}
export function outstandingFirmWages(b){verify(b);return rows(b).reduce((n,r)=>n+earnedWageOutstanding(r),0);}
// Accrue only a new, actually recorded full-week standard appointment. Do
// not infer unpaid historical wages or future attendance from old receipts.
export function recordStandingFirmClaims(s,b,receipt){
 if(s.ordinaryFirmWageClaims!==true||!s.clock||!lawfulStandaloneFirm(b)||receipt.week!==s.week||receipt.unit!==clockUnits(s))return;
 verify(b);
 for(const p of receipt.employees){
  if(!whole(p.recordedWorkUnits)||p.recordedWorkUnits<FULL||!whole(p.due)||!whole(p.paid)||p.due<=p.paid)continue;
  const r={firm:b.id,person:p.person,earnedWeek:s.week-1,dueWeek:s.week,receiptUnit:receipt.unit,contractDue:p.due,paidAtPayroll:p.paid,recordedWorkUnits:p.recordedWorkUnits,amount:p.due-p.paid,paid:0,payments:[]};
  if(rows(b).some(x=>x.person===r.person&&x.dueWeek===r.dueWeek))throw Error('Duplicate standing firm wage claim');
  (b.firmWageClaims??=[]).push(r);
  event(s,b.name+' recorded unpaid earned wages','standing firm wage claim',[r.person,b.owner],{firm:b.id,person:r.person,earnedWeek:r.earnedWeek,dueWeek:r.dueWeek,amount:r.amount});
 }
}
function recipient(s,id){
 const p=s.people[id];if(alive(p))return {account:p,direct:true,kind:'worker'};
 if(!p?.dead)return null;
 const estate=s.estateRegistry?.filter(e=>e.subject?.id===id).at(-1),heirId=estate?.settlement?.recipient;
 const candidate=estate?.candidates?.find(q=>q.id===heirId),heir=s.people[heirId];
 if(candidate&&alive(heir)&&eligibleRelation(estate,candidate))return {account:heir,direct:false,kind:'estate',estate:estate.id};
 return null;
}
// The employer is the registered firm account, not its shareholders. Claims
// continue to bind that same firm if title or the campaign option changes.
export function settleStandingFirmClaims(s,b){
 if(!s.clock||!rows(b).length)return 0;
 verify(b);let total=0;
 for(const r of rows(b)){
  const paid=settleEarnedWagePayment(s,b,r,{resolve:id=>recipient(s,id),namedCategory:'standing wage arrears',estateCategory:'standing wage estate',channel:'standing firm',employerId:b.id});
  if(!paid)continue;
  const {amount,target}=paid;
  r.payments.push({week:s.week,unit:clockUnits(s),amount,recipient:target.account.id,kind:target.kind,...(target.estate?{estate:target.estate}:{})});total+=amount;
  event(s,b.name+' paid an earned wage claim','standing firm wage payment',[r.person,target.account.id,b.owner],{firm:b.id,person:r.person,recipient:target.account.id,dueWeek:r.dueWeek,amount,remaining:earnedWageOutstanding(r)});
 }
 return total;
}
export function firmWageClaimView(b,person=null){
 verify(b);return rows(b).filter(r=>person==null||r.person===person).map(r=>({person:r.person,earnedWeek:r.earnedWeek,dueWeek:r.dueWeek,amount:r.amount,paid:r.paid,outstanding:earnedWageOutstanding(r)}));
}
