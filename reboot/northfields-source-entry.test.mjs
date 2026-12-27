import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';
import {startPrototype} from './prototype-profile.mjs';
import {enableOrdinarySources,validSourceLand,sourceLandCapacity,sourceDefinition} from './source-land.mjs';
import {advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';

const catalog=JSON.parse(readFileSync(new URL('./industry-source-catalog.json',import.meta.url),'utf8'));
const north='agriculture:6:01',all=()=>structuredClone(catalog);
const trace=s=>s.events.map(e=>e[2]).filter(e=>e.kind==='ordinary source decision'&&e.status==='founded');

test('actual Northfields funded demand discovers an approved paid field, independent eligible residents invest and the actual mill buys local flax', {timeout:180000},()=>{
 const founders=new Set(),dir=mkdtempSync(join(tmpdir(),'northfields-entry-'));
 try{for(const seed of [1851,1853]){
  const a=startCampaign(seed),b=startCampaign(seed),old=all();old.land=old.land.filter(p=>p.id!==north);enableOrdinarySources(a,old);enableOrdinarySources(b);
  const parcel=b.ordinarySources.land.find(p=>p.id===north);assert.ok(validSourceLand(b,parcel));assert.equal(sourceLandCapacity(sourceDefinition(b,parcel.definition),parcel),16);
  const money=census(b).money;
  for(let i=0;i<13;i++){advanceWorld(a,1);advanceWorld(b,1);assert.equal(census(a).money,money);assert.equal(census(b).money,money);}
  assert.equal(trace(a).length,0);const found=trace(b).find(e=>e.parcel===north);assert.ok(found?.judgment?.invest);assert.equal(found.paidLand,40);assert.equal(found.workingCapital,60);assert.ok(found.judgment.cash-found.paidLand-found.workingCapital>=found.judgment.reserve);assert.ok(found.judgment.forecast>0);
  const f=b.industry.facilities[found.facility],c=b.industry.chains.find(c=>c.directSource?.land===north);assert.equal(f.owner,parcel.right.holderAtPurchase);assert.equal(f.ward,6);assert.notEqual(f.owner,b.playerId);founders.add(f.owner);
  assert.equal(c.created,c.delivered+(f.stock.flax||0));assert.ok(c.wages>0&&c.businessInputFlow?.quantity>0&&c.businessInputFlow.paid>0);assert.equal(b.firms[c.businessInputFlow.last.buyer].ward,'Northfields');assert.ok(c.businessInputFlow.last.supplierWorkers.length);
  const file=join(dir,seed+'.save');save(b,file);const q=load(file);assert.deepEqual(q,b);advanceWorld(q,1);advanceWorld(b,1);assert.deepEqual(q,b);
 }assert.equal(founders.size,2);}finally{rmSync(dir,{recursive:true,force:true});}
});

test('historical prototype keeps its opening paid source and additional approved field is not a guaranteed farm',()=>{
 const s=startPrototype(1851),parcel=s.ordinarySources.land.find(p=>p.id===north);assert.ok(validSourceLand(s,parcel));assert.equal(parcel.status,'offered');const money=census(s).money;
 advanceWorld(s,13);assert.equal(census(s).money,money);assert.equal(parcel.status,'offered');assert.equal(trace(s).filter(e=>e.parcel===north).length,0);
});
