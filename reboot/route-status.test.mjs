import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {travelPlan} from './mobility.mjs';
import {localRouteStatus,localRouteView} from './route-status.mjs';
import {readFileSync} from 'node:fs';
test('established assignment day exposes real local route saturation and reset equally',()=>{
 const s=start(),f=JSON.parse(readFileSync(new URL('assignment-established-day.json',import.meta.url),'utf8')),money=census(s).money;
 for(const c of f.prerequisites)act(s,c);act(s,'idle 1h');
 const p=s.people[s.playerId],q=s.people.find(q=>q.id!==p.id&&q.rep&&!q.dead&&!q.departed&&q.locationWard===p.locationWard&&q.cash>=1),snap=structuredClone(s),view=localRouteStatus(s,p);
 assert.equal(view.routes.length,1);assert.deepEqual(view.routes[0],{id:0,name:'Municipal Crown Omnibus',dailyFare:1,serviceStatus:'at capacity',used:90,capacity:90,remaining:0,canBoard:false});
 assert.match(localRouteView(s,p),/90\/90 weekly journeys · at capacity/);assert.ok(q);
 assert.equal(localRouteStatus(s,q).routes[0].canBoard,false);
 assert.throws(()=>act(s,'ride 0 1'),/No available/);assert.throws(()=>travelPlan(s,q,1,0),/No available/);assert.deepEqual(s,snap);assert.doesNotMatch(JSON.stringify(view),/owner|revenue|worker|riders|shares/);
 for(const c of f.day.slice(1))act(s,c);
 assert.equal(s.people[0].locationWard,2);assert.equal(s.clock.units,696);assert.equal(s.week,2);assert.equal(localRouteStatus(s,s.people[0]).routes[0].remaining,90);assert.equal(localRouteStatus(s,s.people[0]).routes[0].canBoard,true);assert.equal(census(s).money,money);
});
