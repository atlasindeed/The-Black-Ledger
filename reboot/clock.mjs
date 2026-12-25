import {chooseDuty,finishDuty} from './obligations.mjs';
import {chooseServiceConsent} from './street-services.mjs';
import {chooseTrade,finishProperty} from './property-trade.mjs';
import {settleTimedProduction} from './timed-production.mjs';
import {employmentIdentity} from './employment.mjs';
import {chooseAssociation,finishAssociation,ASSOCIATION_COMMANDS,chooseIncident,finishIncident,INCIDENT_COMMAND} from './association-world.mjs';
import {choosePremise,finishPremise,PREMISE_COMMANDS} from './premise-world.mjs';
import {chooseIncidentResponse,completeIncidentResponse} from './incident-impacts.mjs';
import {travelStep,homeWard,workWard,travelPlan,boardTransitRide,recordServiceFallback} from './mobility.mjs';
import {schedule,WEEK_BLOCKS,clockUnits,forced,actionUnits,timeOf,reserveActor,UNITS_PER_DAY,UNITS_PER_WEEK,UNITS_PER_DAYPART,WORK_DAYS_PER_WEEK,PUBLIC_VENUES,preferredVenue} from './action-time.mjs';
import {provisionBakery,buyBread,eatBread,nearbyStaples,buyStaple} from './provisions.mjs';
export {UNITS_PER_DAY,UNITS_PER_WEEK};
export {schedule,BLOCKS,WEEK_BLOCKS,clockUnits,calendar,forced,fatigued,isOccupied,attended} from "./action-time.mjs";
export function initClock(s){
 s.clock??={elapsed:Math.max(0,s.week-1)*WEEK_BLOCKS};
 if(s.clock.units==null){
  s.clock.units=(s.clock.elapsed||0)*UNITS_PER_DAYPART;
  for(const key of ['aggregate','lastWeekAggregate'])if(s.clock[key])for(const k of ['sleep','work','idle'])s.clock[key][k]=(s.clock[key][k]||0)*UNITS_PER_DAYPART;
 }
 s.clock.elapsed=Math.floor(s.clock.units/UNITS_PER_DAYPART);
 s.clock.aggregate??={sleep:0,work:0,idle:0};
 for(const p of s.people)if(p.rep)schedule(p);return s;
}
const asAction=a=>typeof a==='string'?{action:a}:a;
function choose(p,owned,s){
 const now=clockUnits(s),t=timeOf(now),day=t.dayUnit,a=schedule(p),house=homeWard(s,p);
 const deskOnly=s.government?.publicDesk?.clerk===p.id&&p.civicJob==='clerk'&&!p.rep;
 const go=destination=>s.transport&&destination!=null&&destination>=0&&(p.locationWard??house)!==destination?travelPlan(s,p,destination):null;
 if(p.restrictedUntil>now)return {action:day<24||day>=88?'sleep':'recovery',units:Math.min(4,p.restrictedUntil-now)};
 if(forced(p))return {action:'forced rest'};
 if(p.sick)return {action:'sleep',units:16};
 // Go home before retiring; sleep may occur elsewhere if the remaining day is exhausted.
 if(day>=88||day<24){if(day>=88&&p.locationWard!==house){const trip=go(house);if(trip)return trip;}return {action:'sleep',units:(day<24?24:120)-day};}
 if((p.hungry||p.foodStock>0)&&p.lastMealDay!==t.day&&(day>=72||day>=24&&day<28)&&p.mealAttempt!==t.day*2+(day>=72?1:0)){
   if(p.foodStock>0)return {action:'eat'};
   const b=provisionBakery(s,p);if(b&&b.loaves>0&&p.cash>=3)return {action:'buybread'};
   if(p.cash>=4&&nearbyStaples(s,p).length)return {action:'buyprovision'};
   p.mealAttempt=t.day*2+(day>=72?1:0);
 }
 const premise=choosePremise(s,p);if(premise)return premise;
 if(s.incidentResponsePolicy){const response=chooseIncidentResponse(s,p,{beforeWork:true});if(response&&day+(response.units??actionUnits(response))<=68)return response;}
 const employment=employmentIdentity(s,p);let firm=employment?.scheduleKey??null,goal=employment?.ward??null;
 if(firm==null&&owned?.length){firm=owned[t.day%owned.length];goal=s.wards.findIndex(w=>w.name===s.firms[firm]?.ward);}
 if(firm!=null&&t.weekday<=WORK_DAYS_PER_WEEK&&day>=24&&day<68&&a.workDayUnits<32){
  const trip=go(goal);if(trip)return trip;
  if(day<32)return {action:'idle',units:32-day};
  // A named ordinary clerk serves in real quarter-hour work windows.
  const publicDesk=s.government?.publicDesk?.clerk===p.id&&p.civicJob==='clerk'&&!p.rep;
  return {action:'work',firm,units:Math.min(publicDesk?4:actionUnits('work'),32-a.workDayUnits,68-day),...(publicDesk?{publicDesk:true}:{})};
 }
 if(day<=76&&p.house){const duty=chooseDuty(s,p);if(duty)return duty;}
 if(p.id!==s.playerId&&(s.criminalMarkets||s.incidentResponsePolicy)&&day<=76){const trade=chooseTrade(s,p);if(trade)return trade;}
 const incident=chooseIncident(s,p);if(incident)return incident;
 const association=chooseAssociation(s,p);if(association)return association;
 if(s.incidentResponsePolicy){const response=chooseIncidentResponse(s,p);if(response&&day+response.units<=80)return response;}
 // Leisure is a real destination and a reservation, not a projected location.
 // Unhoused actors prioritize subsistence/rest by default; they can still explicitly visit public places.
 // Family members visiting together select the same home-based venue on leisure days.
 if(deskOnly&&p.locationWard!==house&&(day>=68||t.weekday>WORK_DAYS_PER_WEEK)){const trip=go(house);if(trip)return trip;}
 if(!deskOnly&&p.age>=18&&(p.residence?.kind!=='street'||t.weekday===7&&p.partner!=null)&&day>=32&&day<80&&(firm==null||day>=68||t.weekday>WORK_DAYS_PER_WEEK)){
  const group={id:house};
  const preferred=preferredVenue(group,t.day),dest=PUBLIC_VENUES[preferred],trip=go(dest);
  if(trip)return trip;
  return {action:'leisure',venue:preferred,units:Math.min(4,80-day)};
 }
 if(day>=80){const trip=go(house);if(trip)return trip;}
 const boundary=[28,32,64,68,72,80,88,96].find(x=>x>day)||96;
 return {action:'idle',units:Math.max(1,boundary-day)};
}
function roster(s,participants=[]){
 const owned=new Map();for(const b of s.firms)if(!b.closed&&b.plan?.manager==null){if(!owned.has(b.owner))owned.set(b.owner,[]);owned.get(b.owner).push(b.id);}
 const explicit=new Set([s.playerId,...participants]),people=[];let background=0;
 for(const p of s.people){if(p.dead||p.departed)continue;if(p.rep||explicit.has(p.id)||s.government?.publicDesk?.clerk===p.id&&p.civicJob==='clerk')people.push(p);else background++;}
 return {owned,people,residents:s.wards.reduce((n,w)=>n+w.residents,0)+background,workers:s.wards.reduce((n,w)=>n+w.workers,0)};
}
function begin(s,p,activity,units){const a=schedule(p),act=asAction(activity);
 if(act.action==='forced rest'&&(a.fatigue>=8||a.awake>=8)){p.sick=Math.max(p.sick||0,2);if(p.health)p.health.wear+=25;}
 if(act.action==='forced rest'&&p.id===s.playerId)s.events.push([s.week,p.name+' was forced to rest from exhaustion',{kind:'fatigue',actors:[p.id],unit:clockUnits(s)}]);
 chooseServiceConsent(s,p,act);
 if((p.restrictedUntil??Infinity)<=clockUnits(s)){s.events.push([s.week,p.name+' returned from '+p.restriction+'.',{kind:'release',actors:[p.id],unit:clockUnits(s)}]);delete p.restriction;delete p.restrictedUntil;}
 const reservation=reserveActor(p,act,clockUnits(s),units);
 if(reservation.action==='travel'&&reservation.route!=null)boardTransitRide(s,p,reservation);
 if(reservation.serviceFallback)recordServiceFallback(s,p,reservation);
 // Same purchase boundary as an explicit player command. A real local sale
 // atomically moves money and stock at action start, then consumes time.
 // If another buyer has already bought the last portion, the attempt can
 // fail; it must not charge twice at completion.
 if(!reservation.executed&&['buybread','buyprovision'].includes(reservation.action)){
  try{
   if(reservation.action==='buybread')buyBread(s,p,1);
   else buyStaple(s,p);
  }catch{}
  reservation.executed=true;
 }
 return reservation;
}
function complete(s,p){
 const a=schedule(p),cur=a.current;if(!cur)return;
 if(cur.action==="contract duty"||cur.action==="assign duty")finishDuty(s,p,cur);
 if(cur.action==="propertytrade")finishProperty(s,p,cur);
 if(cur.impactResponse)completeIncidentResponse(s,p,cur);
 if(cur.action==='work')settleTimedProduction(s,p,cur);
 if(cur.action==='travel')travelStep(s,p,cur);
 if(ASSOCIATION_COMMANDS.has(cur.action))finishAssociation(s,p,cur);
 if(cur.action===INCIDENT_COMMAND)finishIncident(s,p,cur);
 if(PREMISE_COMMANDS.has(cur.action))finishPremise(s,p,cur);
 if(cur.action==='eat'&&!cur.executed){try{eatBread(p);}catch{p.hungry=true;}p.lastMealDay=timeOf(clockUnits(s)).day;}
 if(cur.action==='buybread'&&!cur.executed){try{buyBread(s,p,1);}catch{}}
 if(cur.action==='buyprovision'&&!cur.executed){try{buyStaple(s,p);}catch{}}
 a.last={unit:cur.until,block:Math.floor(Math.max(0,cur.until-1)/16),action:cur.action,...(cur.venue?{venue:cur.venue}:{}),...(cur.firm!=null?{firm:cur.firm}:{})};
 delete a.current;a.busyUntil=clockUnits(s);
}
function accrue(p,delta){
 const a=schedule(p),cur=a.current;if(!cur)return;const f=delta/UNITS_PER_DAYPART;
 if(cur.action==='sleep'||cur.action==='forced rest'){a.fatigue=Math.max(0,a.fatigue-f*2);a.awake=0;a.slept+=f;}
 else if(['idle','recovery','leisure'].includes(cur.action)){a.fatigue=Math.max(0,a.fatigue-f*.25);a.awake+=f;}
 else {a.fatigue+=f;a.awake+=f;if(cur.action==='work'&&cur.firm!=null){a.work[cur.firm]=(a.work[cur.firm]||0)+f;a.workDayUnits+=delta;}}
}
function scheduleActor(s,p,activity,units){
 const a=schedule(p);if(a.current){a.lastInterrupted={action:a.current.action,unit:clockUnits(s)};delete a.current;a.busyUntil=clockUnits(s);}
 return begin(s,p,activity,units);
}
export function advanceUnits(s,settle,count,playerAction=null,worldOnly=false){
 if(!Number.isSafeInteger(count)||count<0)throw Error('Invalid time duration');if(!count)return;initClock(s);
 const original=s.playerId,participants=playerAction?.people||[],explicit=new Set([playerAction?.actorId??original,...participants]);const involved=[...explicit];let crew=roster(s,involved);
 const end=clockUnits(s)+count;
 if(playerAction!=null)for(const p of crew.people.filter(p=>explicit.has(p.id)))scheduleActor(s,p,playerAction,count);
 while(clockUnits(s)<end){
  const now=clockUnits(s);
  if(s.incidentResponsePolicy){const q=s.people[s.government?.publicDesk?.clerk];if(q&&crew.people.includes(q)){const a=schedule(q);if(a.current&&a.current.until<=now)complete(s,q);if(!a.current){const service=choose(q,crew.owned.get(q.id),s);begin(s,q,service,service.units??actionUnits(service));}}}
  for(const p of crew.people){const a=schedule(p);if(a.current&&a.current.until<=now)complete(s,p);if(!a.current){const act=choose(p,crew.owned.get(p.id),s);begin(s,p,act,act.units??actionUnits(act));}}
  const dayBoundary=(Math.floor(now/96)+1)*96,weekBoundary=(Math.floor(now/672)+1)*672,daypartBoundary=(Math.floor(now/16)+1)*16;
  let next=Math.min(end,dayBoundary,weekBoundary,daypartBoundary);for(const p of crew.people)next=Math.min(next,schedule(p).current.until);
  if(!(next>now))throw Error('Scheduled action failed to advance time');
  const delta=next-now;for(const p of crew.people)accrue(p,delta);
  const a=s.clock.aggregate,t=timeOf(now),day=t.dayUnit;
  if(day<24||day>=88)a.sleep+=crew.residents*delta;else if(t.weekday<=WORK_DAYS_PER_WEEK&&day>=32&&day<64){a.work+=crew.workers*delta;a.idle+=(crew.residents-crew.workers)*delta;}else a.idle+=crew.residents*delta;
  s.clock.units=next;s.clock.elapsed=Math.floor(next/16);
  for(const p of crew.people)if(schedule(p).current?.until===next)complete(s,p);
  if(next===dayBoundary)for(const p of crew.people){const a=schedule(p);a.lastDaySleep=a.slept;a.slept=0;a.workDayUnits=0;}
  if(next===weekBoundary){settle(s);initClock(s);s.clock.lastWeekAggregate=s.clock.aggregate;s.clock.aggregate={sleep:0,work:0,idle:0};for(const p of s.people)if(p.schedule){p.schedule.lastWeekWork=p.schedule.work;p.schedule.work={};}crew=roster(s,involved);}
  if(!worldOnly&&(s.gameOver||s.playerId!==original))break;
 }
 // Materialize the clerk's next real appointment reservation at an action
 // boundary, without advancing the clock or moving the person. A visitor
 // can observe/consume the complete four-unit slot, never a predicted trip.
 const clerk=s.people[s.government?.publicDesk?.clerk];
 if(clerk&&!clerk.dead&&!clerk.departed&&!clerk.rep&&clerk.civicJob==='clerk'&&!schedule(clerk).current)
   {const a=choose(clerk,crew.owned.get(clerk.id),s);begin(s,clerk,a,a.units??actionUnits(a));}
}
export function advanceBlocks(s,settle,count,playerAction=null,worldOnly=false){return advanceUnits(s,settle,count*16,playerAction,worldOnly);}
