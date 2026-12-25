import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census,advanceWorld} from './game.mjs';
import {livelihoodAudit,livelihoodView} from './livelihoods.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
test('every opening resident has a grounded livelihood record; pre-existing jobs do not grant cash',()=>{
 const s=start(),a=livelihoodAudit(s);assert.equal(a.people.length,340);assert.equal(a.people.length,new Set(a.people.map(p=>p.id)).size);assert.equal(Object.values(a.counts).reduce((n,x)=>n+x,0),340);
 assert.ok(a.counts.employment>200&&a.counts.ownership&&a.counts['retired savings']&&a.counts.dependent&&a.counts['ward savings']);
 assert.ok(a.people.every(p=>p.name&&p.type));for(const p of a.people.filter(p=>p.supporter!=null))assert.ok(s.people[p.supporter]&&!s.people[p.supporter].dead);
 const ward=s.people.filter(p=>p.wardJob);assert.ok(ward.every(p=>p.wardJob.earned===0));assert.ok(ward.every(p=>p.industryJob==null&&p.transitJob==null&&!p.civicJob&&p.job==null));
 assert.equal(a.people[0].type,'hardship');assert.equal(s.people[0].cash,6);assert.match(livelihoodView(s,s.people[0]),/hardship/);assert.equal(census(s).money,6033006);
 const children=a.people.filter(p=>p.age<18);assert.equal(children.length,10);assert.equal(children.filter(p=>p.type==='dependent').length,7);assert.equal(children.filter(p=>p.type==='ward savings').length,3);
});
test('opening livelihood, guardians and job assignments remain deterministic on save/reload',()=>{
 const s=start(),q=start();assert.deepEqual(livelihoodAudit(s),livelihoodAudit(q));const dir=mkdtempSync(tmpdir()+'/livelihoods-');try{save(s,dir+'/s');const t=load(dir+'/s');assert.deepEqual(t,s);advanceWorld(s,8);advanceWorld(t,8);assert.deepEqual(s,t);assert.equal(census(s).money,census(q).money);}finally{rmSync(dir,{recursive:true,force:true});}
});
