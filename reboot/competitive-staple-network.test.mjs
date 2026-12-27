import test from 'node:test';
import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {openingEstablishmentSizes,allocateCapacity,stageFacilities} from './establishment-priors.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
test('historical small-employer weights partition rather than replicate capacity',()=>{
 const sizes=new Set();for(let seed=1851;seed<1951;seed++){const a=openingEstablishmentSizes(seed,'grain','source',5);assert.equal(a.reduce((n,v)=>n+v,0),5);assert.ok(a.length>=2);assert.equal(allocateCapacity(240,a).reduce((n,v)=>n+v,0),240);sizes.add(a.join(','));}assert.ok(sizes.size>2);
});
for(const seed of [1851,1853])test('independent paid staple markets: '+seed,()=>{
 const s=startIntegratedExperimental(seed,['competitive-staple-network']),money=census(s).money,control=startIntegratedExperimental(seed);
 assert.equal(money,census(control).money);
 const c=s.industry.chains.filter(c=>c.network);assert.equal(c.length,4);
 for(const n of c){const original=control.industry.chains.find(c=>c.id===n.id);assert.equal(n.opening,original.opening);
  for(const kind of ['source','carrier','processor']){
   const fs=stageFacilities(s,n,kind);assert.ok(fs.length>=2);assert.equal(fs.reduce((n,f)=>n+f.capacityWorkers,0),stageFacilities(control,original,kind).reduce((n,f)=>n+f.capacityWorkers,0));
   assert.equal(new Set(fs.map(f=>f.owner)).size,fs.length);
  }
 }
 const dir=mkdtempSync(join(tmpdir(),'network-'));try{
 const path=join(dir,'start.save');save(s,path);const copy=load(path);assert.deepEqual(copy,s);const trades=[];
 for(let i=0;i<6;i++){
  advanceWorld(s,1);advanceWorld(copy,1);assert.equal(census(s).money,money);
  for(const n of c){assert.equal(n.opening+n.created,n.converted+n.facilities.reduce((a,id)=>a+(s.industry.facilities[id].stock[n.raw]||0),0));}
  trades.push(...s.industry.journal.filter(r=>r.week===s.week&&r.supplier!=null&&['transport departure','delivered'].includes(r.kind)));
 }
 assert.deepEqual(s,copy);assert.ok(trades.length>0);assert.ok(trades.some(r=>r.kind==='delivered'));assert.ok(trades.some(r=>r.kind==='transport departure'));
 for(const n of c)for(const kind of ['carrier','processor']){const ids=n.network[kind];const rows=trades.filter(r=>r.chain===n.id&&ids.includes(r.buyer));assert.ok(rows.length>0);for(const r of rows)assert.ok(n.network[kind==='carrier'?'source':'carrier'].includes(r.supplier));}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
