import test from 'node:test';import assert from 'node:assert/strict';
import {start,advanceWorld,census} from './game.mjs';
import {employmentConflicts} from './employment.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const reserved=s=>(s.industry.forwardOrders||[]).filter(o=>o.processor!=null&&o.kind!=='ordinary input freight'&&o.status==='reserved');
function firstPlural(){const s=start();s.ordinaryMultiForwardOrders=true;let q;for(let i=0;i<100;i++){advanceWorld(s,1);q=reserved(s);if(q.length>=2)break;}assert.ok(q.length>=2,'actual independent local buyer orders');return {s,q};}
test('actual separately funded forward orders bind distinct workers and stock, pay both, or refund one without disturbing the other', {timeout:180000},()=>{
 const {s,q}=firstPlural(),money=census(s).money,processor=s.industry.facilities[q[0].processor],carrier=s.industry.facilities[q[0].carrier];
 assert.equal(new Set(q.map(o=>o.worker)).size,q.length);assert.equal(new Set(q.map(o=>o.buyer)).size,q.length);assert.ok(q.every(o=>o.cash===24&&o.paid===0&&o.held===0));assert.ok(q.reduce((sum,o)=>sum+o.quantity,0)<=carrier.stock[q[0].raw]);
 const cancelled=structuredClone(s),interrupted=cancelled.industry.forwardOrders[q[0].id],other=cancelled.industry.forwardOrders[q[1].id];cancelled.people[interrupted.worker].sick=20;
 const dir=mkdtempSync(join(tmpdir(),'plural-forward-'));try{
  const path=join(dir,'save');save(s,path);const replay=load(path);assert.deepEqual(replay,s);
  advanceWorld(s,1);advanceWorld(replay,1);assert.deepEqual(replay,s);advanceWorld(cancelled,1);
  for(const o of q){assert.ok(['ready','dispatched'].includes(o.status));assert.equal(o.cash,0);assert.equal(o.paid,24);assert.equal(o.wages,6);assert.equal(o.materials,16);assert.equal(o.refunded,0);assert.equal(processor.weekly.filter(id=>id===o.worker).length,1);assert.deepEqual(s.people[o.worker].lastLawfulPay,{week:s.week,facility:processor.id,amount:6});}
  assert.equal(processor.statement.received['staple forward sale'],q.length*24);assert.equal(processor.statement.spent['industrial payroll'],processor.weekly.reduce((n,id)=>n+s.people[id].lastLawfulPay.amount,0));
  assert.equal(interrupted.status,'default');assert.equal(interrupted.refunded,24);assert.equal(interrupted.materials,0);assert.equal(interrupted.wages,0);assert.ok(['ready','dispatched'].includes(other.status));assert.equal(other.paid,24);assert.equal(other.wages,6);
  assert.deepEqual(employmentConflicts(s),[]);assert.deepEqual(employmentConflicts(cancelled),[]);assert.equal(census(s).money,money);assert.equal(census(cancelled).money,money);
  advanceWorld(s,1);advanceWorld(replay,1);assert.deepEqual(replay,s);assert.equal(census(s).money,money);
  for(const o of q)assert.ok(['ready','dispatched','arrived'].includes(o.status));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('a reserved forward job honours the existing agreed wage; changed terms refund only that order', {timeout:180000},()=>{
 const {s,q}=firstPlural(),money=census(s).money,f=s.industry.facilities[q[0].processor],order=q[0];
 // Controlled pre-existing accepted agreement fixture: no money or inventory
 // is added. The shared wage resolver uses a term effective at settlement.
 const install=(state,rate)=>{const a=state.industry.facilities[order.processor];a.wageContracts??={};a.wageContracts[order.worker]={terms:[{fullWeek:rate,approvedWeek:state.week-1,effectiveSettlementWeek:state.week+1,unit:state.clock.units-672,owner:a.owner}]};};
 const stale=structuredClone(s);install(stale,7);
 // The matched order's terms were known before it was reserved.
 install(s,7);order.contractWage=7;
 advanceWorld(s,1);advanceWorld(stale,1);
 assert.ok(['ready','dispatched'].includes(order.status));assert.equal(order.paid,24);assert.equal(order.wages,7);assert.equal(order.materials,16);assert.equal(s.people[order.worker].lastLawfulPay.amount,7);
 const refused=stale.industry.forwardOrders[order.id];assert.equal(refused.status,'default');assert.equal(refused.refunded,24);assert.equal(refused.wages,0);assert.equal(stale.industry.forwardOrders[q[1].id].paid,24);
 assert.equal(f.statement.spent['industrial payroll'],f.weekly.reduce((n,id)=>n+s.people[id].lastLawfulPay.amount,0));assert.equal(census(s).money,money);assert.equal(census(stale).money,money);
});
