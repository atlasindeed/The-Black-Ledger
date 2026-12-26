import test from 'node:test';
import assert from 'node:assert/strict';
import { start, act, census, advanceWorld } from './game.mjs';
import { detail } from './lives.mjs';
import { productionView } from './ward-production.mjs';
import { save,load } from './save.mjs';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
test('existing ward wages reach named adult workers without inventing jobs or cash',()=>{
  const s=start(),before=census(s),pop=before.population,existing=s.people.filter(p=>p.wardJob).length,actual=new Map(s.people.map(p=>[p.id,p.cash]));
  act(s,'next');const jobs=s.people.filter(p=>p.wardJob);
  const industry=s.people.filter(p=>!p.dead&&!p.departed&&p.industryJob!=null);
  assert.ok(jobs.length>0&&jobs.length+industry.length>=150,'named workers remain represented even when assigned to new industries');
  assert.ok(jobs.every(p=>p.industryJob==null&&!p.civicJob&&p.transitJob==null&&p.job==null));
  assert.equal(census(s).money,before.money);assert.equal(census(s).population,pop);
  assert.equal(census(s).aggregate+jobs.length,before.aggregate+existing);
  for(const p of jobs){assert.ok(!p.rep&&p.age>=18&&p.age<65);assert.equal(p.wardJob.earned,6);assert.ok(p.cash>=0); /* Actual pay and subsequent legitimate purchases are separate ledger entries. */}
  for(const w of s.wards){const f=w.production.last;assert.equal(f.wage,6*f.workers.length);assert.equal(f.raw,f.produced);assert.equal(f.portions,f.namedConsumed+f.aggregateConsumed);assert.equal(f.localStaple,f.customers.filter(c=>c.item!=null&&c.facility!=null).length);assert.equal(f.paidStaple,f.customers.filter(c=>c.item!=null&&c.facility!=null).reduce((n,c)=>n+c.paid,0));assert.equal(f.paidStaple,4*f.localStaple);assert.equal(f.paid,3*(f.localNamed-f.localStaple-(f.localOwnProvision||0))+4*f.localStaple+4*f.regionalNamed);assert.equal(f.demand,f.portions+f.unmetNamed+f.unmetAggregate);assert.equal(f.namedConsumed,f.localNamed+f.regionalNamed);assert.equal(f.aggregateConsumed,f.localAggregate+f.regionalAggregate);assert.equal(f.customers.reduce((n,c)=>n+c.paid,0),f.paid);assert.equal(new Set(f.customers.map(c=>c.person)).size,f.customers.length);for(const c of f.customers)assert.ok(s.people[c.person]&&s.people[c.payer]);}
  assert.match(productionView(s,0),/Named employees:.*\[/);
});
test('promotion preserves the existing appointment; checkpointed weekly wages and physical consumption replay exactly',()=>{
  const s=start();act(s,'next');const p=s.people.find(p=>p.wardJob);const before=structuredClone(p.wardJob);detail(p);assert.deepEqual(p.wardJob,before);
  const dir=mkdtempSync(tmpdir()+'/ward-');try{const file=dir+'/save';save(s,file);const t=load(file);assert.deepEqual(t,s);advanceWorld(s,8);advanceWorld(t,8);assert.deepEqual(s,t);assert.ok(p.lastWardPay||!p.wardJob);}finally{rmSync(dir,{recursive:true,force:true});}
});

test('autonomous businesses are no longer subject to a five-branch lifetime cap',()=>{
  const s=start(),money=census(s).money;advanceWorld(s,52*2);
  const newFirms=s.events.filter(e=>e[2].kind==='founding');
  assert.ok(newFirms.length>5,'more than five independently financed new firms are possible');
  assert.equal(census(s).money,money);assert.ok(s.firms.length>19);
});
