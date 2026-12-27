import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';
import {death,detail,heirs,cleanPersonalEstate} from './lives.mjs';
import {save,load} from './save.mjs';import {verifyPossessions} from './possessions.mjs';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';
const alive=p=>p&&!p.dead&&!p.departed;
for(const seed of [1851,1853])test('real inherited durable remains unclaimed at the next death, '+seed,()=>{
 const s=startCampaign(seed);advanceWorld(s,50);
 const first=s.people.find(p=>{
  if(!alive(p)||!p.durables?.some(x=>x.paid>0&&x.type==='person')||!cleanPersonalEstate(s,p))return false;
  const h=heirs(s,p).filter(q=>!p.excludedChildren?.includes(q.id)),q=h.find(q=>q.age>=18)||h[0];
  return q&&cleanPersonalEstate(s,q)&&heirs(s,q).every(h=>h.id===p.id);
 });
 assert.ok(first,'actual resident with real paid property and reciprocal sole heir');const candidates=heirs(s,first).filter(q=>!first.excludedChildren?.includes(q.id)),second=candidates.find(q=>q.age>=18)||candidates[0];
 const item=first.durables.find(x=>x.paid>0&&x.type==='person'),id=item.id,ward=first.locationWard??first.homeWard,money=census(s).money;
 const dir=mkdtempSync(tmpdir()+'/double-estate-');
 try{
  // Control only mortality; no item, parentage, cash, or title created by fixture.
  if(!first.rep)detail(first);death(s,first,'controlled mortality boundary');
  assert.equal(second.durables.find(x=>x.id===id).holder,first.id);
  assert.equal(second.durables.find(x=>x.id===id).owner,second.id);
  assert.deepEqual(heirs(s,second),[]);assert.ok(cleanPersonalEstate(s,second));
  save(s,dir+'/first');const copy=load(dir+'/first');assert.deepEqual(copy,s);
  death(s,second,'controlled mortality boundary');death(copy,copy.people[second.id],'controlled mortality boundary');assert.deepEqual(s,copy);
  const e=s.estateRegistry.at(-1),x=e.settlement.unclaimedPossessions.find(x=>x.id===id);
  assert.ok(x);assert.equal(e.subject.id,second.id);assert.equal(e.settlement.recipient,null);
  assert.equal(x.owner,second.id);assert.equal(x.type,'estate');assert.equal(x.holder,second.id);assert.equal(x.ward,ward);assert.equal(x.equipped,false);
  assert.equal(s.people.flatMap(p=>p.durables??[]).filter(y=>y.id===id).length,0);
  assert.equal(census(s).money,money);assert.equal(verifyPossessions(s),true);
  save(s,dir+'/second');assert.deepEqual(load(dir+'/second'),s);
  // Recreate the exact old-source serialized omission only, retaining the
  // genuine records above. No new owner, money, stock or fabricated history.
  const legacy=structuredClone(s),lx=legacy.estateRegistry.at(-1).settlement.unclaimedPossessions.find(x=>x.id===id);
  lx.holder=first.id;assert.deepEqual(lx.history.at(-2),{unit:lx.history.at(-1).unit,type:'estate',id:second.id,price:0});
  lx.history.splice(-2,1);
  assert.throws(()=>verifyPossessions(legacy),/Invalid or duplicate unclaimed/);
  const malformed=structuredClone(legacy);malformed.estateRegistry.at(-1).settlement.unclaimedPossessions.find(x=>x.id===id).history.at(-1).owner=first.id;
  writeFileSync(dir+'/conflict',JSON.stringify(malformed));assert.throws(()=>load(dir+'/conflict'),/Invalid or duplicate unclaimed/);
  // Multiple first-owner items can have the same bug. Restrict the synthetic
  // legacy omission to one actual item; preserve any others exactly.
  writeFileSync(dir+'/legacy',JSON.stringify(legacy));const restored=load(dir+'/legacy');
  assert.equal(restored.estateRegistry.at(-1).settlement.unclaimedPossessions.find(x=>x.id===id).holder,second.id);
  assert.deepEqual(restored.estateRegistry.at(-1).settlement.unclaimedPossessions.find(x=>x.id===id).history,lx.history);
  assert.equal(census(restored).money,money);assert.equal(verifyPossessions(restored),true);
  console.log('DOUBLE_ESTATE',JSON.stringify({seed,first:{id:first.id,name:first.name},second:{id:second.id,name:second.name},item:id,paid:item.paid,ward,oldHolder:first.id,newHolder:second.id,money}));
 }finally{rmSync(dir,{recursive:true,force:true})}
});
