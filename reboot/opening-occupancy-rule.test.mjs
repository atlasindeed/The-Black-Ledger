import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync}from 'node:fs';import {tmpdir}from 'node:os';import {spawnSync}from 'node:child_process';import {fileURLToPath}from 'node:url';
import {buildAuthoredWorld}from './author-world.mjs';import {enableOpeningOccupancy,verifyOpeningOccupancy}from './opening-occupancy.mjs';import {startCampaign}from './campaign-start.mjs';import {census,advanceWorld}from './game.mjs';import {load}from './save.mjs';
const file=fileURLToPath(new URL('./authored-world-housing-example.json',import.meta.url)),author=fileURLToPath(new URL('./author-world.mjs',import.meta.url)),d=JSON.parse(readFileSync(file));
for(const seed of [1851,1853])test('same rule-only authored template derives distinct real households '+seed,()=>{
 const {s,audit}=buildAuthoredWorld(seed,d.industries,{openingOccupancy:d.openingOccupancy}),money=census(s).money;
 assert.equal(audit.openingOccupancy.length,3);assert.equal(new Set(audit.openingOccupancy.flatMap(u=>u.members.map(r=>r.id))).size,audit.openingOccupancy.flatMap(u=>u.members).length);
 for(const u of s.openingOccupancy.units){
  assert.ok(u.selection&&u.openingMembers.length>=u.selection.minimumMembers&&u.openingMembers.length<=u.capacity);
  const anchor=s.people[u.anchor],partner=s.people[anchor.partner];
  assert.equal(partner.partner,anchor.id);assert.ok(u.openingMembers.some(r=>r.person===partner.id));
  for(const r of u.openingMembers){const p=s.people[r.person];assert.equal(p.homeWard,u.ward);if(r.relation==='legal minor child'){assert.ok(p.age<18&&p.parents.includes(anchor.id)&&anchor.children.includes(p.id));}}
 }
 const dir=mkdtempSync(tmpdir()+'/authored-world-housing-');
 try{const out=dir+'/world',run=spawnSync(process.execPath,[author,file,out,String(seed)],{encoding:'utf8',maxBuffer:5e6});assert.equal(run.status,0,run.stderr);assert.deepEqual(JSON.parse(run.stdout),audit);
 const r=load(out);assert.deepEqual(r,s);advanceWorld(s,2);advanceWorld(r,2);assert.deepEqual(r,s);assert.equal(census(s).money,money);assert.ok(verifyOpeningOccupancy(s));
 console.log('RULE_HOUSEHOLDS',JSON.stringify({seed,units:audit.openingOccupancy,money}));
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('rule conflicts and impossible capacity reject atomically, ordinary authoring unchanged',()=>{
 const s=startCampaign(1851),before=JSON.stringify(s);const rule=d.openingOccupancy[0];
 assert.throws(()=>enableOpeningOccupancy(s,[{...rule,capacity:2}]),/Invalid authored/);assert.equal(JSON.stringify(s),before);
 assert.throws(()=>enableOpeningOccupancy(s,[{...rule,anchor:68}]),/Invalid authored/);assert.equal(JSON.stringify(s),before);
 assert.throws(()=>enableOpeningOccupancy(s,Array.from({length:40},(_,i)=>({...rule,id:'opening-unit:overflow-'+i}))),/No eligible distinct household/);assert.equal(JSON.stringify(s),before);
 const plain=buildAuthoredWorld(1851,[]);assert.deepEqual(plain.s,s);assert.equal(plain.audit.openingOccupancy,undefined);
});
