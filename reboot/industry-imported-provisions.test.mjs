import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync, mkdtempSync,rmSync} from 'node:fs';import {join}from 'node:path';import {tmpdir}from 'node:os';import{startCampaign}from './campaign-start.mjs';import{advanceWorld,census}from './game.mjs';import{employmentConflicts}from './employment.mjs';import{save,load}from './save.mjs';
const d=JSON.parse(readFileSync(new URL('./industry-imported-provisions-example.json',import.meta.url),'utf8'));
test('definition-only external provisions creates funded named import/carriage/local retail and actual household sales',()=>{
 const s=startCampaign(1851,{fullWorld:true,extraIndustries:[d]}),same=startCampaign(1851,{fullWorld:true,extraIndustries:[d]});assert.deepEqual(s,same);const money=census(s).money;
 const c=s.industry.chains.find(x=>x.id===d.id),f=c.facilities.map(id=>s.industry.facilities[id]);assert.equal(f.length,3);assert.ok(f[0].outside);assert.equal(f[1].ward,1);assert.equal(f[2].ward,4);
 for(const x of f){assert.ok(s.people[x.owner]?.name);assert.ok(x.workers.length);assert.ok(x.workers.every(id=>s.people[id]?.name));assert.ok(x.cash>=0);}
 assert.equal(money,census(startCampaign(1851,{fullWorld:true})).money);assert.deepEqual(employmentConflicts(s),[]);
 const initial=c.converted;for(let i=0;i<26;i++){advanceWorld(s,1);advanceWorld(same,1);assert.deepEqual(s,same);assert.equal(census(s).money,money);}
 assert.ok(c.created>0&&c.converted>initial&&c.wages>0);assert.ok(Object.values(c.consumed).reduce((n,v)=>n+v,0)>0);assert.deepEqual(employmentConflicts(s),[]);
 const dir=mkdtempSync(join(tmpdir(),'import-food-'));try{save(s,join(dir,'s'));assert.deepEqual(load(join(dir,'s')),s);}finally{rmSync(dir,{recursive:true,force:true});}
});
