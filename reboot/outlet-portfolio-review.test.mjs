import test from 'node:test';
import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {localOutletExpansionReview} from './industry.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('optional portfolio review uses completed existing branch sales, no arbitrary limit, retains exact save continuation',()=>{
 const s=startIntegratedExperimental(1851,['outlet-portfolio-review']);
 const money=census(s).money,d=mkdtempSync(join(tmpdir(),'ledger-outlet-review-'));
 try{
  advanceWorld(s,8);
  const outlets=s.industry.facilities.filter(f=>f.outlet);
  assert.ok(outlets.length>0);
  const existing=outlets.find(f=>!f.closed&&f.outlet.previousExpansionPeriod&&!localOutletExpansionReview(s,s.people[f.owner],f.ward).expand);
  assert.ok(existing);
  const review=localOutletExpansionReview(s,s.people[existing.owner],existing.ward);
  assert.ok(review.branches.some(b=>!b.full));
  assert.equal(localOutletExpansionReview(s,s.people[s.playerId],existing.ward).expand,true);
  assert.equal(census(s).money,money);
  const p=join(d,'round.save');save(s,p);const q=load(p);assert.deepEqual(q,s);
  advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);assert.equal(census(q).money,money);
 }finally{rmSync(d,{recursive:true,force:true});}
});
