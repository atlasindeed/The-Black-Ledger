import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

test('autonomous local food purchase uses same start boundary as explicit commands and is not charged at completion',()=>{
 const s=start(),money=census(s).money;advanceWorld(s,1);
 const b=s.firms[12],p=s.people.find(q=>q.rep&&q.id!==s.playerId&&q.locationWard===3&&q.cash>=3&&!q.dead&&!q.departed);
 assert.ok(p);p.hungry=true;p.foodStock=0;delete p.foodStockKinds;p.lastMealDay=-1;p.mealAttempt=-1;
 delete p.schedule.current;p.schedule.busyUntil=s.clock.units;p.schedule.fatigue=0;p.schedule.awake=0;
 act(s,'idle 6h');const cash=p.cash,stock=b.loaves,firmCash=b.cash,now=s.clock.units;
 act(s,'idle 15m');
 assert.equal(s.clock.units,now+1);assert.equal(p.cash,cash-3);assert.equal(b.cash,firmCash+3);assert.equal(b.loaves,stock-1);assert.equal(p.foodStock,1);
 assert.deepEqual(p.schedule.current,{action:'buybread',start:now,until:now+2,executed:true});
 const dir=mkdtempSync(tmpdir()+'/purchase-boundary-');
 try{save(s,dir+'/buy.json');const c=load(dir+'/buy.json');
  act(s,'idle 15m');act(c,'idle 15m');
  assert.equal(p.cash,cash-3);assert.equal(b.loaves,stock-1);assert.equal(p.foodStock,1);assert.equal(p.schedule.current,undefined);
  assert.deepEqual(c,s);assert.equal(census(s).money,money);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
