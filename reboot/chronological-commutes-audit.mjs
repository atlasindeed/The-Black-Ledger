import {start,advanceWorld,census} from './game.mjs';
import assert from 'node:assert/strict';
const weeks=Number(process.argv[2]??4),out=[];
for(const seed of [1851,1853])for(const chronological of [false,true]){
 const s=start(seed);if(chronological)s.chronologicalCommutes=true;const money=census(s).money,records=[];
 for(let i=0;i<weeks;i++){
  advanceWorld(s,1);assert.equal(census(s).money,money);
  const routes=s.transport.routes.map(r=>({route:r.id,used:r.lastWeekRides,capacity:r.capacity,revenue:r.lastRevenue,coarseBoardings:r.lastRiders.filter(x=>x.source==='timed boarding'&&!s.people[x.person].rep).length,aggregateJourneys:r.lastRiders.filter(x=>x.source==='weekly commute aggregate').reduce((n,x)=>n+x.journeys,0),displaced:r.lastDisplacedJourneys?.length||0}));
  const commuters=s.people.filter(p=>p.lastCommute?.week===s.week&&p.lastCommute.home!==p.lastCommute.work);
  records.push({week:s.week,people:s.people.length,money,routes,commuters:commuters.length,zeroAttendance:commuters.filter(p=>!(p.lastCommute.attendance??p.lastCommute.days/5)).length,attendanceEquivalent:commuters.reduce((n,p)=>n+(p.lastCommute.attendance??p.lastCommute.days/5),0),hungry:s.people.filter(p=>!p.dead&&!p.departed&&p.hungry).length});
 }
 out.push({seed,chronological,records});
}
console.log(JSON.stringify(out,null,2));
