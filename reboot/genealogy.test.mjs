import test from 'node:test';
import assert from 'node:assert/strict';
import { start, census, act, advanceWorld } from './game.mjs';
import { givenNames, surnames, kinship, treeView, immigration, marriageNames } from './genealogy.mjs';
import { child } from './lives.mjs';
import { save, load } from './save.mjs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
test('canonical cast has large seeded pools, reciprocal genuine family links and known starting positions',()=>{
  assert.ok(givenNames.man.length+givenNames.woman.length>5900&&surnames.length===8000);
  const s=start(),t=start();assert.deepEqual(s,t);
  assert.equal(s.people.filter(p=>!p.dead&&!p.departed).length,340);
  for(const p of s.people.slice(0,340)){
    assert.ok(p.parents.length||p.children.length||p.partner!=null);
    assert.ok(p.birthSurname);
    for(const i of p.parents){assert.ok(s.people[i].children.includes(p.id));assert.ok(s.people[i].age>=p.age+16);}
    for(const i of p.children)assert.ok(s.people[i].parents.includes(p.id));
    if(p.partner!=null)assert.equal(s.people[p.partner].partner,p.id);
  }
  assert.equal(kinship(s,s.people[72],s.people[73]),'cousin');
  assert.equal(kinship(s,s.people[72],s.people[66]),'grandparent');
  assert.equal(kinship(s,s.people[72],s.people[70]),'uncle');
  assert.equal(kinship(s,s.people[70],s.people[72]),s.people[72].gender==='woman'?'niece':'nephew');
  assert.equal(kinship(s,s.people[68],s.people[70]),'sibling');
  assert.equal(s.people[0].cash,6);
});
test('family tree private until acquaintance threshold or researched record',()=>{
  const s=start(),p=s.people[0],q=s.people[18];
  assert.match(treeView(s,p),/FAMILY TREE/);
  assert.throws(()=>treeView(s,p,q),/Learn more/);
  act(s,'go market'); // visibility doesn't itself reveal genealogy
  assert.throws(()=>treeView(s,p,q),/Learn more/);
  p.trust[q.id]=3;assert.match(treeView(s,p,q),/Mary Lane/);
  p.trust[q.id]=1;act(s,'go reading-room');act(s,'sleep 2');act(s,'researchfamily 18');
  assert.match(treeView(s,p,q),/Edwin Lake/);
  const owner=s.people[11];assert.throws(()=>treeView(s,p,owner),/Learn more/);act(s,'sleep 2');act(s,'researchfamily 11');assert.match(treeView(s,p,owner),/Mary Lane/);
});
test('surname choices preserve original name and family IDs; children inherit household surname',()=>{
  const s=start(),p=s.people[0],q=s.people[18],before=q.birthSurname;
  marriageNames(s,p,q,'take');assert.equal(p.surname,q.surname);assert.equal(q.birthSurname,before);assert.equal(p.birthSurname,'Finch');
  child(s,p,q);const k=s.people[p.children.at(-1)];
  assert.equal(k.surname,p.surname);assert.deepEqual(k.parents,[p.id,q.id]);assert.equal(kinship(s,k,q),'parent');
  const a=start(),b=a.people[0],c=a.people[18];marriageNames(a,c,b,'keep');assert.equal(c.surname,before);
});
test('finite pre-named reserve enters existing population without money duplication',()=>{
  const s=start(),money=census(s).money,pop=census(s).population,before=s.migrationPool.length;
  const a=immigration(s),b=immigration(s);assert.equal(s.migrationPool.length,before-2);
  assert.equal(kinship(s,a,b),'sibling');assert.equal(a.surname,b.surname);
  assert.equal(census(s).money,money);assert.equal(census(s).population,pop);
  while(s.migrationPool.length)assert.ok(immigration(s));
  assert.equal(immigration(s),null);assert.equal(census(s).money,money);
});
test('ordinary default boot is deterministic and familytree survives save and reload',()=>{
  const dir=mkdtempSync(tmpdir()+'/genealogy-');try{
    const cli=fileURLToPath(new URL('play.mjs',import.meta.url)),a=dir+'/a',b=dir+'/b';
    for(const file of [a,b])assert.match(execFileSync(process.execPath,[cli,file],{input:'familytree\nquit\n',encoding:'utf8'}),/FAMILY TREE/);
    const x=load(a),y=load(b);assert.deepEqual(x,y);
    advanceWorld(x,8);advanceWorld(y,8);assert.deepEqual(x,y);save(x,a);assert.deepEqual(load(a),x);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
