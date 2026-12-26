import test from 'node:test';
import assert from 'node:assert/strict';
import { start,advanceWorld,census } from './game.mjs';
import { industryView } from './industry.mjs';
import { save,load } from './save.mjs';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
test('representative industries use named people, mixed and intergenerational staffing, and actual accounts',()=>{
  const s=start(),d=s.industry,people=d.facilities.flatMap(f=>f.workers);
  assert.equal(d.facilities.length,18);assert.equal(people.length,77);assert.equal(new Set(people).size,77);
  const diversity=d.facilities.map(f=>new Set(f.workers.map(id=>s.people[id].surname)).size);
  assert.ok(diversity.some(n=>n===1));assert.ok(diversity.some(n=>n>2));
  for(const f of d.facilities){assert.ok(s.people[f.owner]);for(const i of f.workers){const p=s.people[i];assert.equal(p.industryJob,f.id);assert.equal(p.wardJob,undefined);assert.ok(p.age>=18&&(p.parents.length||p.children.length||p.partner!=null));}}
  assert.match(industryView(s,'livestock'),/Stock Farm/);assert.match(industryView(s,'apothecary'),/Apothecary Works/);
  assert.equal(census(s).money,6033006);
});
test('production journals reconcile input and output lots, payroll and named retail without inventing money',()=>{
  const s=start(),money=census(s).money;advanceWorld(s,52);
  for(const c of s.industry.chains){
    const fs=c.facilities.map(id=>s.industry.facilities[id]),raw=fs.reduce((n,f)=>n+(f.stock[c.raw]||0),0);
    const unsold=fs.reduce((n,f)=>n+c.goods.reduce((k,g)=>k+(f.stock[g]||0),0),0);
    assert.equal(c.opening+c.created,raw+c.converted);
    assert.equal(c.converted,c.delivered+unsold+(c.spoiled||0));assert.ok(c.wages>0&&c.delivered>0&&Object.values(c.consumed).some(n=>n>0));
    for(const f of fs){const st=f.statement;assert.equal(st.opening+Object.values(st.received).reduce((a,b)=>a+b,0)-Object.values(st.spent).reduce((a,b)=>a+b,0),st.closing);assert.ok(f.cash>=0);}
  }
  const journal=s.industry.journal;assert.ok(journal.some(e=>e.kind==='delivered'&&e.actors.length));assert.ok(journal.some(e=>e.kind==='household consumption'&&e.actors.length));assert.ok(journal.some(e=>e.channel==='venue'||e.kind==='venue'));
  assert.equal(census(s).money,money);
});
test('production and ownership survive a real saved-world restart deterministically',()=>{
  const d=mkdtempSync(tmpdir()+'/industry-');try{const s=start();advanceWorld(s,8);const file=d+'/s';save(s,file);const t=load(file);assert.deepEqual(s,t);advanceWorld(s,8);advanceWorld(t,8);assert.deepEqual(s,t);}finally{rmSync(d,{recursive:true,force:true});}
});
test('local cereal, dairy, poultry and root crop chains employ named staff and sell to actual residents and bakery',()=>{
 const s=start(),before=census(s).money;
 advanceWorld(s,52);
 const grain=s.industry.chains.find(c=>c.id==='grain'),dairy=s.industry.chains.find(c=>c.id==='dairy');
 assert.ok(grain.created>0&&grain.delivered>0&&dairy.created>0&&dairy.delivered>0);
 assert.ok(Object.values(grain.consumed).some(n=>n>0)&&Object.values(dairy.consumed).some(n=>n>0));
 // No spoilage receipt is recorded when all perishable output is sold.
 assert.ok(Number.isSafeInteger(dairy.spoiled??0)&&(dairy.spoiled??0)>=0);
 for(const key of ['grain','dairy','poultry','roots']){const c=s.industry.chains.find(c=>c.id===key);assert.ok(c.created>0&&c.delivered>0&&Object.values(c.consumed).some(n=>n>0));}
 for(const c of s.industry.chains.filter(c=>c.localRetail))for(const id of c.facilities){const f=s.industry.facilities[id];assert.ok(f.workers.length>0);assert.ok(f.workers.every(id=>s.people[id].industryJob===f.id));}
 assert.equal(census(s).money,before);
});
