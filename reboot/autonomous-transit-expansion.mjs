import {actionUnits,clockUnits,timeOf,isOccupied,forced} from './action-time.mjs';
import {disposition} from './disposition.mjs';
import {assessOrdinaryOpportunity} from './ordinary-opportunity.mjs';
import {expansionOpportunity,routeExpansionBudget} from './transit-expansion.mjs';
import {prepareTransitWage} from './transit-wage.mjs';
import {prepareTransitExit} from './employment-exit.mjs';
import {TRANSIT_BASE_STAFF,transitStaffLimit} from './transit-terms.mjs';
const active=(s,p)=>s.transitExpansion===true&&p&&p.id!==s.playerId&&!p.dead&&!p.departed&&!p.sick&&p.age>=18&&!(p.restrictedUntil>clockUnits(s))&&!isOccupied(p,clockUnits(s))&&(!p.schedule||!forced(p));
export function chooseTransitExpansion(s,p,coarse=false){
 if(!active(s,p)||coarse===!!p.rep)return null;
 const t=timeOf(clockUnits(s));if(coarse?(t.weekday!==6||t.dayUnit<32||t.dayUnit>=48):(t.weekday<=5?t.dayUnit<68||t.dayUnit>=80:t.dayUnit<32||t.dayUnit>=80))return null;
 const route=s.transport.routes.find(r=>expansionOpportunity(s,p,r));const d=disposition(p);
 let prepare,line;
 if(route&&d.traits.sloth<.8&&d.traits.greed<.85){prepare=prepareTransitWage;const known=p.knownTransitExpansion?.[route.id];line=(known?.week===s.week&&known.ward===p.locationWard?'transitexpand ':'transitcapacity ')+route.id;}
 else if(d.traits.sloth<.8){const available=s.transport.routes.find(r=>r.capacityExpansion?.status==='approved'&&r.workers.length>=TRANSIT_BASE_STAFF&&r.workers.length<transitStaffLimit(r)&&r.wards.includes(p.locationWard)&&routeExpansionBudget(s,r).affordable&&assessOrdinaryOpportunity(s,p,{owner:r.owner,allowWard:false,retirement:!!(p.transitExit&&(p.transitExit.kind==='retirement'||p.transitExit.week>=s.week-1))}).eligible);
  if(available){prepare=prepareTransitExit;const known=p.knownTransitJobs?.[available.id];line=known?.week===s.week&&known.ward===p.locationWard?'transitapply '+available.id:'transitjobs';}}
 if(!prepare)return null;
 const original=p.schedule;try{const a=prepare(s,p,line);if(t.dayUnit+(a.units??actionUnits(a))>(coarse?48:80))return null;return {...a,transitDecision:{mode:coarse?'coarse':'detailed',source:'observed funded route expansion',temporarySchedule:coarse&&!original,unit:clockUnits(s)}};}catch{if(!original)delete p.schedule;return null;}
}
