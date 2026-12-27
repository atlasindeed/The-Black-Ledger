import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census} from './game.mjs';
import {kinship,related,canViewTree,legalLineage,treeView} from './genealogy.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

for(const seed of [1851,1853])test('seed '+seed+' actual fourth-generation record appears without widening social eligibility',()=>{
  const s=start(seed),p=s.people[72],parent=s.people[p.parents[0]],grandparent=s.people[parent.parents[0]],great=s.people[grandparent.parents[0]];
  assert.ok(great.dead<0);
  const before=JSON.stringify(s),money=census(s).money;
  assert.equal(kinship(s,p,great),null);
  assert.equal(related(s,p,great),false);
  assert.equal(!!canViewTree(s,p,great),false);
  assert.equal(legalLineage(s,p).ancestors.get(great.id),3);
  assert.equal(legalLineage(s,great).descendants.get(p.id),3);
  assert.ok(treeView(s,p).includes('['+great.id+'] great-grandparent · '+great.name+' · deceased'));
  assert.ok(treeView(s,great).includes('['+p.id+'] great-grandchild · '+p.name));
  assert.throws(()=>treeView(s,p,great),/Learn more/);
  assert.equal(JSON.stringify(s),before);
  const dir=mkdtempSync(tmpdir()+'/deep-lineage-');
  try{save(s,dir+'/world');let restored=load(dir+'/world');
    assert.equal(JSON.stringify(restored),before);
    assert.equal(treeView(restored,restored.people[72]),treeView(s,p));assert.equal(census(restored).money,money);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
test('traversal deduplicates repeated ancestors, terminates malformed cycles, ignores nonreciprocal descendant records',()=>{
  const s={people:[{id:0,parents:[1,2],children:[]},{id:1,parents:[3,0],children:[0]},{id:2,parents:[3],children:[0]},{id:3,parents:[],children:[1,2,4]},{id:4,parents:[],children:[]}]};
  assert.deepEqual([...legalLineage(s,s.people[0]).ancestors],[[1,1],[2,1],[3,2]]);
  assert.deepEqual([...legalLineage(s,s.people[3]).descendants],[[1,1],[2,1],[0,2]]);
});
