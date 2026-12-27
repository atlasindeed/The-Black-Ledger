import {clockUnits,timeOf} from './action-time.mjs';
import {employmentIdentity} from './employment.mjs';
import {homeWard} from './mobility.mjs';
// Record only the scheduler's physical departure to today's actual work or
// direct return from that workplace after work. Ordinary leisure, meals,
// indirect return after leisure and public errands are not work expenses.
export function identifyWorkJourney(s,p,plan,intent,destination){
 if(!s.ordinaryNetAppointmentChoice||!plan||!['work','home'].includes(intent))return plan;
 const e=employmentIdentity(s,p),day=timeOf(clockUnits(s)).day;
 if(!e?.active||intent==='work'&&destination!==e.ward||intent==='home'&&(destination!==homeWard(s,p)||p.locationWard!==e.ward||!(p.schedule?.workDayUnits>0)))return plan;
 return {...plan,workJourney:{kind:e.kind,employer:e.id,intent,day,destination}};
}
function ledger(s,p,a){const j=a.workJourney;if(!s.ordinaryNetAppointmentChoice||!j||s.people[p.id]!==p||p.schedule?.current!==a)return null;
 const e=employmentIdentity(s,p);if(!e?.active||e.kind!==j.kind||e.id!==j.employer)return null;
 const entries=p.workJourneyReceipts??=[];let row=entries.find(x=>x.week===s.week&&x.kind===j.kind&&x.employer===j.employer);if(!row){row={week:s.week,kind:j.kind,employer:j.employer,paidFare:0,completedUnits:0,boardings:0,completedLegs:0};entries.push(row);}
 while(entries.length>8)entries.shift();return row;
}
export function recordWorkJourneyBoard(s,p,a){if(a.action!=='travel'||a.boarding?.status!=='boarded'||a.boarding.unit!==clockUnits(s)||a.workJourneyBoardRecorded)return;const r=ledger(s,p,a);if(!r)return;a.workJourneyBoardRecorded=true;r.paidFare+=a.boarding.paid;r.boardings++;}
export function recordWorkJourneyArrival(s,p,a){if(a.action!=='travel'||a.until!==clockUnits(s)||a.workJourneyArrivalRecorded)return;const r=ledger(s,p,a);if(!r)return;a.workJourneyArrivalRecorded=true;r.completedUnits+=a.until-a.start;r.completedLegs++;}
// Payroll assessments at week W are settlements for actual work in W-1.
// Missing historical travel evidence does not invent a fare. A comparison
// using gross pay alone remains conservative when an earlier trip is unknown.
export function observedAppointmentNet(p,assessment){
 const evidence=p.workJourneyReceipts?.find(x=>x.week===assessment.week-1&&x.kind===assessment.kind&&x.employer===assessment.employer);
 return {week:assessment.week,paid:assessment.paid,workFare:evidence?.paidFare??null,recordedWorkTravelUnits:evidence?.completedUnits??null,conservativeNet:assessment.paid-(evidence?.paidFare??0)};
}
