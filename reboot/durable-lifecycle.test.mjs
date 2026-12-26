import test from 'node:test';import assert from 'node:assert/strict';
import{startCampaign}from'./campaign-start.mjs';import{durableServiceWeeks,durableReplacementDue,durableExpiry}from'./durable-lifecycle.mjs';import{wardrobeProducts}from'./wardrobe.mjs';import{validatePossessionDefinition}from'./possessions.mjs';
test('all existing ordinary wardrobe designs use catalog life, household vessel life is explicitly scoped, old policy absent',()=>{
 assert.equal(wardrobeProducts().length,6);for(const d of wardrobeProducts())assert.equal(durableServiceWeeks(d),d.serviceWeeks);
 const old=startCampaign(1851),s=startCampaign(1851,{ordinaryDurableLifecycle:true});assert.equal(old.ordinaryDurableLifecycle,undefined);assert.equal(durableExpiry(old,{product:'earthenware'},null),null);assert.equal(durableExpiry(s,{product:'earthenware'},null),s.week+156);
 assert.throws(()=>validatePossessionDefinition({product:'test',label:'Test',slot:null,serviceWeeks:0}));
});
test('worn item remains owned and due without fictional purchase; any serviceable matching object prevents automatic replacement',()=>{
 const d={product:'leather-belt',serviceWeeks:78},p={id:1,durables:[{id:'old',owner:1,item:d.product,boughtWeek:1,replaceWeek:79}]},before=structuredClone(p);assert.equal(durableReplacementDue({week:78},p,d),false);assert.equal(durableReplacementDue({week:79},p,d),true);assert.deepEqual(p,before);
 p.durables.push({id:'new',owner:1,item:d.product,boughtWeek:79,replaceWeek:157});assert.equal(durableReplacementDue({week:79},p,d),false);assert.equal(p.durables.length,2);
});
