// One actual weekly-capacity snapshot, evaluated as a single day's static
// dispatch puzzle. It does not command NPCs, spend fares, or invent rail routes.
import {homeWard,workWard,wardRoundTripUnits} from '../reboot/mobility.mjs';
import {actionUnits,budget,timeOf,clockUnits,UNITS_PER_DAY} from '../reboot/action-time.mjs';
const ordinary=budget(['sleep','work','work','eat','prepare','shop']);
export function dispatchCases(s){
 const out=[],now=clockUnits(s),t=timeOf(now);
 if(t.weekday>5||t.dayUnit!==0)return out;
 for(const r of s.transport.routes){
  if(!r.workers.length||r.capacity-r.weekly<2)continue;
  const people=s.people.filter(p=>!p.dead&&!p.departed&&!p.rep&&p.age>=18&&!p.sick&&workWard(s,p)!=null&&homeWard(s,p)!==workWard(s,p)&&r.wards.includes(homeWard(s,p))&&r.wards.includes(workWard(s,p))).map(p=>{
   const origin=homeWard(s,p),work=workWard(s,p),walk=wardRoundTripUnits(origin,work),hops=walk/(2*actionUnits({action:'travel',route:null}));const ride=2*actionUnits({action:'travel',route:r.id,hops});
   return {id:p.id,name:p.name,origin:s.wards[origin].name,work:s.wards[work].name,walkUnits:walk,rideUnits:ride,canWalk:ordinary+walk<=UNITS_PER_DAY,canRide:p.cash>=r.fare&&ordinary+ride<=UNITS_PER_DAY,fareAffordable:p.cash>=r.fare,rideTimeFits:ordinary+ride<=UNITS_PER_DAY};
  });
  const seats=r.capacity-r.weekly,eligible=people.filter(p=>p.canRide).length,critical=people.filter(p=>p.canRide&&!p.canWalk).length;
  if(people.length<4||critical<1||eligible*2<=seats)continue;
  out.push({id:'dispatch:'+now+':'+r.id,week:s.week,day:t.day,weekday:t.weekday,unit:now,route:r.name,routeId:r.id,totalWeeklyBoardings:r.capacity,alreadyUsed:r.weekly,seats,fare:r.fare,ordinaryUnits:ordinary,dayUnits:UNITS_PER_DAY,people});
 }
 return out;
}
export function score(c,choices){
 if(!choices||typeof choices!=='object'||Object.keys(choices).length!==c.people.length)throw Error('Assign each named worker exactly once');
 let used=0,worked=0,units=0,fares=0;const rows=[];
 for(const p of c.people){
  const m=choices[p.id];if(!['walk','ride','miss'].includes(m))throw Error('Invalid choice for '+p.name);
  if(m==='walk'&&!p.canWalk)throw Error(p.name+' cannot fit a walking round trip into their workday');
  if(m==='ride'&&!p.canRide)throw Error(p.name+' cannot afford or complete that ride');
  if(m==='ride'){used+=2;units+=p.rideUnits;fares+=c.fare;worked++;}
  if(m==='walk'){units+=p.walkUnits;worked++;}
  rows.push({id:p.id,name:p.name,mode:m,units:m==='walk'?p.walkUnits:m==='ride'?p.rideUnits:0,paid:m==='ride'?c.fare:0});
 }
 if(used>c.seats)throw Error('Too many round-trip boardings');
 return {worked,missed:c.people.length-worked,used,remaining:c.seats-used,travelMinutes:units*15,fares,score:worked*100000-units*10-fares,rows};
}
export function bestPlan(c){
 let dp=new Map([[0,{score:0,choices:{}}]]);
 for(const p of c.people){
  const next=new Map();for(const [used,entry] of dp)for(const opt of ['miss',...(p.canWalk?['walk']:[]),...(p.canRide?['ride']:[])]){
   const n=used+(opt==='ride'?2:0);if(n>c.seats)continue;
   const v=entry.score+(opt==='miss'?0:100000-(opt==='ride'?p.rideUnits:p.walkUnits)*10-(opt==='ride'?c.fare:0));
   if(!next.has(n)||next.get(n).score<v)next.set(n,{score:v,choices:{...entry.choices,[p.id]:opt}});
  }dp=next;
 }
 const best=[...dp.values()].sort((a,b)=>b.score-a.score)[0];return score(c,best.choices);
}


// A post-assessment explanation of the exact scored rows. No new scoring,
// chosen outcome or vehicle schedule is synthesized. A missed shift's reason
// is a constraint in this allocation, not a claim about the worker's motive.
function auditJourney(c,p,row,plan){
 const completes=row.mode!=='miss';
 let constraint=null;
 if(!completes){
  if(p.canWalk)constraint='Walk is feasible; shift left unassigned by this plan.';
  else if(p.canRide&&plan.remaining>=2)constraint='Ride is feasible and two boardings remain; shift left unassigned.';
  else if(p.canRide)constraint='Ride required; fewer than two boardings remain in this plan.';
  else constraint='Neither permitted round trip is feasible.';
 }
 return {mode:row.mode,completes,travelUnits:row.units,travelMinutes:row.units*15,
  remainingMinutes:completes?(c.dayUnits-c.ordinaryUnits-row.units)*15:null,
  paid:row.paid,boardings:row.mode==='ride'?2:0,constraint};
}
export function dispatchAudit(c,submitted,benchmark){
 const playerById=new Map(submitted.rows.map(x=>[x.id,x])),bestById=new Map(benchmark.rows.map(x=>[x.id,x]));
 const describe=p=>({walkMinutes:p.walkUnits*15,rideMinutes:p.rideUnits*15,walkFits:p.canWalk,
  rideTimeFits:p.rideTimeFits??(c.ordinaryUnits+p.rideUnits<=c.dayUnits),
  fareAffordable:p.fareAffordable??(c.ordinaryUnits+p.rideUnits<=c.dayUnits?p.canRide:null),canRide:p.canRide});
 const workers=c.people.map(p=>({id:p.id,name:p.name,origin:p.origin,work:p.work,constraints:describe(p),
  submitted:auditJourney(c,p,playerById.get(p.id),submitted),benchmark:auditJourney(c,p,bestById.get(p.id),benchmark)}));
 const tally=plan=>({worked:plan.worked,missed:plan.missed,boardings:plan.used,remaining:plan.remaining,
  returnTrips:plan.used/2,spareReturnTrips:Math.floor(plan.remaining/2),unpairedBoardings:plan.remaining%2,travelMinutes:plan.travelMinutes,fares:plan.fares});
 return {route:{name:c.route,day:c.day,capacity:c.totalWeeklyBoardings,usedBefore:c.alreadyUsed,available:c.seats,
  maxReturnTrips:Math.floor(c.seats/2),fare:c.fare,ordinaryUnits:c.ordinaryUnits,dayUnits:c.dayUnits},
  submitted:tally(submitted),benchmark:tally(benchmark),
  comparison:{additionalShifts:benchmark.worked-submitted.worked,travelMinutesDelta:benchmark.travelMinutes-submitted.travelMinutes,
   faresDelta:benchmark.fares-submitted.fares,boardingsDelta:benchmark.used-submitted.used,
   differentAssignments:workers.filter(w=>w.submitted.mode!==w.benchmark.mode).length},
  workers};
}
