import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {advanceWorld,census,start} from './game.mjs';
import {load,save} from './save.mjs';
import {employmentConflicts} from './employment.mjs';
import {buildAuthoredWorld} from './author-world.mjs';
import {compileIndustryCatalog} from './industry-definitions.mjs';
const fixture=fileURLToPath(new URL('./industry-pottery-example.json',import.meta.url));
const d=JSON.parse(readFileSync(fixture,'utf8'));
test('definition-only extra industry compiles a full deterministic city with real owners, staff and funded stock',()=>{
 const {s,audit}=buildAuthoredWorld(1851,[d]),copy=buildAuthoredWorld(1851,[d]);
 assert.ok(s.criminalMarkets&&s.premiseWorld?.enabled&&s.associationWorld?.enabled&&s.incidentResponsePolicy,'authored city shares the normal campaign policy');
 assert.deepEqual(s,copy.s);assert.deepEqual(audit,copy.audit);
 assert.equal(audit.facilities.length,3);assert.equal(census(s).money,census(start()).money);
 assert.deepEqual(audit.employmentConflicts,[]);
 for(const f of audit.facilities){assert.ok(f.owner.name);assert.equal(f.staff.length,f.capacity);assert.equal(f.unfilled,0);assert.ok(f.visualId);for(const w of f.staff){assert.ok(w.name);assert.equal(w.employment.length,1);assert.equal(w.employment[0].id,f.id);}}
 const c=s.industry.chains.find(c=>c.id===d.id);const funds=census(s).money;
 const opening=c.durableSales?.earthenware||0;
 advanceWorld(s,5);advanceWorld(copy.s,5);assert.deepEqual(s,copy.s);assert.equal(census(s).money,funds);
 assert.ok(c.created>0&&c.converted>0&&c.wages>0&&c.durableSales.earthenware>opening);
 assert.deepEqual(employmentConflicts(s),[]);
 assert.equal(s.people.flatMap(p=>p.durables||[]).filter(x=>x.item==='earthenware').length,c.durableSales.earthenware);
});
test('authored save is readable by normal runtime and cannot overwrite a campaign',()=>{
 const folder=mkdtempSync(join(tmpdir(),'ledger-authoring-'));try{
 const dest=join(folder,'pottery.json'),args=[fileURLToPath(new URL('./author-world.mjs',import.meta.url)),fixture,dest,'1851'];
 let r=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:5e6});
 assert.equal(r.status,0,r.stderr);const audit=JSON.parse(r.stdout);assert.equal(audit.facilities.length,3);
 let before=readFileSync(dest),s=load(dest);assert.equal(s.industry.catalogRevision,audit.catalogRevision);
 const s2=load(dest);advanceWorld(s,2);advanceWorld(s2,2);assert.deepEqual(s,s2);save(s,dest);assert.deepEqual(load(dest),s);
 const second=readFileSync(dest);r=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:5e6});assert.notEqual(r.status,0);assert.deepEqual(readFileSync(dest),second);assert.notDeepEqual(before,second);
 }finally{rmSync(folder,{recursive:true,force:true});}
});
test('catalog rejects duplicate identifiers and invalid stage definitions before building',()=>{
 assert.throws(()=>compileIndustryCatalog([d,d]),/duplicate/);
 assert.throws(()=>compileIndustryCatalog([{...d,nodes:d.nodes.slice(0,2)}]),/stage/);
 assert.throws(()=>compileIndustryCatalog([{...d,householdDemand:{...d.householdDemand,product:'untracked good'}}]),/demand/);
});

test('adding a carrier node and asset binding through definitions uses real stock and the existing settlement',()=>{
 const paper=JSON.parse(readFileSync(new URL('./industry-paper-example.json',import.meta.url),'utf8'));
 const {s,audit}=buildAuthoredWorld(1851,[paper]);
 const c=s.industry.chains.find(c=>c.id===paper.id);assert.equal(c.facilities.length,4);
 const fs=c.facilities.map(id=>s.industry.facilities[id]),[source,cart,store,works]=fs;
 assert.deepEqual(fs.map(f=>f.stageKind),['source','carrier','carrier','processor']);
 assert.ok(audit.facilities.every(f=>f.staff.length===f.capacity&&f.visualId));
 const binding=s.openingInfrastructure.sites.find(x=>x.sourceKey==='facility:'+store.id);
 assert.equal(binding.template,'warehouse');
 assert.equal(store.stock[c.raw],0,'upstream week one material does not cross both carriers');
 assert.ok(cart.stock[c.raw]>0);
 const money=census(s).money,opening=c.converted,remainingOpening=works.stock[c.raw]||0;
 advanceWorld(s,1);assert.ok(store.stock[c.raw]>0);assert.ok(c.converted-opening<=remainingOpening,'new material has arrived at intermediate warehouse, not yet transformed');
 advanceWorld(s,1);assert.ok(c.converted>opening);assert.ok(c.consumed['writing paper']>0);assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);
 assert.ok(s.industry.journal.some(r=>r.chain===paper.id&&r.from===cart.name&&r.to===store.name&&r.qty>0));
});
