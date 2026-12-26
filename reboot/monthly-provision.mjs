// Full-world scheduled adults receive a periodic provision need, not a
// fabricated purchase. Pending needs are distinct from sustained hunger.
import {clockUnits,UNITS_PER_DAY} from './action-time.mjs';
export const monthlyProvisionEnabled=s=>!!(s.clock&&s.premiseWorld?.enabled&&s.monthlyProvisionPolicy===true);
export const pendingMonthlyProvision=p=>p.monthlyProvision?.status==='pending';
export function dueMonthlyProvision(s,p){
 if(!monthlyProvisionEnabled(s)||!p.rep||p.age<18||p.dead||p.departed)return false;
 const unit=clockUnits(s);if(p.monthlyProvision?.week===s.week)return true;
 p.monthlyProvision={week:s.week,dueUnit:unit,deadline:unit+UNITS_PER_DAY,status:'pending'};
 return true;
}
export function completeMonthlyProvision(s,p){
 const q=p.monthlyProvision;
 if(!q||!['pending','missed'].includes(q.status))return false;
 q.status='fulfilled';q.fulfilledAt=clockUnits(s);
 return true;
}
export function expireMonthlyProvision(s,p){
 const q=p.monthlyProvision;
 if(!q||q.status!=='pending'||clockUnits(s)<q.deadline)return false;
 q.status='missed';q.missedAt=clockUnits(s);p.hungry=true;
 return true;
}
