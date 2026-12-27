import {restartNotice,restartBlocksNewAppointment,validRestartAcceptance,acceptRestart,recordRestartPay} from './transit-restart.mjs';
import {routeExpansionBudget} from './transit-expansion.mjs';
import {TRANSIT_BASE_WAGE,TRANSIT_BASE_STAFF,transitStaffLimit,TRANSIT_CASH_RESERVE} from './transit-terms.mjs';
import {contractedWage} from './wage-contract.mjs';
import {currentAppointmentNotice} from './appointment-notice.mjs';
// Voluntary appointment exit. No new job or wages are awarded by resigning.
import {releaseTransitJob,unappointed,attachRosterEmployment} from './employment.mjs';import {actionUnits,clockUnits,forced,isOccupied,WORK_DAYS_PER_WEEK} from './action-time.mjs';import {event} from './actor-records.mjs';import {settleEarnedWagePayment} from './earned-wage-payment.mjs';
export const TRANSIT_EXIT_COMMANDS=new Set(['transitresign','transitretire','transitjobs','transitapply']);
export const transitFullWage=(r,p=null,week=Infinity)=>p?contractedWage(r,p.id,week,TRANSIT_BASE_WAGE):TRANSIT_BASE_WAGE;
const alive=p=>p&&!p.dead&&!p.departed;
export function transitVacancy(s,p,r){if(restartBlocksNewAppointment(r))return !!restartNotice(s,r)&&r.wards.includes(p.locationWard);const replacement=!!r&&s.transitReplacementAutonomy===true&&r.voluntaryHiring&&r.workers.length<TRANSIT_BASE_STAFF;return !!r&&r.wards.includes(p.locationWard)&&r.workers.length<transitStaffLimit(r)&&(!replacement&&r.workers.length<TRANSIT_BASE_STAFF||routeExpansionBudget(s,r).affordable)&&r.cash>=(r.workers.length>=TRANSIT_BASE_STAFF&&r.capacityExpansion?TRANSIT_CASH_RESERVE:0)+r.workers.reduce((n,id)=>n+transitFullWage(r,s.people[id],s.week+2),transitFullWage(r))+(s.appointmentExitAutonomy?(r.formerWageClaims||[]).reduce((n,c)=>n+Math.max(0,c.amount-c.paid),0):0);}
export function prepareTransitExit(s,p,line){
 const [action,arg,extra]=line.trim().split(/\s+/),r=s.transport?.routes[p?.transitJob],now=clockUnits(s);
 if(!TRANSIT_EXIT_COMMANDS.has(action)||extra||!alive(p)||p.age<18||s.people[p.id]!==p||p.restrictedUntil>now||(p.schedule&&forced(p))||isOccupied(p,now))throw Error('Need an available adult and an actual route appointment action.');
 if(action==='transitjobs'){
  if(arg||!s.transport?.routes.some(x=>x.wards.includes(p.locationWard)))throw Error('Visit an actual omnibus stop to observe funded vacancies.');return {action,ward:p.locationWard,units:actionUnits(action)};
 }
 if(action==='transitapply'){
  const route=s.transport?.routes[Number(arg)],notice=p.knownTransitJobs?.[route?.id];if(!/^\d+$/.test(arg||'')||p.sick||!unappointed(s,p)||!transitVacancy(s,p,route)||!currentAppointmentNotice(s,notice,{ward:p.locationWard,rate:transitFullWage(route)})||!validRestartAcceptance(s,p,route,notice))throw Error('Need current observed funded local vacancy without a standing job.');return {action,route:route.id,ward:p.locationWard,units:actionUnits(action)};
 }
 if(arg||!r?.workers.includes(p.id)||!r.wards.includes(p.locationWard))throw Error('Need own current omnibus appointment and actual route stop.');return {action,route:r.id,ward:p.locationWard,units:actionUnits(action)};
}
export function finishTransitExit(s,p,a){
 const r=s.transport?.routes[a.route],now=clockUnits(s);
 if(!TRANSIT_EXIT_COMMANDS.has(a.action)||!alive(p)||p.schedule?.current!==a||a.until!==now||a.until-a.start!==actionUnits(a)||p.locationWard!==a.ward)return null;
 if(a.action==='transitjobs'){
  const rows=p.knownTransitJobs??={};for(const route of s.transport.routes.filter(x=>x.wards.includes(a.ward))){if(transitVacancy(s,p,route))rows[route.id]={route:route.id,ward:a.ward,rate:transitFullWage(route),week:s.week,...(restartNotice(s,route)||{})};else delete rows[route.id];}p.lastTransitObservation={week:s.week,unit:now,ward:a.ward,notices:Object.values(rows)};return p.lastTransitObservation;
 }
 if(a.action==='transitapply'){
  const n=p.knownTransitJobs?.[r?.id];if(p.sick||!unappointed(s,p)||!transitVacancy(s,p,r)||!currentAppointmentNotice(s,n,{ward:a.ward,rate:transitFullWage(r)})||!validRestartAcceptance(s,p,r,n))return null;
  const trialId=acceptRestart(s,p,r,n);
  // Written current appointment is real; new service capacity begins next
  // period, and first incomplete coarse week does not receive full pay.
  if(s.transitReplacementAutonomy===true&&r.voluntaryHiring&&r.workers.length<TRANSIT_BASE_STAFF)(r.replacementAppointments??={})[p.id]={week:s.week,unit:now,worker:p.id,rate:n.rate};
  if(r.workers.length>=TRANSIT_BASE_STAFF&&r.capacityExpansion){r.capacityExpansion.worker=p.id;delete r.capacityExpansion.activatedWeek;}
  attachRosterEmployment(p,'transit',r);r.voluntaryHiring=true;p.transitApplication={week:s.week,unit:now,ward:a.ward,route:r.id,rate:n.rate,...(r.replacementAppointments?.[p.id]?{replacement:true}:{}),...(trialId?{restartTrial:trialId}:{})};delete p.transitExit;event(s,p.name+' voluntarily accepted a local omnibus vacancy','omnibus appointment',[p.id],p.transitApplication);return p.transitApplication;
 }
 if(!r?.wards.includes(a.ward)||p.transitJob!==r.id||!r.workers.includes(p.id))return null;
 // Only actual completed work recorded on the calendar counts. A coarse prior
 // settlement's commute was already paid, and isn't future guaranteed work.
 const attended=p.schedule?.work?.['transit:'+r.id]||0,amount=Math.floor(transitFullWage(r,p,s.week+1)*Math.min(1,attended/(WORK_DAYS_PER_WEEK*2)));
 if(amount){const claim={person:p.id,earnedWeek:s.week,dueWeek:s.week+1,amount,paid:0,attended,...(r.restartTrial?.status==='active'&&r.restartTrial.worker===p.id?{restartTrial:r.restartTrial.id}:{})};(r.formerWageClaims??=[]).push(claim);}
 const outcome={kind:a.action==='transitretire'?'retirement':'resignation',route:r.id,week:s.week,unit:now,ward:a.ward,earnedWages:amount};
 releaseTransitJob(s,p);r.voluntaryHiring=true;p.transitExit=outcome;
 event(s,p.name+' voluntarily left '+r.name,'omnibus employment exit',[p.id],{...outcome,kind:'omnibus employment exit',decision:outcome.kind});return outcome;
}
export function settleFormerTransitWages(s,r){
 if(!r.formerWageClaims)return 0;let total=0;
 for(const x of r.formerWageClaims){
  const paid=settleEarnedWagePayment(s,r,x,{resolve:id=>{const p=s.people[id];if(alive(p))return {account:p,direct:true};const e=s.estateRegistry?.filter(v=>v.subject?.id===id).at(-1),heir=s.people[e?.settlement?.recipient];return {account:alive(heir)?heir:s.town,direct:false};},namedCategory:'omnibus former payroll',estateCategory:'omnibus former wage estate',channel:'omnibus',employerId:r.id});if(!paid)continue;
  total+=paid.amount;x.paidWeek=s.week;if(x.restartTrial)recordRestartPay(s,r,x.person,paid.amount,x.restartTrial);
 }
 // Keep one durable witness per paid exit; unpaid claims remain real liabilities.
 return total;
}
