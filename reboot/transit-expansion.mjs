import {actionUnits,clockUnits} from './action-time.mjs';
import {event} from './actor-records.mjs';
import {TRANSIT_BASE_STAFF,TRANSIT_BASE_WAGE,TRANSIT_CASH_RESERVE} from './transit-terms.mjs';
import {contractedWage,wageOfferBudget} from './wage-contract.mjs';
export const TRANSIT_EXPANSION_COMMANDS=new Set(['transitcapacity','transitexpand']);
const localOwner=(s,p,r)=>s.transitExpansion===true&&r?.owner===p.id&&r.shares?.[p.id]>0&&r.wards.includes(p.locationWard);
export function routeExpansionBudget(s,r){
 const payroll=r.workers.reduce((sum,id)=>sum+contractedWage(r,id,s.week+2,TRANSIT_BASE_WAGE),TRANSIT_BASE_WAGE);
 const unpaidClaims=(r.formerWageClaims||[]).reduce((sum,c)=>sum+Math.max(0,c.amount-c.paid),0);
 return wageOfferBudget({receipts:r.lastRevenue||0,reserve:TRANSIT_CASH_RESERVE,cash:r.cash,unpaidClaims,plannedPayroll:payroll});
}
export function expansionOpportunity(s,p,r){
 if(!localOwner(s,p,r)||r.capacityExpansion||r.workers.length!==TRANSIT_BASE_STAFF||r.lastWeekRides!==r.capacity)return null;
 const displaced=new Set((r.lastDisplacedJourneys||[]).map(x=>`${x.person}:${x.day}`)).size;
 if(displaced<30)return null;const budget=routeExpansionBudget(s,r);if(!budget.affordable)return null;
 return {route:r.id,week:s.week,ward:p.locationWard,owner:p.id,boardings:r.lastWeekRides,capacity:r.capacity,displacedPersonDays:displaced,budget};
}
export function prepareTransitExpansion(s,p,action,arg,b){
 if(!/^\d+$/.test(arg||'')||b)throw Error('Choose an actual local privately controlled omnibus route.');const r=s.transport?.routes[Number(arg)],offer=expansionOpportunity(s,p,r);
 if(!offer)throw Error('No funded additional staffing opportunity on this route.');
 if(action==='transitexpand'){const learned=p.knownTransitExpansion?.[r.id];if(learned?.week!==s.week||learned?.owner!==p.id||learned?.ward!==p.locationWard)throw Error('Review the current local route accounts before authorizing an additional appointment.');}
 return {action,route:r.id,ward:p.locationWard,week:s.week,units:actionUnits(action)};
}
export function finishTransitExpansion(s,p,a){const r=s.transport?.routes[a.route],now=clockUnits(s);if(a.week!==s.week||a.ward!==p.locationWard)return null;const offer=expansionOpportunity(s,p,r);if(!offer)return null;
 if(a.action==='transitcapacity'){(p.knownTransitExpansion??={})[r.id]=offer;p.lastTransitWageDecision={status:'capacity reviewed',unit:now,...offer};return p.lastTransitWageDecision;}
 const learned=p.knownTransitExpansion?.[r.id];if(learned?.week!==s.week||learned.owner!==p.id||learned.ward!==p.locationWard)return null;
 r.capacityExpansion={status:'approved',by:p.id,week:s.week,unit:now,offer};r.voluntaryHiring=true;
 // This publishes a vacancy, not seats or wages. Actual local applicant must
 // accept it and perform paid work before the additional capacity activates.
 event(s,p.name+' authorised an additional funded omnibus appointment','omnibus staffing expansion',[p.id],{route:r.id,week:s.week,unit:now,displacedPersonDays:offer.displacedPersonDays,plannedPayroll:offer.budget.plannedPayroll});
 p.lastTransitWageDecision={status:'additional appointment authorised',route:r.id,week:s.week,unit:now,capacity:r.capacity};return p.lastTransitWageDecision;
}
