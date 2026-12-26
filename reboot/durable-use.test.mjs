import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{startCampaign}from'./campaign-start.mjs';import{recordDurableActivity,durableUseLimit,durableUseDue,durableUsePercent,validateWearProfile}from'./durable-use.mjs';import{durableReplacementDue,durableServiceWeeks}from'./durable-lifecycle.mjs';import{validatePossessionDefinition}from'./possessions.mjs';
test('actual registered owner, equipped possession, weighted recorded work/travel, no sleep or duplicate coarse settlement',()=>{
 const s=startCampaign(1851,{ordinaryDurableUse:true}),p=s.people[0],x={id:'fixture-wear-only',item:'work-apron',owner:p.id,holder:p.id,type:'person',equipped:true,boughtWeek:1,replaceWeek:53,serviceWeeks:52};p.durables=[x];
 assert.equal(s.ordinaryDurableLifecycle,true);assert.equal(durableUseLimit(x),52*320);recordDurableActivity(s,p,'work',16);assert.equal(x.wearUse.workUnits,16);assert.equal(x.wearUse.weightedUnits,32);
 recordDurableActivity(s,p,'travel',8);recordDurableActivity(s,p,'sleep',32);assert.equal(x.wearUse.weightedUnits,32);recordDurableActivity(s,{...p},'work',8);assert.equal(x.wearUse.weightedUnits,32);
 x.equipped=false;recordDurableActivity(s,p,'work',16);assert.equal(x.wearUse.weightedUnits,32);x.equipped=true;
 recordDurableActivity(s,p,'work',32,{settlement:'fixture-current-work'});recordDurableActivity(s,p,'work',32,{settlement:'fixture-current-work'});assert.equal(x.wearUse.weightedUnits,96);
 assert.equal(durableUseDue(s,x),false);assert.ok(durableUsePercent(s,x)<100);assert.equal(durableReplacementDue(s,p,{product:'work-apron',serviceWeeks:52}),false);
 const remaining=durableUseLimit(x)-x.wearUse.weightedUnits;recordDurableActivity(s,p,'work',remaining/2);assert.equal(durableUseDue(s,x),true);assert.equal(durableReplacementDue(s,p,{product:'work-apron',serviceWeeks:52}),true);assert.ok(p.durables.includes(x));
});
test('unbound household/carpentry/farm tool definitions validate without creating stock, use, purchase or repair service',()=>{
 const s=startCampaign(1851,{ordinaryDurableUse:true}),before=structuredClone(s),catalog=JSON.parse(readFileSync(new URL('./household-tool-catalog.json',import.meta.url),'utf8'));assert.equal(catalog.products.length,3);
 for(const x of catalog.products){assert.equal(validatePossessionDefinition(x),x);assert.equal(durableServiceWeeks(x),x.serviceWeeks);assert.equal(durableUseLimit({item:x.product,serviceWeeks:x.serviceWeeks}),null);}
 assert.deepEqual(s,before);assert.throws(()=>validateWearProfile({work:-1,travel:0,other:1,unitsPerWeek:160}));assert.throws(()=>validatePossessionDefinition({product:'ordinary-tool',label:'Ordinary tool',slot:null,wearProfile:{work:1,travel:0,other:0,unitsPerWeek:0}}));
});
