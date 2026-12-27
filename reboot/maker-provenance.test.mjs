import test from 'node:test';
import assert from 'node:assert/strict';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {enableOrdinaryMakerProvenance,verifyMakerProvenance} from './maker-provenance.mjs';
import {verifyPossessions} from './possessions.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
for(const seed of [1851,1853])test('actual paid provenance transfers real workshop stock in two product families '+seed,()=>{
 const s=startPrototype(seed);enableOrdinaryMakerProvenance(s);const money=census(s).money;
 advanceWorld(s,14);assert.equal(census(s).money,money);assert.ok(verifyMakerProvenance(s));assert.ok(verifyPossessions(s));
 const records=s.people.flatMap(p=>p.durables??[]).filter(x=>x.makerOrigin);
 assert.ok(records.some(x=>x.item==='earthenware'));
 assert.ok(records.some(x=>x.item==='footwear'));
 for(const x of records){
  const r=x.makerOrigin;assert.equal(r.product,x.item);assert.equal(r.facility,x.origin.facility);assert.ok(r.material.paidPerLot>0);assert.ok(r.material.week<=r.week);assert.ok(r.work.weeklyWages>0);assert.ok(r.work.workers.length>0);assert.ok(r.work.workers.every(w=>w.paidThisWeek>0));assert.ok(r.work.workers.every(w=>s.people[w.worker].paidWorkshopPractice[w.role].weeks>w.priorPaidWeeks));
 }
 const folder=mkdtempSync(join(tmpdir(),'maker-origin-'));try{const path=join(folder,'save');save(s,path);const mirror=load(path);assert.deepEqual(mirror,s);advanceWorld(s,1);advanceWorld(mirror,1);assert.deepEqual(s,mirror);}finally{rmSync(folder,{recursive:true,force:true});}
});
test('existing stock does not obtain an invented origin on mid-campaign opt-in',()=>{
 const s=startPrototype(1851);advanceWorld(s,14);
 const existing=s.people.flatMap(p=>p.durables??[]).filter(x=>x.item==='earthenware'||x.item==='footwear').map(x=>x.id);
 assert.ok(existing.length);
 enableOrdinaryMakerProvenance(s);
 assert.ok(verifyMakerProvenance(s));advanceWorld(s,13);
 for(const p of s.people)for(const x of p.durables??[])if(existing.includes(x.id))assert.equal(x.makerOrigin,undefined);
 assert.ok(verifyMakerProvenance(s));assert.ok(s.people.flatMap(p=>p.durables??[]).some(x=>x.makerOrigin));
});
