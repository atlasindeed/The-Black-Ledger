// An explicitly authorized, bounded first-payroll trial uses only existing
// enterprise capital. It is distinct from sustained expansion, which still
// requires realized operating receipts. No seat or appointment is created here.
import {actionUnits,clockUnits,budget,WORK_DAYS_PER_WEEK,UNITS_PER_DAY} from './action-time.mjs';
import {TRANSIT_BASE_WAGE,TRANSIT_CASH_RESERVE} from './transit-terms.mjs';
import {assessOrdinaryOpportunity} from './ordinary-opportunity.mjs';
import {homeWard,wardRoundTripUnits} from './mobility.mjs';
import {releaseTransitJob} from './employment.mjs';
import {event} from './actor-records.mjs';
export const TRANSIT_RESTART_COMMANDS=new Set(['transitrestartreview','transitrestart']);
const live=p=>p&&!p.dead&&!p.departed;
const pending=t=>t&&['authorized','active'].includes(t.status);
const outstanding=r=>(r.formerWageClaims||[]).reduce((n,c)=>n+Math.max(0,c.amount-c.paid),0);
// Generic finite capital exposure, not a claim of expected income.
export function restartPayrollBudget({cash,reserve,claims,rate,periods}){
 if(![cash,reserve,claims,rate,periods].every(n=>Number.isSafeInteger(n)&&n>=0)||!rate||!periods)throw Error('Invalid bounded restart payroll budget');
 const exposure=rate*periods;if(!Number.isSafeInteger(exposure))throw Error('Invalid restart exposure');return {cash,reserve,claims,rate,periods,exposure,affordable:cash>=reserve+claims+exposure};
}
function quote(s,p,r){
 if(s.ordinaryRouteRestart!==true||!s.transitReplacementAutonomy||!r||!live(p)||s.people[p.id]!==p||r.owner!==p.id||!(r.shares?.[p.id]>0)||!r.wards.includes(p.locationWard)||r.workers.length||r.capacity!==0||r.lastRevenue!==0||!r.voluntaryHiring||pending(r.restartTrial))return null;
 const funds=restartPayrollBudget({cash:r.cash,reserve:TRANSIT_CASH_RESERVE,claims:outstanding(r),rate:TRANSIT_BASE_WAGE,periods:2});if(!funds.affordable)return null;return {route:r.id,owner:p.id,ward:p.locationWard,week:s.week,previousReceipts:r.lastRevenue,budget:funds};
}
export function prepareTransitRestart(s,p,action,arg,b){if(!/^\d+$/.test(arg||'')||b)throw Error('Choose a dormant existing locally controlled omnibus route.');const r=s.transport.routes[Number(arg)],q=quote(s,p,r);if(!q)throw Error('No funded dormant restart trial available.');if(action==='transitrestart'){const n=p.knownRouteRestart?.[r.id];if(!n||n.week!==s.week||n.owner!==p.id||n.ward!==p.locationWard||n.budget.exposure!==q.budget.exposure)throw Error('Read the current local restart payroll accounts before approval.');}return {action,route:r.id,ward:p.locationWard,week:s.week,units:actionUnits(action)};}
export function finishTransitRestart(s,p,a){const r=s.transport.routes[a.route],now=clockUnits(s),q=quote(s,p,r);if(!q||a.week!==s.week||a.ward!==p.locationWard)return null;
 if(a.action==='transitrestartreview'){(p.knownRouteRestart??={})[r.id]={...q,unit:now};return p.lastTransitWageDecision={status:'restart reviewed',...q,unit:now};}
 const n=p.knownRouteRestart?.[r.id];if(n?.week!==s.week||n.ward!==a.ward||n.owner!==p.id||n.budget.exposure!==q.budget.exposure)return null;
 if(r.restartTrial){(r.restartHistory??=[]).push(structuredClone(r.restartTrial));if(r.restartHistory.length>12)r.restartHistory.shift();}
 const t=r.restartTrial={id:`${r.id}:${now}`,owner:p.id,authorizedWeek:s.week,authorizedUnit:now,expiresWeek:s.week+2,status:'authorized',rate:q.budget.rate,maxPayroll:q.budget.exposure,spent:0,budget:q.budget};
 event(s,p.name+' authorized a bounded ordinary restart payroll trial','ordinary route restart',[p.id],{route:r.id,trial:{...t}});return p.lastTransitWageDecision={status:'restart authorized',route:r.id,week:s.week,unit:now,trial:{...t}};
}
export const restartBlocksNewAppointment=r=>pending(r?.restartTrial);
export function restartNotice(s,r){const t=r?.restartTrial;if(s.ordinaryRouteRestart!==true||!t||t.status!=='authorized'||s.week>=t.expiresWeek||r.owner!==t.owner||!live(s.people[t.owner])||!(r.shares?.[t.owner]>0)||r.workers.length||r.capacity!==0||r.cash<TRANSIT_CASH_RESERVE+outstanding(r)+t.maxPayroll-t.spent)return null;return {trialId:t.id,trialRate:t.rate,trialMaxPayroll:t.maxPayroll,trialPeriods:2,trialExpiresWeek:t.expiresWeek};}
export function restartApplicantEligible(s,p,r){if(!restartNotice(s,r)||!r.wards.includes(p.locationWard))return false;const walking=wardRoundTripUnits(homeWard(s,p),r.wards[0]);const days=budget(['sleep','work','work','eat','prepare','shop',walking])<=UNITS_PER_DAY?WORK_DAYS_PER_WEEK:0;return assessOrdinaryOpportunity(s,p,{owner:r.owner,allowWard:false,commuteDays:days,retirement:!!(p.transitExit&&(p.transitExit.kind==='retirement'||p.transitExit.week>=s.week-1))}).eligible;}
export function validRestartAcceptance(s,p,r,n){const q=restartNotice(s,r);return q?restartApplicantEligible(s,p,r)&&n?.trialId===q.trialId&&n.trialRate===q.trialRate&&n.trialMaxPayroll===q.trialMaxPayroll&&n.trialExpiresWeek===q.trialExpiresWeek:!restartBlocksNewAppointment(r)&&!n?.trialId;}
export function acceptRestart(s,p,r,n){if(!n?.trialId)return null;const t=r.restartTrial;if(!validRestartAcceptance(s,p,r,n))throw Error('Restart trial is no longer available.');Object.assign(t,{status:'active',worker:p.id,acceptedWeek:s.week,acceptedUnit:clockUnits(s),deadlineWeek:s.week+3});return t.id;}
export const restartReservedPayroll=r=>pending(r?.restartTrial)?Math.max(0,r.restartTrial.maxPayroll-r.restartTrial.spent):0;
export function recordRestartPay(s,r,id,amount,trialId=null){if(!amount)return;const t=trialId?[r.restartTrial,...r.restartHistory||[]].find(x=>x?.id===trialId):r.restartTrial;if(!t||t.worker!==id||(!trialId&&t.status!=='active'))return;t.spent+=amount;if(t.spent>t.maxPayroll)throw Error('Actual restart payroll exceeded authorized exposure');t.firstPaidWeek??=s.week;t.lastPaidWeek=s.week;}
export function finishRestartWeek(s,r){const t=r.restartTrial;if(!pending(t))return;
 let reason=null,status='expired';if(t.status==='authorized'){if(s.week>=t.expiresWeek)reason='unfilled authorization expired';else if(r.owner!==t.owner||!live(s.people[t.owner]))reason='authorizing title ended';}
 else if(!r.workers.includes(t.worker)||!live(s.people[t.worker]))reason='trial worker departed';
 else if(t.firstPaidWeek!=null&&t.firstPaidWeek<s.week&&r.lastRevenue>=t.rate&&r.cash>=TRANSIT_CASH_RESERVE+outstanding(r)+t.rate){reason='actual service receipts support ordinary payroll';status='completed';}
 else if(t.firstPaidWeek!=null&&t.firstPaidWeek<s.week||s.week>=t.deadlineWeek||t.spent>=t.maxPayroll){reason='fixed trial ended without funded continuing payroll';const p=s.people[t.worker];releaseTransitJob(s,p);p.transitExit={kind:'trial expiry',route:r.id,week:s.week,unit:clockUnits(s),earnedWages:0};}
 if(!reason)return;t.status=status;t.endedWeek=s.week;t.reason=reason;event(s,r.name+' ended its bounded restart trial','ordinary route restart outcome',[t.owner,...(t.worker!=null?[t.worker]:[])],{route:r.id,trial:{...t}});
}
