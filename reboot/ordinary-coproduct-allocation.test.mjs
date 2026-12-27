import test from 'node:test';
import assert from 'node:assert/strict';
import {load,save} from './save.mjs';
import {advanceWorld,census} from './game.mjs';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {workshopInputDemand} from './workshops.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const chain=s=>s.industry.chains.find(c=>c.id==='livestock');
const supplier=s=>s.industry.facilities[chain(s).facilities.at(-1)];
const workshop=s=>s.industry.facilities.find(f=>f.workshop?.item==='footwear'&&!f.closed);
test('actual operating workshop allocation and refusal after a deterministic W64 campaign',{timeout:240000},()=>{
 const s=startIntegratedExperimental(1851),money=census(s).money;advanceWorld(s,63);assert.equal(s.week,64);
 const q=structuredClone(s);q.ordinaryCoproductAllocation=true;
 advanceWorld(s,1);advanceWorld(q,1);
 const a=chain(q).lastCoproductAllocation,b=workshop(q),f=supplier(q);
 assert.equal(a.week,65);assert.equal(a.item,'leather');assert.equal(a.quantity,1);
 assert.deepEqual(a.paidWorkers,f.weekly);assert.ok(a.primary+a.secondary<=a.paidCapacity);
 assert.equal(chain(q).byGood.leather,chain(s).byGood.leather+1);
 assert.equal(chain(q).byGood.meat,chain(s).byGood.meat-1);
 assert.equal(b.footwear.namedLeather,workshop(s).footwear.namedLeather+1);
 assert.equal(b.workshop.materialCost,workshop(s).workshop.materialCost+4);
 assert.equal(b.workshop.wages,workshop(s).workshop.wages+6);
 assert.equal(b.workshop.sold,workshop(s).workshop.sold+1);
 const sale=q.industry.journal.find(r=>r.week===65&&r.kind==='workshop materials'&&r.item==='leather'&&r.from===f.name&&r.to===b.name);
 assert.equal(sale.qty,1);assert.equal(sale.amount,4);
 // Existing observed and funded demand quote: test refusal of stale notice,
 // insufficient private business funds, absent or player-controlled buyer/seller.
 const quoteState=structuredClone(q);quoteState.workshops.board.footwear.week=64;
 const buyer=workshop(quoteState),seller=supplier(quoteState);assert.ok(workshopInputDemand(quoteState,seller,'leather').length);
 for(const invalid of ['stale','cash','attendance','buyer player','seller player','closed','no prior sales','unprofitable']){
  const x=structuredClone(quoteState),f=supplier(x),b=workshop(x);
  if(invalid==='stale')x.workshops.board.footwear.week--;
  if(invalid==='cash')b.cash=0;
  if(invalid==='attendance')x.people[b.workers[0]].lastCommute.week--;
  if(invalid==='buyer player')x.playerId=b.owner;
  if(invalid==='seller player')x.playerId=f.owner;
  if(invalid==='closed')b.closed=true;
  if(invalid==='no prior sales')b.workshop.sold=0;
  if(invalid==='unprofitable')b.workshop.ask=1;
  assert.deepEqual(workshopInputDemand(x,f,'leather'),[],invalid);
 }
 const dir=mkdtempSync(join(tmpdir(),'coproduct-'));try{
  save(q,dir+'/campaign');const copy=load(dir+'/campaign');assert.equal(JSON.stringify(q),JSON.stringify(copy));
  for (const r of [s,q,copy])advanceWorld(r,2);
  assert.equal(JSON.stringify(q),JSON.stringify(copy));
  for(const r of [s,q,copy])assert.equal(census(r).money,money);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
