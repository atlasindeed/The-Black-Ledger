import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {act,census} from './game.mjs';import {provisionTrip} from './meal-destination.mjs';import {nearbyStaples,provisionBakery} from './provisions.mjs';import {timeOf,clockUnits} from './action-time.mjs';
test('ordinary independently scheduled resident can visit a public market for a paid local meal without knowing remote stock',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[0],money=census(s).money,initial=p.cash;
 assert.equal(p.locationWard,2);assert.ok(!provisionBakery(s,p)&&nearbyStaples(s,p).length===0);
 p.hungry=true;delete p.lastTimedMealUnit;p.foodStock=0;s.playerId=1;
 const before=structuredClone(s),t=timeOf(68),trip=provisionTrip(s,p,t);assert.deepEqual(s,before);assert.equal(trip.mealDestination,3);assert.equal(trip.route,null);
 act(s,'idle 20h');assert.ok(p.mealTrip?.ward===3,'actual reserved market journey');assert.ok(p.lastMealDay===1,'actual local meal');assert.equal(p.hungry,false);assert.equal(p.mealTrip.status,'fed');assert.ok(s.events.some(e=>e[2].kind==='provision journey meal'&&e[2].actors.includes(p.id)));assert.ok(p.cash===initial-3||p.cash===initial-4);assert.equal(census(s).money,money);
});
test('no affordable or time-compatible provision journey is invented',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[0];p.hungry=true;
 const q=structuredClone(p);q.cash=2;assert.equal(provisionTrip(s,q,timeOf(68)),null);assert.equal(provisionTrip(s,p,timeOf(86)),null);
});
