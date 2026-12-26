import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,actDurableRepair,actPossession,census} from './game.mjs';
import {repairRequests} from './durable-repair.mjs';
import {save,load} from './save.mjs';
for(const seed of [1851,1853])test('competitive workshops repair actual purchased worn item, preserve custody and batch capacity '+seed,()=>{
 const s=startCampaign(seed,{ordinaryDurableRepair:true,competitiveWorkshops:true}),money=census(s).money,player=s.playerId;
 let witness;
 for(let n=0;n<104&&!witness;n++){
  const candidates=s.people.filter(p=>!p.rep&&p.id!==player&&!p.dead&&!p.departed&&p.cash>=20).flatMap(p=>repairRequests(s,p).filter(q=>q.available).map(q=>({p,q}))).slice(0,2);
  for(const {p,q} of candidates){
   const x=p.durables.find(x=>x.id===q.item),cash=p.cash,unit=s.clock.units;
   const r=actDurableRepair(s,p,'requestrepair '+x.id);
   assert.equal(r.item,x.id);assert.equal(p.cash,cash);assert.equal(s.clock.units-unit,q.units);assert.equal(x.type,'repair');assert.equal(x.equipped,false);
  }
  advanceWorld(s,1);assert.equal(census(s).money,money);assert.equal(s.playerId,player);
  for(const {p,q} of candidates){
   const x=p.durables?.find(x=>x.id===q.item);
   if(!x||x.type!=='repair'||p.repairRequest?.item===x.id)continue;
   if(p.locationWard===x.ward)actPossession(s,p,'collectitem '+x.id);
   if(x.repairs?.length){
    const r=x.repairs.at(-1),f=s.industry.facilities[r.facility];
    assert.equal(r.item,x.id);assert.equal(r.owner,p.id);assert.equal(r.paid,6);assert.equal(r.material,'leather');assert.ok(f.workshop);assert.equal(x.owner,p.id);assert.equal(x.type,'person');
    assert.ok(r.conditionAfter>r.conditionBefore);assert.ok(r.workers.length);assert.equal(f.footwear.made+f.durableRepair.performed,f.footwear.converted*2);assert.equal(f.footwear.made,f.workshop.made);
    witness=r;break;
   }
  }
 }
 assert.ok(witness);const dir=mkdtempSync(join(tmpdir(),'competitive-repair-'));try{save(s,join(dir,'save'));assert.deepEqual(load(join(dir,'save')),s);}finally{rmSync(dir,{recursive:true,force:true});}
});
