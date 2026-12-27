import {recordRestartPay,restartReservedPayroll,finishRestartWeek} from './transit-restart.mjs';
import {beneficialTitleAccount} from './title-holder.mjs';
import {recordDurableActivity} from './durable-use.mjs';
import {ordinaryOpportunityEnabled,ordinaryCoarseCandidate} from './ordinary-opportunity.mjs';
import {recordAppointmentAssessment} from './appointment-autonomy.mjs';
import {TRANSIT_CASH_RESERVE,transitOperatingCapacity} from './transit-terms.mjs';
import {activeWageContract} from './wage-contract.mjs';
import {transitFullWage,settleFormerTransitWages} from './employment-exit.mjs';
import {payNamedWage,payNamedDividend} from './named-income.mjs';
import {isClinicProvider} from './medical.mjs';
import {attachRosterEmployment,clearEmploymentPointer,releaseTransitJob,employmentIdentity,implicitRecruitmentAllowed} from './employment.mjs';
import {actionUnits,budget,UNITS_PER_DAY,WORK_DAYS_PER_WEEK,venueAt,clockUnits} from './action-time.mjs';
// Fictional city routes and one transferable title ledger per omnibus service.
// Movement takes actual calendar blocks. A route collects real fare revenue.
import { pay } from './market.mjs';
import { observeOffers, observeSiteSigns } from './information.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
export const wardAdjacency=Object.freeze([[1,7],[0,2],[1,3],[2,4],[3,5],[4,6],[5,7],[6,0]].map(Object.freeze));
const right=wardAdjacency;
const places={street:2,market:3,garden:5,'reading-room':0};
const ward=(s,name)=>s.wards.findIndex(w=>w.name===name);
export function homeWard(s,p){return p.homeWard??(p.id===s.playerId?2:Math.max(0,p.id%s.wards.length));}
export function workWard(s,p){return employmentIdentity(s,p)?.ward??null;}
export function initMobility(s){
 if(s.transport)return s;
 s.transport={routes:[],trips:0,fares:0};
 const routes=[
 {name:'Municipal Crown Omnibus',wards:[0,1,2,3],owner:null,shares:{public:100},fund:s.government},
 {name:'Fen and West End Omnibus',wards:[3,4,5,6,7],owner:11,shares:{11:100},fund:s.wards[4]}
 ];
 const candidates=s.people.filter(p=>alive(p)&&p.age>=18&&p.age<65&&p.id>=100&&!p.industryJob&&!p.civicJob&&!p.rep);
 for(const r of routes){
  const f={id:s.transport.routes.length,name:r.name,wards:r.wards,owner:r.owner,shares:r.shares,cash:0,fare:1,workers:[],capacity:90,rides:0,weekly:0,weeklyRevenue:0,riders:[],offerSeller:r.owner==null?"public":String(r.owner),offered:100};
  pay(r.fund,f,120,'omnibus opening capital');
  for(let j=0;j<3;j++){const p=candidates.shift();if(p){attachRosterEmployment(p,'transit',f);}}
  s.transport.routes.push(f);
 }
 for(const p of s.people.filter(alive)){
  const business=s.firms.find(b=>b.owner===p.id),work=workWard(s,p);
  p.homeWard??=p.id===s.playerId?2:business?Math.max(0,ward(s,business.ward)):p.id>=66&&p.id<330&&p.id%3!==0?Math.floor((p.id-66)/8)%s.wards.length:work!=null&&work>=0?work:p.id%s.wards.length;
  p.locationWard??=p.homeWard;
 }
 for(const p of s.people.filter(alive)){const mate=s.people[p.partner];if(alive(mate)&&p.id<mate.id&&p.id!==s.playerId&&mate.id!==s.playerId){mate.homeWard=p.homeWard;mate.locationWard=p.homeWard;}}
 for(const p of s.people.filter(p=>alive(p)&&(p.age<18||p.residence?.kind==="family"))){const guardian=s.people[p.residence?.host]??(p.parents||[]).map(id=>s.people[id]).find(alive);if(guardian){p.homeWard=guardian.homeWard;p.locationWard=guardian.homeWard;}}
 return s;
}
const path=(a,b)=>{
 const q=[[a]],seen=new Set([a]);while(q.length){const x=q.shift(),end=x.at(-1);if(end===b)return x;for(const n of right[end]||[])if(!seen.has(n)){seen.add(n);q.push([...x,n]);}}return [];
};
export function wardRoundTripUnits(from,to){const hops=path(from,to).length-1;return hops<0?Infinity:hops*2*actionUnits({action:'travel',route:null});}
export function routeQuote(r){return Math.max(80,Math.ceil((r.cash+250)/4));}
// A missing private listing is not consent from an earlier seeded owner.
export function postedTransitSeller(s,r){
 if(!r||!Number.isSafeInteger(r.offered)||r.offered<25||r.offerSeller==null)return null;
 const id=String(r.offerSeller);
 if(id!=='public'&&!/^\d+$/.test(id))return null;
 if((r.shares?.[id]||0)<25)return null;
 const account=beneficialTitleAccount(s,'route',r,id);
 if(!account||id!=='public'&&(String(account.id)!==id||account.dead))return null;
 return {id,account};
}
export function buyTransit(s,p,r){
 if(!r||!alive(p)||p.age<18||!r.offered||p.cash<routeQuote(r))throw Error('Need a posted omnibus share and adequate funds');
 const holder=postedTransitSeller(s,r);
 if(!holder||holder.id===String(p.id))throw Error('No share listed by its owner');
 const quote=routeQuote(r);pay(p,holder.account,quote,'omnibus title transfer');r.shares[holder.id]-=25;r.shares[p.id]=(r.shares[p.id]||0)+25;r.offered-=25;
 const lead=Object.entries(r.shares).sort((a,b)=>b[1]-a[1])[0];r.owner=lead[0]==='public'?null:Number(lead[0]);
 return quote;
}
const ticket=(s,p,r)=>p.transitTicket?.route===r.id&&p.transitTicket.day===Math.floor((s.clock.units??s.clock.elapsed*16)/96);
const affordable=(s,p,r)=>ticket(s,p,r)||p.cash>=r.fare;
// Spread the existing weekly seat budget across named service days, not
// across actor tiers. Weekdays have twice the weight of a weekend day.
// The cumulative allocation preserves the exact integer weekly total.
export const dailyTransitEnabled=s=>['daily','windows'].includes(s.transitServicePolicy)&&s.chronologicalCommutes===true;
export function routeDailyQuota(r,day){
 const weights=[2,2,2,2,2,1,1],i=day%7;
 const before=weights.slice(0,i).reduce((n,x)=>n+x,0);
 return Math.floor(r.capacity*(before+weights[i])/12)-Math.floor(r.capacity*before/12);
}
export function routeWindowQuota(r,day,window){const cap=routeDailyQuota(r,day),weights=[2,1,2],before=weights.slice(0,window).reduce((n,x)=>n+x,0);return Math.floor(cap*(before+weights[window])/5)-Math.floor(cap*before/5);}
const serviceWindow=unit=>Math.floor((unit%UNITS_PER_DAY)/32);
export function routeSeatsRemaining(s,r){
 const weekly=Math.max(0,r.capacity-r.weekly);if(!dailyTransitEnabled(s))return weekly;
 const now=clockUnits(s),day=Math.floor(now/UNITS_PER_DAY),rows=r.riders.filter(x=>x.day===day),used=rows.reduce((n,x)=>n+(x.journeys||1),0);
 let remaining=Math.min(weekly,routeDailyQuota(r,day)-used);
 if(s.transitServicePolicy==='windows'){const window=serviceWindow(now),windowUsed=rows.filter(x=>Number.isSafeInteger(x.boardedUnit)&&serviceWindow(x.boardedUnit)===window).reduce((n,x)=>n+(x.journeys||1),0);remaining=Math.min(remaining,routeWindowQuota(r,day,window)-windowUsed);}
 return Math.max(0,remaining);
}
export function travelPlan(s,p,destination,routeId=null){
 const from=p.locationWard??homeWard(s,p);
 if(from===destination)return null;if(!s.wards[destination])throw Error('Unknown district');
 if(routeId!=null&&routeId!=='walk'){
  const r=s.transport.routes[routeId];if(!r||!r.workers.length||!r.wards.includes(from)||!r.wards.includes(destination)||!affordable(s,p,r)||!routeSeatsRemaining(s,r))throw Error('No available affordable route between these districts');
  return {action:'travel',from,to:destination,route:r.id,hops:path(from,destination).length-1};
 }
 const available=routeId==='walk'?[]:s.transport.routes.filter(r=>r.wards.includes(from)&&r.wards.includes(destination)&&affordable(s,p,r)&&r.workers.length);
 const r=available.find(r=>routeSeatsRemaining(s,r)>0),route=path(from,destination);
 if(r&&route.length>2)return {action:'travel',from,to:destination,route:r.id,hops:route.length-1};
 const blocked=route.length>2&&routeId==null&&!r?available.find(r=>!routeSeatsRemaining(s,r)):null;
 return {action:'travel',from,to:route[1]??destination,route:null,hops:1,...(blocked?{serviceFallback:{route:blocked.id,destination,reason:'capacity'}}:{})};
}
// Actual capacity-displaced walking: no mutating a route merely because an
// inspector or hypothetical job seeker checked the service. Repeated legs of
// the same actor's journey on the same day count only one observed demand.
export function recordServiceFallback(s,p,reservation){
 const f=reservation?.serviceFallback,r=f&&s.transport.routes[f.route],now=clockUnits(s);
 if(!r||f.reason!=='capacity'||s.people[p?.id]!==p||!alive(p)||p.schedule?.current!==reservation||reservation.action!=='travel'||reservation.route!=null||reservation.start!==now||
  reservation.from!==(p.locationWard??homeWard(s,p))||routeSeatsRemaining(s,r)>0||!r.workers.length||!affordable(s,p,r)||!r.wards.includes(reservation.from)||!r.wards.includes(f.destination)||path(reservation.from,f.destination).length<=2)return false;
 const day=Math.floor(now/UNITS_PER_DAY),key=[p.id,day,f.destination].join(':');
 const pending=r.displacedJourneys??={};
 if(Object.hasOwn(pending,key))return false;
 pending[key]={person:p.id,day,unit:now,from:reservation.from,destination:f.destination,source:'actual walking departure after capacity block',...(dailyTransitEnabled(s)?{dayQuota:routeDailyQuota(r,day),...(s.transitServicePolicy==='windows'?{windowQuota:routeWindowQuota(r,day,serviceWindow(now))}:{})}:{})};
 return true;
}
// A seat is consumed by actual boarding, not guessed from a future arrival.
// r.weekly and r.rides count boardings; transport.trips counts completed moves.
// An already boarded traveller keeps their seat across weekly settlement.
function board(s,p,trip){
 const r=s.transport.routes[trip.route],from=p.locationWard??homeWard(s,p);
 if(s.people[p?.id]!==p||!alive(p)||!r||!r.workers.length||from!==trip.from||!affordable(s,p,r)||!routeSeatsRemaining(s,r)||!r.wards.includes(from)||!r.wards.includes(trip.to))return false;
 const day=Math.floor(clockUnits(s)/UNITS_PER_DAY);
 const hasTicket=ticket(s,p,r),paid=hasTicket?0:r.fare;
 if(!hasTicket){if(paid)pay(p,r,paid,'fare');p.transitTicket={route:r.id,day};s.transport.fares+=paid;r.weeklyRevenue+=paid;}
 // Each boarding is named, including a journey on an already paid daily
 // ticket. The aggregate commute retains its explicit distinct provenance.
 r.riders.push({person:p.id,day,paid,journeys:1,source:'timed boarding',from:trip.from,to:trip.to,boardedUnit:clockUnits(s)});
 r.rides++;r.weekly++;
 trip.boarding={status:'boarded',person:p.id,route:r.id,from:trip.from,to:trip.to,unit:clockUnits(s),week:s.week,paid};
 return true;
}
export function boardTransitRide(s,p,trip){
 // Only the shared clock can create a current reservation. A plan alone never
 // spends money or books seats. Repeated boarding is idempotent.
 if(trip?.action!=='travel'||trip.route==null||p.schedule?.current!==trip||trip.start!==clockUnits(s)||trip.until-trip.start!==actionUnits(trip))return false;
 if(trip.boarding)return trip.boarding.status==='boarded';
 if(board(s,p,trip))return true;
 trip.boarding={status:'unavailable'};return false;
}
export function travelStep(s,p,trip){
 const from=p.locationWard??homeWard(s,p);if(from!==trip.from)return false;
 if(trip.route!=null){
  // Old saves might contain an in-flight reservation made before this change.
  // Complete it via the same validator exactly once, then move physically.
  if(p.schedule?.current!==trip||trip.until!==clockUnits(s))return false;
  if(!trip.boarding&&!board(s,p,trip))return false;
  const b=trip.boarding;if(b?.status!=='boarded'||b.person!==p.id||b.route!==trip.route||b.from!==trip.from||b.to!==trip.to)return false;
 }
 else if(!right[from]?.includes(trip.to))return false;
 p.locationWard=trip.to;if(p.id===s.playerId&&s.social)s.social.location=venueAt(trip.to)??'street';s.transport.trips++;observeOffers(s,p);observeSiteSigns(s,p);return true;
}
export function commute(s,p,block){
 if(!s.transport)return null;
 const destination=block===4?homeWard(s,p):block===1||block===2||block===3?workWard(s,p):null;
 if(destination==null||destination<0||destination===(p.locationWard??homeWard(s,p)))return null;
 return travelPlan(s,p,destination);
}
// A prospective worker uses the same real route, fare, capacity and daily
// budget as the actual coarse commuter. Planning itself never pays or books.
export function coarseCommutePlan(s,p,work=workWard(s,p)){
 if(!s.transport||work==null||work<0)return null;
 const home=homeWard(s,p);
 if(home===work)return {record:{week:s.week,home,work,days:WORK_DAYS_PER_WEEK,units:0,blocks:0,paid:0,route:null,mode:'local'},route:null,busDays:0};
 const r=s.transport.routes.find(r=>r.wards.includes(home)&&r.wards.includes(work)&&r.workers.length&&r.weekly+2<=r.capacity);
 const walk=()=>{const hops=path(home,work).length-1,travel=hops*2*actionUnits({action:'travel',route:null}),days=budget(['sleep','work','work','eat','prepare','shop',travel])<=UNITS_PER_DAY?WORK_DAYS_PER_WEEK:0;return {record:{week:s.week,home,work,days,units:days*travel,blocks:days*travel/16,paid:0,route:null,mode:'walk',missedDays:WORK_DAYS_PER_WEEK-days},route:null,busDays:0};};
 if(!r)return walk();
 const days=Math.min(WORK_DAYS_PER_WEEK,Math.floor(p.cash/r.fare),Math.floor((r.capacity-r.weekly)/2));if(!days)return walk();
 const paid=days*r.fare,hops=path(home,work).length-1,walking=hops*2*actionUnits({action:'travel',route:null}),riding=2*actionUnits({action:'travel',route:r.id,hops});
 const walkDays=budget(['sleep','work','work','eat','prepare','shop',walking])<=UNITS_PER_DAY?WORK_DAYS_PER_WEEK-days:0;
 const units=days*riding+walkDays*walking;
 return {record:{week:s.week,home,work,days:days+walkDays,units,blocks:units/16,paid,route:r.id,mode:walkDays?'mixed':'omnibus',missedDays:WORK_DAYS_PER_WEEK-days-walkDays},route:r,busDays:days};
}
// Cross-ward named appointments use the same quarter-hour scheduler and
// boarding boundary as every other timed actor. Local/aggregate population
// settlement remains unchanged. The policy is explicit pending long audits.
export function physicalCommuteEnabled(s,p){
 const e=employmentIdentity(s,p);
 const expansionWorker=s.transitExpansion===true&&e?.kind==='transit'&&s.transport.routes[e.id]?.capacityExpansion?.worker===p.id;
 const replacementWorker=s.transitReplacementAutonomy===true&&e?.kind==='transit'&&!!s.transport.routes[e.id]?.replacementAppointments?.[p.id];
 return alive(p)&&e?.active&&Number.isSafeInteger(e.ward)&&e.ward>=0&&(expansionWorker||replacementWorker||s.chronologicalCommutes===true&&e.ward!==homeWard(s,p));
}
export function physicalCommuteRecord(s,p){
 const old=p.physicalCommute;if(old?.week===s.week)return old;
 const e=employmentIdentity(s,p);
 return p.physicalCommute={week:s.week,home:homeWard(s,p),work:e.ward,scheduleKey:e.scheduleKey,workByDay:{},travelUnits:0,paid:0,rides:0,routes:[]};
}
function settlePhysicalCommute(s,p){
 const work=workWard(s,p),r=p.physicalCommute?.week===s.week-1?p.physicalCommute:null;
 const matching=r&&r.work===work&&r.scheduleKey===employmentIdentity(s,p)?.scheduleKey;
 const workUnits=matching?Math.min(WORK_DAYS_PER_WEEK*32,Object.values(r.workByDay).reduce((sum,n)=>sum+Math.min(32,n),0)):0;
 const days=matching?Math.min(WORK_DAYS_PER_WEEK,Object.values(r.workByDay).filter(n=>n>=32).length):0;
 p.lastCommute={week:s.week,home:homeWard(s,p),work,days,attendance:workUnits/(WORK_DAYS_PER_WEEK*32),workUnits,units:r?.travelUnits||0,blocks:(r?.travelUnits||0)/16,paid:r?.paid||0,route:r?.routes.length===1?r.routes[0]:null,routes:r?.routes||[],rides:r?.rides||0,mode:'timed',missedDays:WORK_DAYS_PER_WEEK-days};
}
export function planCoarseCommutes(s){
 if(!s.transport)return;
 // Coarse commuters reserve actual daily round trips and pay the same posted
 // ticket as a detailed rider. Their weekly travel time is retained in the record.
 for(const p of s.people.filter(p=>alive(p)&&!p.rep&&!isClinicProvider(s,p)&&!(s.government?.publicDesk?.clerk===p.id&&p.civicJob==='clerk')&&workWard(s,p)!=null)){
  if(physicalCommuteEnabled(s,p)||(s.chronologicalCommutes===true||s.transitExpansion===true||s.transitReplacementAutonomy===true)&&p.physicalCommute?.week===s.week-1||dailyTransitEnabled(s)&&homeWard(s,p)!==workWard(s,p)){settlePhysicalCommute(s,p);continue;}
  const plan=coarseCommutePlan(s,p);if(!plan)continue;const {record,route:r,busDays:days}=plan;
  if(r){const paid=record.paid;pay(p,r,paid,'commuter tickets');r.weeklyRevenue+=paid;r.weekly+=days*2;r.rides+=days*2;s.transport.fares+=paid;s.transport.trips+=days*2;}
  p.lastCommute=record;recordDurableActivity(s,p,'travel',record.units,{settlement:'commute'});if(r)r.riders.push({person:p.id,days,paid:record.paid,journeys:days*2,source:'weekly commute aggregate'});
 }
}
export function coarseAttendance(s,p,work=workWard(s,p)){
 if(work==null||work<0)return 0;
 if(p.lastCommute?.week===s.week&&p.lastCommute.work===work)return p.lastCommute.attendance??Math.min(1,p.lastCommute.days/WORK_DAYS_PER_WEEK);
 if(s.chronologicalCommutes===true&&(physicalCommuteEnabled(s,p)||p.lastCommute?.week===s.week&&p.lastCommute.mode==='timed'))return 0;
 const hops=path(homeWard(s,p),work).length-1;const travel=hops*2*actionUnits({action:'travel',route:null});return hops>=0&&budget(['sleep','work','work','eat','prepare','shop',travel])<=UNITS_PER_DAY?1:0;
}
// Choose the wage attendance mode of the completed period, not the actor's
// resolution tier after a mid-settlement estate promotion.
function coarseTransitWageAttendance(s,p,r){
 return (p.ordinaryTransitHireWeek!=null||r.voluntaryHiring||activeWageContract(r,p.id,s.week))?
   (p.ordinaryTransitHireWeek===s.week||p.transitApplication?.week===s.week-1?0:p.lastCommute?.week===s.week&&p.lastCommute.work===r.wards[0]?coarseAttendance(s,p):0):
   coarseAttendance(s,p);
}
export function preservePromotedTransitAttendance(s,p){
 const r=s.transport?.routes[p.transitJob];
 if(p.rep||!r||!r.workers.includes(p.id)||p.lastCommute?.week!==s.week||p.lastCommute.work!==r.wards[0]||r.capacityExpansion?.worker===p.id||r.replacementAppointments?.[p.id])return;
 // Only the actual already recorded current period is eligible. The normal
 // coarse wage rule still excludes any new appointment not yet payable.
 p.transitPromotionAttendance={week:s.week,route:r.id,fraction:coarseTransitWageAttendance(s,p,r)};
}
export function transitWeek(s){
 if(!s.transport)return;
 // Repair old orphaned transit titles before any new dividends. At death the
 // ordinary heirless cash policy transfers to town; public title is the
 // existing municipal share account. No historical cash is invented.
 const stale=new Set();
 for(const r of s.transport.routes)for(const id of Object.keys(r.shares))if(id!=='public'&&s.people[id]?.dead)stale.add(Number(id));
 for(const id of stale){const p=s.people[id];transitSuccession(s,p,null);const recovered=pay(p,s.town,p.cash,'unclaimed transit estate custody');
  s.events.push([s.week,'A previously unresolved transit estate was transferred to municipal custody',{kind:'transit estate correction',actors:[id],recovered}]);}
 if(!s.clock)planCoarseCommutes(s);
 for(const r of s.transport.routes){
  r.workers=r.workers.filter(i=>alive(s.people[i])&&s.people[i].transitJob===r.id&&s.people[i].job==null);
  if(!r.voluntaryHiring&&r.workers.length<3&&r.cash>=6){const p=s.people.find(p=>ordinaryOpportunityEnabled(s)?ordinaryCoarseCandidate(s,p,{owner:r.owner,funded:r.cash>=6,commuteDays:coarseCommutePlan(s,p,r.wards[0])?.record.days||0,retirement:!!(p.transitExit&&(p.transitExit.kind==='retirement'||p.transitExit.week>=s.week-1))}):alive(p)&&p.age>=18&&p.age<65&&p.id>=100&&!p.rep&&!p.industryJob&&!p.civicJob&&p.transitJob==null&&!(p.transitExit&&(p.transitExit.kind==='retirement'||p.transitExit.week>=s.week-1))&&implicitRecruitmentAllowed(s,p));if(p){attachRosterEmployment(p,'transit',r);if(ordinaryOpportunityEnabled(s))p.ordinaryTransitHireWeek=s.week;}}
  // Only the extra appointment requires a prior paid service period. Refresh
  // its eligibility from this settlement, not a lifetime activation promise.
  if(r.capacityExpansion)delete r.capacityExpansion.activatedWeek;
  for(const [id,row] of Object.entries(r.replacementAppointments||{})){if(!r.workers.includes(Number(id)))delete r.replacementAppointments[id];else delete row.activePaidWeek;}
  r.capacity=r.capacityExpansion||r.replacementAppointments?transitOperatingCapacity(r):r.workers.length*30;
  let wages=settleFormerTransitWages(s,r);for(const i of r.workers){const p=s.people[i],prior=p.transitPromotionAttendance?.week===s.week&&p.transitPromotionAttendance.route===r.id?p.transitPromotionAttendance:null,fraction=prior?prior.fraction:p.rep||r.capacityExpansion?.worker===i||r.replacementAppointments?.[i]?Math.min(1,(p.schedule?.work?.['transit:'+r.id]||0)/(WORK_DAYS_PER_WEEK*2)):coarseTransitWageAttendance(s,p,r);const wage=Math.floor(transitFullWage(r,p,s.week)*fraction);let actual=0;if(wage&&r.cash>=wage){actual=payNamedWage(s,r,p,wage,'omnibus payroll','omnibus',r.id);if((!p.rep||prior)&&p.lastCommute?.week===s.week&&p.lastCommute.work===r.wards[0])recordDurableActivity(s,p,'work',Math.floor(fraction*WORK_DAYS_PER_WEEK*32),{settlement:'transit:'+r.id});wages+=wage;recordRestartPay(s,r,p.id,actual);if(r.replacementAppointments?.[i]&&actual>0){const replacement=r.replacementAppointments[i];replacement.firstPaidWeek??=s.week;replacement.activePaidWeek=s.week;r.capacity=transitOperatingCapacity(r);}if(r.capacityExpansion?.worker===p.id&&r.capacityExpansion.activatedWeek==null&&r.workers.length>3&&actual>0){r.capacityExpansion.firstActivatedWeek??=s.week;r.capacityExpansion.activatedWeek=s.week;r.capacity=transitOperatingCapacity(r);}}recordAppointmentAssessment(s,p,'transit',r.id,fraction,wage,actual);if(prior)delete p.transitPromotionAttendance;}
  const surplus=r.weeklyRevenue-wages;
  r.retainedEarnings=Math.max(0,(r.retainedEarnings||0)+surplus);
  const ordinary=Math.max(0,surplus)*.5,prior=Math.max(0,r.retainedEarnings-Math.max(0,surplus));
  const pool=Math.min(Math.floor(ordinary+(s.week%13===0?prior*.5:0)),r.retainedEarnings,Math.max(0,r.cash-TRANSIT_CASH_RESERVE-restartReservedPayroll(r)));
  r.lastDistributions=[];for(const [id,share] of Object.entries(r.shares)){const a=beneficialTitleAccount(s,'route',r,id);if(a&&!a.dead){const amount=payNamedDividend(s,r,a,Math.floor(pool*share/100),'omnibus');r.lastDistributions.push({holder:id,amount});}}
  r.retainedEarnings-=r.lastDistributions.reduce((n,x)=>n+x.amount,0);
  r.lastWeekRides=r.weekly;r.lastRevenue=r.weeklyRevenue;r.lastWages=wages;r.lastDividend=pool;r.lastRiders=r.riders;r.weekly=0;r.weeklyRevenue=0;r.riders=[];if(r.displacedJourneys){r.lastDisplacedJourneys=Object.values(r.displacedJourneys);delete r.displacedJourneys;}else if(r.lastDisplacedJourneys)r.lastDisplacedJourneys=[];finishRestartWeek(s,r);
 }
 for(const p of s.people)if(p.transitPromotionAttendance?.week<=s.week)delete p.transitPromotionAttendance;
 if(s.week%13===0){const r=s.transport.routes.find(r=>postedTransitSeller(s,r));if(r){const p=s.people.filter(p=>alive(p)&&p.age>=18&&p.id!==s.playerId&&p.cash>=routeQuote(r)+40).sort((a,b)=>(b.traits?.greed??.4)-(a.traits?.greed??.4)||a.id-b.id)[0];const listing=postedTransitSeller(s,r);if(p&&listing&&listing.id!==String(p.id))buyTransit(s,p,r);}}
}
export function transitSuccession(s,p,heir){
 if(!s.transport)return;releaseTransitJob(s,p);
 const recipient=heir&&heir.id!==p.id&&alive(heir)?String(heir.id):'public';
 for(const r of s.transport.routes){
  if(r.shares[p.id]==null)continue;
  const shares=r.shares[p.id];delete r.shares[p.id];
  r.shares[recipient]=(r.shares[recipient]||0)+shares;
  // A deceased seller's unaccepted offer is not inherited consent.
  if(String(r.offerSeller)===String(p.id)){r.offerSeller=null;r.offered=0;}
  if(r.shareListings)delete r.shareListings[p.id];
  if(r.authority?.owner===p.id||r.authority?.manager===p.id)delete r.authority;
  const incumbent=r.owner==null?'public':String(r.owner);
  const lead=Object.entries(r.shares).sort((a,b)=>b[1]-a[1]||(a[0]===incumbent?-1:b[0]===incumbent?1:0))[0];
  r.owner=lead[0]==='public'?null:Number(lead[0]);
  if(shares)s.events.push([s.week,'Transit title transferred through estate settlement',{kind:'transit succession',actors:[p.id,...(recipient==='public'?[]:[Number(recipient)])],route:r.id,shares,recipient}]);
 }
}
export function transitView(s,p){
 return ['LOCATION · '+s.wards[p.locationWard??homeWard(s,p)].name+' · home '+s.wards[homeWard(s,p)].name,...s.transport.routes.map(r=>'['+r.id+'] '+r.name+' · '+r.wards.map(i=>s.wards[i].name).join(' → ')+' · daily ticket '+r.fare+'d · owner '+(r.owner==null?'municipality':s.people[r.owner]?.name)+' · shares '+JSON.stringify(r.shares)+' · offering '+(postedTransitSeller(s,r)?routeQuote(r)+'d for 25%':'closed')+' · passengers '+r.rides+' · workers '+r.workers.map(i=>s.people[i]?.name).join(', '))].join('\n');
}
