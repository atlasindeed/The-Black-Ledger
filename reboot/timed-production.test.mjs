import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {settleTimedProduction} from './timed-production.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

test('fresh six-penny character buys actual bakery inventory; owner and casual worker replenish using the same real completed work and paid input',()=>{
 const s=start(),b=s.firms[12],p=s.people[0],owner=s.people[b.owner],money=census(s).money;
 assert.equal(p.cash,6);assert.equal(b.loaves,16);assert.equal(b.stock.grain,8);
 for(const cmd of ['work 12','work 12','work 12','buybread 8','buybread 4'])act(s,cmd);
 assert.equal(s.clock.units,56);assert.equal(p.cash,9);assert.equal(b.loaves,4);assert.equal(b.stock.grain,8);
 const path=mkdtempSync(tmpdir()+'/timed-production-');
 try{
  save(s,path+'/before.json');const copy=load(path+'/before.json');
  act(s,'idle 2h');act(copy,'idle 2h');
  assert.equal(b.loaves,8);assert.equal(b.stock.grain,7);assert.equal(b.timedProduction.last.actor,owner.id);
  assert.equal(b.timedProduction.last.unit,64);
  assert.deepEqual(copy,s);
  for(const cmd of ['buybread','work 12']){act(s,cmd);act(copy,cmd);}
  assert.equal(s.clock.units,82);assert.equal(b.loaves,11);assert.equal(b.stock.grain,6);
  assert.equal(b.timedProduction.total,8);assert.equal(b.timedProduction.input,2);assert.equal(b.timedProduction.last.actor,p.id);
  assert.deepEqual(b.timedProduction.actors,[p.id]);assert.equal(census(s).money,money);assert.deepEqual(copy,s);
 }finally{rmSync(path,{recursive:true,force:true});}
});
test('timed production requires actual completed local work, input, available output space and runs at most once per actor/completion',()=>{
 const s=start(),b=s.firms[12],p=s.people[b.owner],now=64;
 s.clock.units=now;p.locationWard=3;b.loaves=0;
 const action={action:'work',firm:12,start:48,until:64};p.schedule.current=action;
 assert.equal(settleTimedProduction(s,p,{...action}),null);
 const wrong={...action,until:65};p.schedule.current=wrong;assert.equal(settleTimedProduction(s,p,wrong),null);
 p.schedule.current=action;p.locationWard=2;assert.equal(settleTimedProduction(s,p,action),null);
 p.locationWard=3;const cash=b.cash,grain=b.stock.grain;
 assert.equal(settleTimedProduction(s,p,action).outputUnits,4);assert.equal(b.stock.grain,grain-1);assert.equal(b.cash,cash);
 assert.equal(settleTimedProduction(s,p,action),null);assert.equal(b.loaves,4);
 s.clock.units=80;p.schedule.current={...action,start:64,until:80};b.stock.grain=0;
 assert.equal(settleTimedProduction(s,p,p.schedule.current),null);assert.equal(b.loaves,4);
});
