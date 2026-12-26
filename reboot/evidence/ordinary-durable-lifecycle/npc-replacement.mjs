import assert from 'node:assert/strict';import{startCampaign}from'../../campaign-start.mjs';import{advanceWorld,census}from'../../game.mjs';import{durableReplacementDue}from'../../durable-lifecycle.mjs';import{wardrobeDesign,wardrobeStock}from'../../wardrobe.mjs';import{verifyPossessions}from'../../possessions.mjs';import{save,load}from'../../save.mjs';
const seed=1851,s=startCampaign(seed,{ordinaryDurableLifecycle:true}),money=census(s).money;let prior=new Map(),witness=null,blocked=0;
for(let i=0;i<104&&!witness;i++){
 for(const p of s.people.filter(p=>!p.rep&&!p.dead&&!p.departed))for(const x of p.durables||[]){const d=wardrobeDesign(x.item);if(d&&d.category!=='footwear'&&x.replaceWeek>s.week){assert.equal(durableReplacementDue(s,p,d),false);blocked++;}}
 advanceWorld(s,1);assert.equal(census(s).money,money);assert.equal(verifyPossessions(s),true);
 for(const p of s.people.filter(p=>!p.rep&&!p.dead&&!p.departed)){
  for(const x of p.durables||[]){const d=wardrobeDesign(x.item);if(!d||d.category==='footwear'||x.boughtWeek!==s.week||x.origin.type!=='facility'||prior.has(x.id))continue;
   const old=(p.durables||[]).find(y=>y.id!==x.id&&y.item===x.item&&y.owner===p.id&&y.replaceWeek<=x.boughtWeek&&prior.get(y.id)?.owner===p.id);
   if(!old)continue;
   assert.ok(x.paid===d.price&&x.history[0].price===d.price);assert.equal(x.equipped,true);assert.equal(old.equipped,false);assert.equal(durableReplacementDue(s,p,d),false);
   const f=s.industry.facilities[x.origin.facility];assert.equal(f.footwear.made,f.footwear.sold+wardrobeStock(f));
   witness={seed,week:s.week,person:p.id,name:p.name,old:{id:old.id,bought:old.boughtWeek,due:old.replaceWeek,paid:old.paid},new:{id:x.id,bought:x.boughtWeek,due:x.replaceWeek,paid:x.paid},source:f.name,serviceableChecks:blocked,total:money};break;
  }
 }
 prior=new Map(s.people.flatMap(p=>(p.durables||[]).map(x=>[x.id,{owner:p.id,bought:x.boughtWeek}])));
}
assert.ok(witness);save(s,'npc-worn-replacement.save');assert.deepEqual(load('npc-worn-replacement.save'),s);console.log(JSON.stringify(witness));
