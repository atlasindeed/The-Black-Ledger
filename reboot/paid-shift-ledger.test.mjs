import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
test('ordinary same-week paid bakery shifts sum actual wages for profit and dividend settlement; exact replay',()=>{
 const s=start(),p=s.people[0],b=s.firms[12],total=census(s).money,d=mkdtempSync(tmpdir()+'/shift-ledger-');
 try{
  assert.equal(b.market,'bread');assert.equal(p.cash,6);
  act(s,'work 12');const first=b.lastShift.wage;assert.equal(b.shiftCost,first);
  act(s,'work 12');const second=b.lastShift.wage;assert.equal(p.cash,6+first+second);assert.equal(b.shiftCost,first+second);assert.equal(b.pending.spent.shift,first+second);
  save(s,d+'/s');const restored=load(d+'/s');assert.deepEqual(restored,s);
  act(s,'next');act(restored,'next');assert.deepEqual(restored,s);
  assert.equal(b.statement.spent.shift,first+second);assert.equal(b.shiftCost,0);assert.equal(b.net,80);assert.equal(b.statement.spent.dividend,64);assert.equal(census(s).money,total);
 }finally{rmSync(d,{recursive:true,force:true});}
});
