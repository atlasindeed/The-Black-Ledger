import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {calendar,isOccupied} from './clock.mjs';
import {actionUnits,reserveActor,budget,UNITS_PER_DAY,UNITS_PER_WEEK,venueAt} from './action-time.mjs';
import {travelPlan} from './mobility.mjs';
import {venueFor,visiblePeople,known} from './social.mjs';
test('fresh six-penny character earns an outer-town room, fits full workday, local shopping, eating and sleep',()=>{
 const s=start(),p=s.people[s.playerId],money=census(s).money,bakery=s.firms[12];assert.equal(p.cash,6);
 const walk=ward=>{while(p.locationWard!==ward)act(s,'walk '+ward);};
 act(s,'work 12');
 walk(6);act(s,'rentroom');assert.equal(p.homeWard,6);assert.equal(p.residence.kind,'rented');
 const remaining=(88-calendar(s).dayUnit+UNITS_PER_DAY)%UNITS_PER_DAY;if(remaining)act(s,'idle '+remaining+'u');act(s,'sleep 8h');
 assert.equal(calendar(s).hour,6);
 const begin=s.clock.units;walk(3);act(s,'work 12');act(s,'work 12');const stock=bakery.loaves;act(s,'buybread');assert.equal(bakery.loaves,stock-1);assert.equal(p.foodStock,1);walk(6);act(s,'eat');act(s,'sleep 8h');
 assert.equal(s.clock.units-begin,92);assert.ok(s.clock.units-begin<=UNITS_PER_DAY);assert.equal(p.locationWard,p.homeWard);assert.equal(calendar(s).hour,5);assert.equal(calendar(s).minute,0);assert.equal(p.foodStock,0);assert.equal(p.hungry,false);assert.ok(p.cash>6);assert.equal(census(s).money,money);
});
test('identical actors reserve same travel, work and non-overlapping time',()=>{
 const s=start(),p=s.people[s.playerId],q=s.people.find(q=>q.id!==p.id&&!q.dead&&q.age>=18&&q.rep);
 const a={...p,schedule:{},locationWard:6},b={...q,schedule:{},locationWard:6};
 const tripA=travelPlan(s,a,3,'walk'),tripB=travelPlan(s,b,3,'walk');assert.deepEqual(tripA,tripB);assert.equal(actionUnits(tripA),4);
 for(const actor of [a,b]){assert.equal(reserveActor(actor,tripA,24).until,28);assert.throws(()=>reserveActor(actor,'work',27),/occupied/);assert.equal(reserveActor(actor,'work',28).until,44);}
 assert.equal(UNITS_PER_WEEK,7*UNITS_PER_DAY);assert.equal(budget([24,'work','work','buybread','eat','sleep']),92);
});
test('public presence derives from completed movement and reserved leisure, not projected venue',()=>{
 const s=start(),p=s.people[0],money=census(s).money;
 assert.ok(!visiblePeople(s,p).some(q=>!known(p,q)));
 const places=['market','garden','reading-room'];let found;
 for(let i=0;i<80&&!found;i++){
  const t=calendar(s);
  if(t.dayUnit<24||t.dayUnit>=88){act(s,'sleep 4h');continue;}
  const place=places[i%3];act(s,'go '+place);act(s,'idle 1u');
  for(const q of s.people.filter(q=>venueFor(s,q))){assert.equal(venueFor(s,q),venueAt(q.locationWard));assert.ok(!isOccupied(q,s.clock.units));}
  found=visiblePeople(s,p).find(q=>q.id!==p.id&&!known(p,q));if(!found)act(s,'idle 1h');
 }
 assert.ok(found,'a real public encounter should be possible');
 assert.equal(found.locationWard,p.locationWard);const when=s.clock.units;act(s,'meet '+found.id);assert.equal(s.clock.units-when,actionUnits('meet'));assert.ok(known(p,found));assert.equal(found.schedule.last.unit,p.schedule.last.unit);assert.equal(census(s).money,money);
});
