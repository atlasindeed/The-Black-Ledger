import {travelStep,homeWard,workWard,travelPlan} from './mobility.mjs';
import {actionUnits,timeOf,reserveActor,UNITS_PER_DAY,UNITS_PER_WEEK,UNITS_PER_DAYPART,WORK_DAYS_PER_WEEK,PUBLIC_VENUES,preferredVenue} from './action-time.mjs';
import {provisionBakery,buyBread,eatBread} from './provisions.mjs';
export const BLOCKS=['Early morning','Morning','Noon','Afternoon','Evening','Late night'];
export const WEEK_BLOCKS=42;
export {UNITS_PER_DAY,UNITS_PER_WEEK};
export function schedule(p){
 const a=p.schedule??={fatigue:0,awake:0,slept:0,last:null,work:{}};
 a.work??={};a.fatigue??=0;a.awake??=0;a.slept??=0;a.workDayUnits??=0;return a;
}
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
export const clockUnits=s=>s.clock.units??s.clock.elapsed*UNITS_PER_DAYPART;
export function calendar(s){const t=timeOf(clockUnits(s));return {...t,label:BLOCKS[t.block]};}
export function forced(p){const a=schedule(p);return a.fatigue>=8||a.awake>=6;}
export function fatigued(p){const a=schedule(p);return a.fatigue>=6||a.awake>=5;}
export function isOccupied(p,now){const a=p.schedule?.current;return !!a&&a.until>now&&!['idle','recovery','leisure'].includes(a.action);}
const asAction=a=>typeof a==='string'?{action:a}:a;
function choose(p,owned,s){
 const now=clockUnits(s),t=timeOf(now),day=t.dayUnit,a=schedule(p),house=homeWard(s,p);
 const go=destination=>s.transport&&destination!=null&&destination>=0&&(p.locationWard??house)!==destination?travelPlan(s,p,destination):null;
 if(forced(p))return {action:'forced rest'};
 if(p.sick)return {action:'sleep',units:16};
 // Go home before retiring; sleep may occur elsewhere if the remaining day is exhausted.
 if(day>=88||day<24){if(day>=88&&p.locationWard!==house){const trip=go(house);if(trip)return trip;}return {action:'sleep',units:(day<24?24:120)-day};}
 if((p.hungry||p.foodStock>0)&&p.lastMealDay!==t.day&&(day>=72||day>=24&&day<28)&&p.mealAttempt!==t.day*2+(day>=72?1:0)){
   if(p.foodStock>0)return {action:'eat'};
   const b=provisionBakery(s,p);if(b&&b.loaves>0&&p.cash>=3)return {action:'buybread'};
   p.mealAttempt=t.day*2+(day>=72?1:0);
 }
 let firm=null,goal=workWard(s,p);
 if(p.job!=null)firm=p.job;else if(p.civicJob)firm='civic:'+p.civicJob;else if(p.industryJob!=null)firm='industry:'+p.industryJob;else if(p.transitJob!=null)firm='transit:'+p.transitJob;
 else if(owned?.length){firm=owned[t.day%owned.length];goal=s.wards.findIndex(w=>w.name===s.firms[firm]?.ward);}
 if(firm!=null&&t.weekday<=WORK_DAYS_PER_WEEK&&day>=24&&day<68&&a.workDayUnits<32){
  const trip=go(goal);if(trip)return trip;
  if(day<32)return {action:'idle',units:32-day};
  return {action:'work',firm,units:Math.min(actionUnits('work'),32-a.workDayUnits,68-day)};
 }
 // Leisure is a real destination and a reservation, not a projected location.
 // Unhoused actors prioritize subsistence/rest by default; they can still explicitly visit public places.
 // Family members visiting together select the same home-based venue on leisure days.
 if(p.age>=18&&(p.residence?.kind!=='street'||t.weekday===7&&p.partner!=null)&&day>=32&&day<80&&(firm==null||day>=68||t.weekday>WORK_DAYS_PER_WEEK)){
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
 for(const p of s.people){if(p.dead||p.departed)continue;if(p.rep||explicit.has(p.id))people.push(p);else background++;}
 return {owned,people,residents:s.wards.reduce((n,w)=>n+w.residents,0)+background,workers:s.wards.reduce((n,w)=>n+w.workers,0)};
}
function begin(s,p,activity,units){const a=schedule(p),act=asAction(activity);
 if(act.action==='forced rest'&&(a.fatigue>=8||a.awake>=8)){p.sick=Math.max(p.sick||0,2);if(p.health)p.health.wear+=25;}
 if(act.action==='forced rest'&&p.id===s.playerId)s.events.push([s.week,p.name+' was forced to rest from exhaustion',{kind:'fatigue',actors:[p.id],unit:clockUnits(s)}]);
 return reserveActor(p,act,clockUnits(s),units);
}
function complete(s,p){
 const a=schedule(p),cur=a.current;if(!cur)return;
 if(cur.action==='travel')travelStep(s,p,cur);
 if(cur.action==='eat'&&!cur.executed){try{eatBread(p);}catch{p.hungry=true;}p.lastMealDay=timeOf(clockUnits(s)).day;}
 if(cur.action==='buybread'&&!cur.executed){try{buyBread(s,p,1);}catch{}}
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
 const original=s.playerId,participants=playerAction?.people||[],explicit=new Set([original,...participants]);let crew=roster(s,participants);
 const end=clockUnits(s)+count;
 if(playerAction!=null)for(const p of crew.people.filter(p=>explicit.has(p.id)))scheduleActor(s,p,playerAction,count);
 while(clockUnits(s)<end){
  const now=clockUnits(s);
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
  if(next===weekBoundary){settle(s);initClock(s);s.clock.lastWeekAggregate=s.clock.aggregate;s.clock.aggregate={sleep:0,work:0,idle:0};for(const p of s.people)if(p.schedule){p.schedule.lastWeekWork=p.schedule.work;p.schedule.work={};}crew=roster(s,participants);}
  if(!worldOnly&&(s.gameOver||s.playerId!==original))break;
 }
}
export function advanceBlocks(s,settle,count,playerAction=null,worldOnly=false){return advanceUnits(s,settle,count*16,playerAction,worldOnly);}
export function attended(s,p,firm){return !s.clock||(schedule(p).work[firm]||0)>0;}
