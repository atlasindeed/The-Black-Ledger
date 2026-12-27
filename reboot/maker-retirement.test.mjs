import test from 'node:test';import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {enableOrdinaryMakerProvenance,makerTitleReconciliation} from './maker-provenance.mjs';
import {advanceWorld,census} from './game.mjs';
import {verifyPossessions} from './possessions.mjs';
import {offers,order} from './workshops.mjs';
import {wardrobeDesign} from './wardrobe.mjs';
test('actual maker-traced fitted footwear retains original batch on paid replacement',()=>{
 const s=startIntegratedExperimental(1851);enableOrdinaryMakerProvenance(s);const money=census(s).money;advanceWorld(s,13);
 // Use existing paid stock and the actual owner; only the due date is a
 // controlled fixture. Natural unmodified expiry is covered by the long audit.
 let witness;
 for(let i=0;i<13&&!witness;i++){
  for(const p of s.people){
   const old=p.durables?.find(x=>x.makerOrigin&&x.category==='footwear'&&x.fittedFor===p.id&&x.type==='person'&&x.equipped);
   const q=old&&offers(s,p,true).find(q=>q.stock>0&&p.cash>=q.price&&wardrobeDesign(q.product)?.category==='footwear');
   if(q){witness={p,old,q};break;}
  }
  if(!witness)advanceWorld(s,1);
 }
 assert.ok(witness);const {p,old,q}=witness;old.replaceWeek=s.week;
 const before=p.cash,paid=order(s,p,q,p,true);
 assert.equal(p.cash,before-q.price);
 const r=s.retiredPossessions.maker[old.id];assert.ok(r);assert.equal(r.replacedBy,paid.item);assert.equal(r.history.at(-1).type,'retired');assert.ok(r.makerOrigin);assert.ok(!s.retiredPossessions.household?.[r.id]);assert.ok(!s.people.some(p=>p.durables?.some(x=>x.id===r.id)));assert.ok(Number.isSafeInteger(r.ward));
 assert.equal(census(s).money,money);assert.ok(verifyPossessions(s));assert.ok(makerTitleReconciliation(s).every(r=>r.unidentifiedSold===0));
});
