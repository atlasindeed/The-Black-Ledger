import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';
import {prepareLocalTextileOrders,closeLocalTextileBudget} from './local-textile.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('actual previously unspent wage residual funds an additional existing textile lot, without new cash',()=>{
 const s=startCampaign(1851,{fullWorld:true}),money=census(s).money;let observed=false,prior=0,paid=0,added=0,deficit=0;
 for(let i=0;i<20;i++){
  const before=structuredClone(s);prepareLocalTextileOrders(s);assert.deepEqual(s,before);
  advanceWorld(s,1);const r=s.aggregateTextileBudget;assert.equal(r.settledWeek,s.week);assert.equal(r.opening,prior);assert.equal(r.unspent,Math.max(0,r.opening+r.additions-r.deficits)-r.paid);
  assert.equal(r.paid,s.wards.reduce((n,w)=>n+w.production.last.domesticReceipts,0));assert.equal(census(s).money,money);
  observed||=r.paid>Math.floor(r.additions/300)*300;prior=r.unspent;paid+=r.paid;added+=r.additions;deficit+=r.deficits;
 }
 assert.ok(observed);assert.ok(added>=paid);assert.equal(prior,added-paid-deficit);
 const snapshot=structuredClone(s);assert.throws(()=>closeLocalTextileBudget(s,prepareLocalTextileOrders(s)),/already settled/);assert.deepEqual(s,snapshot);
 const dir=mkdtempSync(join(tmpdir(),'retained-textile-'));
 try{save(s,join(dir,'s'));const q=load(join(dir,'s'));assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);}
 finally{rmSync(dir,{recursive:true,force:true});}
});
test('a repeated dated observation cannot add the same residual and physical cash still caps an order',()=>{
 const s=startCampaign(1851,{fullWorld:true});advanceWorld(s,3);const prior=s.aggregateTextileBudget;const view=prepareLocalTextileOrders(s);assert.ok(view[0].budgetRecord.additions>0);
 // A saved budget can already have booked the precise dated observation.
 // This controlled ledger snapshot must not book it again.
 const clone=structuredClone(s);clone.aggregateTextileBudget={...prior,sourceWeek:view[0].sourceWeek,unspent:182};
 const q=prepareLocalTextileOrders(clone);assert.equal(q[0].budgetRecord.additions,0);assert.equal(q[0].cityResidual,182);assert.equal(q.reduce((n,x)=>n+x.orderLots,0),0);
 // Reassign no money in the real campaign: this controlled planning view
 // demonstrates that no amount of memorandum credit can spend cash below reserve.
 clone.aggregateTextileBudget.unspent=10000000;clone.town.cash=0;
 assert.equal(prepareLocalTextileOrders(clone).reduce((n,x)=>n+x.orderLots,0),0);
});
