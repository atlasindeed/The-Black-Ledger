import assert from 'node:assert/strict';import{startCampaign}from'./campaign-start.mjs';import{advanceWorld,actDurableRepair,actPossession,census}from'./game.mjs';import{repairRequests}from'./durable-repair.mjs';import{save,load}from'./save.mjs';
for(const seed of [1851,1853]){const s=startCampaign(seed,{ordinaryDurableRepair:true}),money=census(s).money,player=s.playerId;let witness=null;
 for(let n=0;n<104&&!witness;n++){
  const candidates=s.people.filter(p=>!p.rep&&p.id!==player&&!p.dead&&!p.departed&&p.cash>=20).flatMap(p=>repairRequests(s,p).filter(q=>q.available).map(q=>({p,q})));for(const {p,q} of candidates.slice(0,2)){const x=p.durables.find(x=>x.id===q.item);const cash=p.cash,unit=s.clock.units;try{actDurableRepair(s,p,'requestrepair '+x.id);assert.equal(p.cash,cash);assert.equal(s.clock.units-unit,q.units);assert.equal(x.type,'repair');assert.equal(x.equipped,false);}catch(e){console.log('rejected',seed,p.id,e.message);continue;} }
  advanceWorld(s,1);assert.equal(census(s).money,money);assert.equal(s.playerId,player);
  for(const {p,q} of candidates.slice(0,2)){const x=p.durables?.find(x=>x.id===q.item);if(!x||x.type!=='repair'||p.repairRequest?.item===x.id)continue;if(p.locationWard===x.ward)actPossession(s,p,'collectitem '+x.id);if(x.repairs?.length){const r=x.repairs.at(-1);assert.equal(r.item,x.id);assert.equal(r.owner,p.id);assert.equal(r.paid,6);witness={seed,person:p.id,name:p.name,week:s.week,record:r,actualPriorPrice:x.paid,actualBought:x.boughtWeek,owner:x.owner,custody:x.type,money};console.log(JSON.stringify(witness));save(s,'actual-repair-npc-'+seed+'.save');assert.deepEqual(load('actual-repair-npc-'+seed+'.save'),s);break;}}
 }
 console.log(JSON.stringify({seed,witness:!!witness,money}));assert.ok(witness);
}
