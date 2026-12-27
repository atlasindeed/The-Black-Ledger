import {restartNotice} from './transit-restart.mjs';
import {homeWard,wardRoundTripUnits} from './mobility.mjs';
import {actionUnits,clockUnits,timeOf,isOccupied,forced,budget,UNITS_PER_DAY,WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {disposition} from './disposition.mjs';
import {assessOrdinaryOpportunity} from './ordinary-opportunity.mjs';
import {expansionOpportunity,routeExpansionBudget} from './transit-expansion.mjs';
import {prepareTransitWage} from './transit-wage.mjs';
import {prepareTransitExit,transitVacancy} from './employment-exit.mjs';
import {TRANSIT_BASE_STAFF,transitStaffLimit} from './transit-terms.mjs';
const active=(s,p)=>(s.transitExpansion===true||s.transitReplacementAutonomy===true)&&p&&p.id!==s.playerId&&!p.dead&&!p.departed&&!p.sick&&p.age>=18&&!(p.restrictedUntil>clockUnits(s))&&!isOccupied(p,clockUnits(s))&&(!p.schedule||!forced(p));
export function chooseTransitExpansion(s,p,coarse=false){
 if(!active(s,p)||coarse===!!p.rep)return null;
 const t=timeOf(clockUnits(s));if(coarse?(t.weekday!==6||t.dayUnit<32||t.dayUnit>=48):(t.weekday<=5?t.dayUnit<68||t.dayUnit>=80:t.dayUnit<32||t.dayUnit>=80))return null;
 const route=s.transport.routes.find(r=>expansionOpportunity(s,p,r));const d=disposition(p);
 let prepare,line,source='observed funded route expansion';
 if(route&&d.traits.sloth<.8&&d.traits.greed<.85){prepare=prepareTransitWage;const known=p.knownTransitExpansion?.[route.id];line=(known?.week===s.week&&known.ward===p.locationWard?'transitexpand ':'transitcapacity ')+route.id;}
 else if(d.traits.sloth<.8){const available=s.transport.routes.find(r=>{
   const replacement=s.transitReplacementAutonomy===true&&r.voluntaryHiring&&r.workers.length<TRANSIT_BASE_STAFF;
   const expansion=s.transitExpansion===true&&r.capacityExpansion?.status==='approved'&&r.workers.length>=TRANSIT_BASE_STAFF&&r.workers.length<transitStaffLimit(r);
   if(!replacement&&!expansion||!transitVacancy(s,p,r)||!restartNotice(s,r)&&!routeExpansionBudget(s,r).affordable)return false;
   // A replacement applicant can independently prefer an existing paid job
   // when the actual home-work walk fits the ordinary day without spending
   // their speculative wage on uncertain future service. Explicit applicants
   // remain free to choose any currently available funded posted appointment.
   const walking=wardRoundTripUnits(homeWard(s,p),r.wards[0]);
   const days=replacement?(budget(['sleep','work','work','eat','prepare','shop',walking])<=UNITS_PER_DAY?WORK_DAYS_PER_WEEK:0):null;
   return assessOrdinaryOpportunity(s,p,{owner:r.owner,allowWard:false,commuteDays:days,retirement:!!(p.transitExit&&(p.transitExit.kind==='retirement'||p.transitExit.week>=s.week-1))}).eligible;
  });
  if(available){if(s.transitReplacementAutonomy===true&&available.voluntaryHiring&&available.workers.length<TRANSIT_BASE_STAFF)source='observed funded route replacement';prepare=prepareTransitExit;const known=p.knownTransitJobs?.[available.id];line=known?.week===s.week&&known.ward===p.locationWard?'transitapply '+available.id:'transitjobs';}}
 if(!prepare)return null;
 const original=p.schedule;try{const a=prepare(s,p,line);if(t.dayUnit+(a.units??actionUnits(a))>(coarse?48:80))return null;return {...a,transitDecision:{mode:coarse?'coarse':'detailed',source,temporarySchedule:coarse&&!original,unit:clockUnits(s)}};}catch{if(!original)delete p.schedule;return null;}
}
