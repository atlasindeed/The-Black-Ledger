// Read-only employment/liquidity evidence from the already recorded
// cooperative production and cash settlement. Aggregate roster seats and
// modeled scheduled time are not headcounts of actually paid workers.
import {employmentRecords} from './employment.mjs';
const WORKER_EQUIVALENTS_PER_LOT=50,PLANNED_PAYROLL_PER_LOT=200;
const POOLED_WAGE_EQUIVALENT=PLANNED_PAYROLL_PER_LOT/WORKER_EQUIVALENTS_PER_LOT;
const BREAD_PORTION_PRICE=3,STAPLE_PORTION_PRICE=4;
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const alive=p=>p&&!p.dead&&!p.departed;
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
function foodRecord(p){
 if(p.localAggregate==null||p.regionalAggregate==null){
  // Opening pre-calendar settlement purchases whole anonymous food lots.
  // The actual paid portions are recorded even before named provisioning.
  if(p.week===1&&whole(p.aggregateConsumed))return {basis:'opening regional lot purchase',fulfilled:p.aggregateConsumed,regionalPortions:p.aggregateConsumed,paid:p.aggregateConsumed*STAPLE_PORTION_PRICE,unmet:null};
  return null;
 }
 const local=p.localAggregate,staple=p.localStapleAggregate??0,regional=p.regionalAggregate,unmet=p.unmetAggregate;
 if(![local,staple,regional,unmet].every(whole)||staple>local||p.aggregateConsumed!==local+regional)return null;
 return {basis:'settled regional and local paid portions',fulfilled:local+regional,regionalPortions:regional,localBreadPortions:local-staple,localStaplePortions:staple,unmet,
  paid:(local-staple)*BREAD_PORTION_PRICE+(staple+regional)*STAPLE_PORTION_PRICE};
}
export function cooperativeEmploymentEvidence(s,i){
 const w=s.wards[i],f=w?.finance?.last,p=w?.production?.last;
 if(!w||!whole(w.workers))return {ward:i,status:'unavailable',reason:'No recorded cooperative roster'};
 const namedCooperativeAppointments=s.people.filter(x=>alive(x)&&x.wardJob?.ward===i).length;
 const roster={ward:i,name:w.name,nominalCooperativeRoster:w.workers,currentNamedCooperativeAppointments:namedCooperativeAppointments,currentNominalPooledRoster:Math.max(0,w.workers-namedCooperativeAppointments)};
 if(!f||!p||!whole(f.week)||f.week!==p.week||f.week>s.week)return {...roster,status:'unavailable',reason:'No matching dated physical and financial settlement'};
 if(!Array.isArray(p.workers))return {...roster,status:'unavailable',week:f.week,reason:'No recorded cooperative paid-worker identities'};
 const paidActors=p.workers,workLotCapacity=f.rawLots*WORKER_EQUIVALENTS_PER_LOT,plannedPayroll=f.rawLots*PLANNED_PAYROLL_PER_LOT,earnedDutyPayroll=f.earnedDutyPayroll??0,dutyApplied=f.earnedDutyBudgetApplied??0,totalPaid=f.namedPayroll+f.aggregatePayroll+dutyApplied;
 if(![f.rawLots,f.namedPayroll,f.aggregatePayroll,workLotCapacity,plannedPayroll,totalPaid,earnedDutyPayroll,dutyApplied].every(whole)||paidActors.some(id=>!whole(id)||!s.people[id])||new Set(paidActors).size!==paidActors.length||f.namedPayroll<paidActors.length||!!f.namedPayroll!==!!paidActors.length||
  p.raw!==f.rawLots||p.produced!==f.rawLots||p.wage!==f.namedPayroll||p.aggregateWages!==f.aggregatePayroll||(p.earnedDutyPayroll??0)!==earnedDutyPayroll||(p.earnedDutyBudgetApplied??0)!==dutyApplied||dutyApplied>earnedDutyPayroll||earnedDutyPayroll&&(!Array.isArray(p.earnedDutyPayments)||p.earnedDutyPayments.some(x=>!x||![x.person,x.paid,x.applied].every(whole)||x.applied>x.paid)||sum(p.earnedDutyPayments,'paid')!==earnedDutyPayroll||sum(p.earnedDutyPayments,'applied')!==dutyApplied)||workLotCapacity>w.workers||totalPaid>plannedPayroll)
  return {...roster,status:'unreconciled',week:f.week,reason:'Physical input or paid wage witnesses disagree'};
 const food=foodRecord(p);
 return {...roster,status:'settled',week:f.week,rawLots:f.rawLots,physicalProductionCapacityEquivalents:workLotCapacity,productionCapacityGapEquivalents:w.workers-workLotCapacity,
  plannedPayroll,actualNamedPayroll:f.namedPayroll+dutyApplied,actualPooledPayroll:f.aggregatePayroll,actualTotalPayroll:totalPaid,productionPayrollGap:plannedPayroll-totalPaid,paidCooperativeWageEquivalents:totalPaid/POOLED_WAGE_EQUIVALENT,
  pooledPaidWageEquivalents:f.aggregatePayroll/POOLED_WAGE_EQUIVALENT,nominalRosterLessPaidWageEquivalents:w.workers-totalPaid/POOLED_WAGE_EQUIVALENT,
  namedPaidCooperativeActors:[...paidActors],namedPaidCooperativeActorCount:paidActors.length,
  ...(s.cooperativeEarnedDutyClaims||earnedDutyPayroll?{regularNamedPayroll:f.namedPayroll,earnedDutyPayroll,earnedDutyBudgetApplied:dutyApplied,earnedDutyPaidOutsideCurrentBudget:earnedDutyPayroll-dutyApplied,actualWardWageOutlay:f.namedPayroll+f.aggregatePayroll+earnedDutyPayroll,earnedDutyOutstanding:w.earnedDuty?.last?.week===f.week?w.earnedDuty.last.outstanding:0,priorEarnedDutyPayments:p.earnedDutyPayments??[]}:{}),
  ...(food?{food:{...food,pooledPayLessFoodOutlay:f.aggregatePayroll-food.paid,foodOutlayAbovePooledPay:Math.max(0,food.paid-f.aggregatePayroll)}}:{food:null})};
}
export function aggregateEmploymentEvidence(s,legacy){
 const wards=s.wards.map((w,i)=>cooperativeEmploymentEvidence(s,i)),settled=wards.length>0&&wards.every(w=>w.status==='settled'&&w.week===wards[0].week);
 const week=settled?wards[0].week:null,ledger=s.town.poolLedger?.last,datedLedger=ledger?.week===week&&week!==null?ledger:null;
 const observedNamedCurrentAppointments=s.people.filter(p=>alive(p)&&employmentRecords(s,p).some(x=>x.active)).length;
 const observedNamedWageRecipients=week===null?null:s.people.filter(p=>p.namedWageEvidence?.some(r=>r.week===week&&r.paid>0)).length;
 const observedLivingNamedWageRecipients=week===null?null:s.people.filter(p=>alive(p)&&p.namedWageEvidence?.some(r=>r.week===week&&r.paid>0)).length;
 const totals=settled?Object.fromEntries(['nominalCooperativeRoster','currentNamedCooperativeAppointments','currentNominalPooledRoster','rawLots','physicalProductionCapacityEquivalents','productionCapacityGapEquivalents','plannedPayroll','actualNamedPayroll','actualPooledPayroll','actualTotalPayroll','productionPayrollGap','paidCooperativeWageEquivalents','pooledPaidWageEquivalents','nominalRosterLessPaidWageEquivalents'].map(k=>[k,sum(wards,k)])):null;
 if(totals){
  if(s.cooperativeEarnedDutyClaims||wards.some(w=>w.earnedDutyPayroll))for(const k of ['regularNamedPayroll','earnedDutyPayroll','earnedDutyBudgetApplied','earnedDutyPaidOutsideCurrentBudget','actualWardWageOutlay','earnedDutyOutstanding'])totals[k]=wards.reduce((n,w)=>n+(w[k]??0),0);
  totals.namedPaidCooperativeActorCount=new Set(wards.flatMap(w=>w.namedPaidCooperativeActors)).size;
  totals.townLedgerPooledPayroll=datedLedger?datedLedger.received['aggregate cooperative payroll']??0:null;
  totals.townLedgerPooledPayrollReconciles=datedLedger?totals.townLedgerPooledPayroll===totals.actualPooledPayroll:null;
  if(wards.every(w=>!!w.food)){
   const paid=sum(wards.map(w=>w.food),'paid'),regionalPortions=sum(wards.map(w=>w.food),'regionalPortions'),townPaidRegional=datedLedger?datedLedger.spent['aggregate food imports']??0:null;
   totals.food={fulfilled:sum(wards.map(w=>w.food),'fulfilled'),unmet:wards.every(w=>w.food.unmet!==null)?sum(wards.map(w=>w.food),'unmet'):null,paid,regionalPortions,townLedgerPaidRegional:townPaidRegional,townLedgerRegionalFoodReconciles:datedLedger?townPaidRegional===regionalPortions*STAPLE_PORTION_PRICE:null,
    pooledPayLessFoodOutlay:totals.actualPooledPayroll-paid,foodOutlayAbovePooledPay:Math.max(0,paid-totals.actualPooledPayroll)};
  }else totals.food=null;
 }
 // The compatibility counters use planned cooperative roster plus named
 // appointment pointers. Separately report actual dated wage recipients and
 // exact 4d-rate wage equivalents; never add them into a fictitious resident
 // headcount or assert aggregate people are unemployed.
 return {basis:'settled cooperative production and paid wages; equivalents are not headcounts',equivalentPence:POOLED_WAGE_EQUIVALENT,
  nominalCompatibility:{aggregate:legacy.aggregate,named:legacy.named,employed:legacy.employed,basis:'nominal pooled roster plus named appointment pointers'},
  settlementWeek:week,settlementStatus:settled?'settled':wards.some(w=>w.status==='unreconciled')?'unreconciled':'unavailable',wards,totals,currentNamedActiveAppointments:observedNamedCurrentAppointments,
  namedWageRecipientsDatedWeek:observedNamedWageRecipients,livingNamedWageRecipientsDatedWeek:observedLivingNamedWageRecipients,
  currentPooledTownCash:s.town.cash,datedTownLedger:datedLedger?{week,opening:datedLedger.opening,closing:datedLedger.closing}:null,
  nominalScheduledAggregateWorkQuarterHours:whole(s.clock?.lastWeekAggregate?.work)?s.clock.lastWeekAggregate.work:null};
}
