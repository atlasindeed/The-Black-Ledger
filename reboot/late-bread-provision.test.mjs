import test from 'node:test';import assert from 'node:assert/strict';
import {wardFood,productionRecord,settleNewBreadProvision} from './ward-production.mjs';
function fixture(cash=3){
 const p={id:0,age:30,homeWard:0,locationWard:0,cash},bakery={id:7,market:'bread',ward:'Home',loaves:0,cash:0,shares:{0:100}};
 const s={week:2,clock:{units:672},people:[p],playerId:-1,wards:[{name:'Home'}],firms:[bakery],town:{cash:0},region:{cash:0,stock:{food:0},foodPortions:0},transport:{routes:[]},imports:0};
 const money=()=>p.cash+bakery.cash+s.town.cash+s.region.cash;
 productionRecord(s,0,{raw:0,produced:0,exported:0,wage:0,...wardFood(s,0,1)});
 assert.equal(p.wardProvision.fulfilled,false);return {s,p,bakery,money,w:s.wards[0].production};
}
test('a newly baked loaf clears exactly one previously funded but unserved local need and real bakery receipt',()=>{
 const {s,p,bakery,money,w}=fixture();assert.deepEqual(p.wardProvision.awaitingBakedStock,{cash:3});bakery.loaves=2;
 settleNewBreadProvision(s,bakery);
 assert.equal(bakery.loaves,1);assert.equal(bakery.cash,3);assert.equal(p.cash,0);assert.equal(money(),3);
 assert.equal(p.hungry,false);assert.deepEqual(p.wardProvision,{week:2,ward:0,fulfilled:true,source:'local',payer:0,paid:3,newlyBaked:{firm:7,cashAtAssessment:3}});
 assert.deepEqual(w.last.customers,[{person:0,payer:0,source:'local',paid:3,newlyBaked:7}]);
 for(const k of ['localNamed','portions','namedConsumed'])assert.equal(w.last[k],1);
 assert.equal(w.last.paid,3);assert.equal(w.last.unmetNamed,0);assert.equal(w.provision.unmetNamed,0);assert.equal(w.food,1);assert.equal(w.namedFood,1);assert.equal(w.foodPayments,3);
 const before=structuredClone(s);settleNewBreadProvision(s,bakery);assert.deepEqual(s,before);assert.deepEqual(bakery.pending.received,{'household bread':3});
});
test('no sale without actual stock, previously funded need, current physical presence, or unspent funds',()=>{
 for(const blocked of ['unfunded','moved','detailed','closed','empty','spent','otherward','already fed','sick','departed']){
 const {s,p,bakery}=fixture(blocked==='unfunded'?2:3);bakery.loaves=1;
 if(blocked==='unfunded')p.cash=3;
 if(blocked==='moved')p.locationWard=1;
 if(blocked==='detailed')p.rep={};
 if(blocked==='closed')bakery.closed=1;
 if(blocked==='empty')bakery.loaves=0;
 if(blocked==='spent')p.cash=2;
 if(blocked==='otherward')bakery.ward='Away';
 if(blocked==='already fed')p.hungry=false;
 if(blocked==='sick')p.sick=true;
 if(blocked==='departed')p.departed=true;
 const before=structuredClone(s);settleNewBreadProvision(s,bakery);assert.deepEqual(s,before,blocked);
 }
});
test('seed 1851 actual ordinary resident purchases the newly baked physical loaf from existing 3d at week17',async()=>{
 const {startCampaign}=await import('./campaign-start.mjs'),{advanceWorld,census}=await import('./game.mjs');
 const s=startCampaign(1851),money=census(s).money;advanceWorld(s,16);const p=s.people[168],b=s.firms[12],r=p.wardProvision;
 assert.equal(s.week,17);assert.equal(p.cash,0);assert.equal(p.hungry,false);assert.deepEqual(r.newlyBaked,{firm:12,cashAtAssessment:3});
 assert.equal(r.paid,3);assert.equal(r.source,'local');assert.equal(b.sales,b.statement.received['household bread']);assert.ok(b.statement.received['household bread']>=3);assert.equal(census(s).money,money);
});
