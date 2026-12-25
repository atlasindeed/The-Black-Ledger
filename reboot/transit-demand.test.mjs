import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {travelPlan,recordServiceFallback} from './mobility.mjs';
import {reserveActor,clockUnits} from './action-time.mjs';
test('a full service is observed only via an actual displaced walk, never a read-only route check',()=>{
 const s=start(),p=s.people[0],r=s.transport.routes[0],money=census(s).money;
 r.weekly=r.capacity;
 const before=structuredClone(s),walk=travelPlan(s,p,0);
 assert.deepEqual(s,before);
 assert.equal(walk.route,null);assert.deepEqual(walk.serviceFallback,{route:0,destination:0,reason:'capacity'});
 assert.equal(recordServiceFallback(s,p,walk),false);
 const cur=reserveActor(p,walk,clockUnits(s));assert.equal(recordServiceFallback(s,p,cur),true);assert.equal(recordServiceFallback(s,p,cur),false);
 assert.equal(Object.values(r.displacedJourneys).length,1);
 assert.equal(Object.values(r.displacedJourneys)[0].person,p.id);
 assert.deepEqual(travelPlan(s,p,0,'walk').serviceFallback,undefined);
 assert.equal(census(s).money,money);
});
test('real ordinary scheduled people walk when service is full; named demand rolls into the actual closed period',()=>{
 const s=start(),money=census(s).money;
 act(s,'idle 144h');
 let observed=s.transport.routes.flatMap(r=>Object.values(r.displacedJourneys??{}));
 assert.ok(observed.length>0);assert.ok(observed.every(d=>s.people[d.person]&&d.source==='actual walking departure after capacity block'));
 const copies=structuredClone(observed);
 act(s,'idle 24h');observed=s.transport.routes.flatMap(r=>r.lastDisplacedJourneys??[]);
 for(const x of copies)assert.ok(observed.some(d=>d.person===x.person&&d.unit===x.unit&&d.destination===x.destination));
 assert.equal(census(s).money,money);
});
