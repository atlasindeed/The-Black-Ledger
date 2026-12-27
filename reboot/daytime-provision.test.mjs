import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {act,census} from './game.mjs';
import {timeOf,clockUnits} from './action-time.mjs';import {provisionTrip} from './meal-destination.mjs';
import {employmentIdentity} from './employment.mjs';import {provisionBakery,nearbyStaples} from './provisions.mjs';
test('actual free-day funded adult can walk to a real public meal and return within the same ordinary day',()=>{
 const base=startCampaign(1851),s=structuredClone(base),money=census(s).money;s.daytimeProvisionAutonomy=true;
 for(const state of [base,s])for(const id of [31,8]){const p=state.people[id];p.hungry=true;p.foodStock=0;delete p.lastTimedMealUnit;}
 const p=s.people[31],q=s.people[8],initial=p.cash;
 assert.equal(p.homeWard,7);assert.equal(employmentIdentity(s,p),null);assert.ok(!s.firms.some(b=>!b.closed&&b.owner===p.id));assert.ok(s.firms.some(b=>!b.closed&&b.owner===q.id));
 assert.ok(!provisionBakery(s,p)&&nearbyStaples(s,p).length===0);assert.equal(provisionTrip(s,p,timeOf(68)),null);
 const trip=provisionTrip(s,p,timeOf(32),{daytime:true});assert.equal(trip.route,null);assert.equal(trip.mealDestination,3);
 act(base,'idle 20h');act(s,'idle 20h');
 assert.equal(base.people[31].hungry,true);assert.equal(base.people[31].cash,initial);
 assert.equal(p.hungry,false);assert.equal(p.cash,initial-3);assert.equal(p.mealTrip.daytime,true);assert.equal(p.mealTrip.arrivedUnit,48);assert.equal(p.mealTrip.mealUnit,52);assert.equal(p.mealTrip.returnedUnit,68);assert.equal(p.mealTrip.acquired.paid,3);assert.equal(p.foodStock,0);assert.equal(clockUnits(s),clockUnits(base));assert.equal(census(s).money,money);
 assert.equal(q.mealTrip?.daytime,undefined);assert.equal(q.schedule.workDayUnits,base.people[8].schedule.workDayUnits);
 assert.ok(s.events.some(e=>e[2].kind==='provision journey meal'&&e[2].actors.includes(p.id)&&e[2].paid===3));
});
test('daytime planning still cannot invent money, a journey after deadline, or remote stock',()=>{
 const s=startCampaign(1851),p=s.people[31];p.hungry=true;const before=structuredClone(s);assert.ok(provisionTrip(s,p,timeOf(32),{daytime:true}));assert.deepEqual(s,before);
 const q=structuredClone(p);q.cash=2;assert.equal(provisionTrip(s,q,timeOf(32),{daytime:true}),null);assert.equal(provisionTrip(s,p,timeOf(84),{daytime:true}),null);
});
