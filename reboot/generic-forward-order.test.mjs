import test from 'node:test';import assert from 'node:assert/strict';
import {start,advanceWorld,census} from './game.mjs';
import {pay} from './market.mjs';
import {forwardHeld,uncommittedFinished} from './forward-orders.mjs';
import {employmentConflicts} from './employment.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('a real local grain forward order uses the same escrow, wage and physical pickup; the bakery cannot consume prepaid held stock', {timeout:180000},()=>{
 const original=start();original.ordinaryMultiForwardOrders=true;
 while(original.week<35)advanceWorld(original,1);
 const money=census(original).money,chain=original.industry.chains.find(c=>c.id==='grain'),id=chain.facilities.at(-1);
 const control=structuredClone(original),s=structuredClone(original);s.ordinaryForwardOrderTemplates=true;
 // Controlled actual business expense, preserving all stock, workers,
 // previous sales, household demand and conserved money.
 for(const x of [control,s]){const f=x.industry.facilities[id];assert(f.cash>0);pay(f,x.town,f.cash,'controlled operating expense');assert.equal(census(x).money,money);advanceWorld(x,1);}
 const orders=s.industry.forwardOrders.filter(o=>o.processor===id&&o.status==='reserved');assert.ok(orders.length);const o=orders[0],buyer=s.industry.facilities[o.buyer],f=s.industry.facilities[id];assert.equal(o.item,'grain');assert.equal(o.cash,24);assert.ok(!control.industry.forwardOrders.some(o=>o.processor===id));
 const held=structuredClone(s),h=held.industry.forwardOrders[o.id],cart=held.industry.facilities[h.buyer];pay(cart,held.town,cart.cash,'controlled buyer operating expense');
 const d=mkdtempSync(join(tmpdir(),'generic-forward-held-'));try{
  const path=join(d,'save');save(s,path);const replay=load(path);assert.deepEqual(replay,s);
  advanceWorld(s,1);advanceWorld(replay,1);assert.deepEqual(replay,s);advanceWorld(control,1);advanceWorld(held,1);
  assert.equal(o.paid,24);assert.equal(o.wages,6);assert.equal(o.materials,16);assert.equal(o.status,'dispatched');assert.ok(buyer.outlet.inTransit.some(r=>r.forwardOrder===o.id&&r.item==='grain'&&r.quantity===8));assert.equal(f.statement.received['staple forward sale'],24);
  assert.equal(h.status,'ready');assert.equal(h.held,8);const mill=held.industry.facilities[id];assert.equal(forwardHeld(held,mill,'grain'),8);assert.ok(mill.stock.grain>=8);assert.equal(uncommittedFinished(held,mill,'grain'),mill.stock.grain-8);
  assert.equal(h.paid,24);assert.equal(h.wages,6);assert.equal(held.people[h.worker].lastLawfulPay.amount,6);
  for(const x of [s,control,held]){assert.equal(census(x).money,money);assert.deepEqual(employmentConflicts(x),[]);}
  advanceWorld(s,1);advanceWorld(replay,1);assert.deepEqual(s,replay);assert.equal(o.status,'arrived');
 }finally{rmSync(d,{recursive:true,force:true});}
});
