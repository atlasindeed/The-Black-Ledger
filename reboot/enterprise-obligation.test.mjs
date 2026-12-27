import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';
import {recordedEnterpriseParty,recordedEnterpriseMarkets} from './enterprise-obligation.mjs';
function fixture(){
 const b={id:0,market:'fraud',ward:'A',owner:0,shares:{0:100},org:null,client:1},party={id:1,market:'ordinary',ward:'B',owner:1,shares:{1:100},org:null};
 const s={week:4,firms:[b,party],people:[{id:0},{id:1},{id:2}],orgs:{},propertySites:{sites:[{ward:'A',occupant:0},{ward:'B',occupant:1}]},events:[[3,'fixture recorded reference',{kind:'assignment',firm:0,target:1,actors:[0,1]}]]};return{s,b,party};
}
test('only the pre-existing dated reference and current recorded ledger parties are accepted',()=>{
 const {s,b,party}=fixture(),before=structuredClone(s);assert.deepEqual(recordedEnterpriseParty(s,b),{party,status:'recorded party verified'});assert.deepEqual(s,before);
 for(const kind of ['missing','dangling','without record','stale event','closed','departed','dead','same owner','same organization','ownership changed','author changed','no premises','corporate custody']){
  const {s,b,party}=fixture();
  if(kind==='missing')delete b.client;if(kind==='dangling')b.client=99;if(kind==='without record')s.events=[];if(kind==='stale event')s.events.push([4,'fixture stale reference',{kind:'assignment',firm:0,target:2,actors:[0,2]}]);
  if(kind==='closed')party.closed=4;if(kind==='departed')s.people[1].departed=1;if(kind==='dead')s.people[1].dead=1;
  if(kind==='same owner'){party.owner=0;party.shares={0:100};}if(kind==='same organization'){b.org=1;party.org=1;}
  if(kind==='ownership changed'){party.owner=2;party.shares={2:100};}if(kind==='author changed'){b.owner=2;b.shares={2:100};}
  if(kind==='no premises')s.propertySites.sites.pop();if(kind==='corporate custody')party.corporateCustody={};
  const before=structuredClone(s);assert.equal(recordedEnterpriseParty(s,b).party,null,kind);assert.deepEqual(s,before,kind);
 }
});
test('natural strict opening does not invent a recorded party or book its money loss',()=>{
 const s=startCampaign(1851),money=census(s).money;s.strictEnterpriseObligations=true;advanceWorld(s,1);
 for(const b of s.firms.filter(f=>recordedEnterpriseMarkets.has(f.market)&&f.lastObligationSettlement?.week===s.week)){
  assert.equal(b.lastObligationSettlement.status,'missing recorded party');assert.equal(b.lastObligationSettlement.paid,0);assert.equal(b.lastObligationSettlement.party,undefined);assert.equal(b.sales,0);assert.equal(b.statement.received.sales??0,0);
  assert.ok(!s.events.some(e=>e[0]===s.week&&e[2].kind==='racket revenue'&&e[2].firm===b.id));
 }
 assert.ok(s.firms.some(b=>b.lastObligationSettlement?.week===s.week));assert.equal(census(s).money,money);
});
test('strict settlement retains a pre-recorded fixture party and the existing booked receipt, with no new party selection',()=>{
 const base=startCampaign(1851),b=base.firms[5],party=base.firms[12],money=census(base).money;
 b.client=party.id;base.events.push([base.week,'fixture only: existing ledger reference',{kind:'assignment',firm:b.id,target:party.id,actors:[b.owner,party.owner]}]);
 const s=structuredClone(base);s.strictEnterpriseObligations=true;advanceWorld(base,1);advanceWorld(s,1);
 const x=s.firms[b.id],y=base.firms[b.id];assert.equal(x.lastObligationSettlement.status,'recorded party verified');assert.equal(x.lastObligationSettlement.party,party.id);assert.ok(x.sales>0);assert.equal(x.sales,y.sales);assert.equal(x.statement.received.sales,y.statement.received.sales);assert.equal(x.lastObligationSettlement.paid,x.sales);assert.equal(census(s).money,money);assert.equal(census(base).money,money);
});
