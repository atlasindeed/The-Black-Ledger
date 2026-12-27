import test from 'node:test';
import assert from 'node:assert/strict';
import {startHistoricalSources} from './historical-source-start.mjs';
import {enableOrdinaryExternal,verifyOrdinaryExternal} from './ordinary-external.mjs';
import {advanceWorld,census} from './game.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const orders=s=>(s.industry.forwardOrders??[]).filter(o=>o.kind==='ordinary external freight'&&o.acceptedSupplierAsk);
const participant=(s,id)=>s.ordinaryExternal.accounts.find(a=>a.id===id);
test('actual dated exterior supplier ask above standing bid can clear an independently funded profitable order; rejected stale/unfunded/loss cases', {timeout:240000},()=>{
 const initial=startHistoricalSources(1851);enableOrdinaryExternal(initial);const a=structuredClone(initial),b=structuredClone(initial);b.ordinaryExteriorBidReview=true;
 let review,prior,elapsed=0;
 for(;elapsed<12&&!review;elapsed++){prior=structuredClone(b);advanceWorld(b,1);review=orders(b).at(-1);}
 assert.ok(review,'actual posted above-bid order');const m=participant(b,review.outsideBuyer),t=review.acceptedSupplierAsk;
 assert.ok(t.supplierAsk>t.standingBid);assert.equal(m.bid,t.standingBid);assert.equal(t.supplierAsk,review.price);assert.equal(t.observedWeek,review.orderedWeek-1);assert.ok(t.observedOffered>=review.quantity);assert.ok(t.fundedHouseholdLots>=review.quantity);
 assert.equal(t.expectedCost,review.quantity*review.price+review.outsideFee+t.expectedWages);assert.ok(t.expectedCost<t.expectedRevenue&&t.expectedCost<=t.buyerCash);assert.equal(review.cash,review.quantity*review.price+review.outsideFee);assert.equal(census(b).money,6033006);
 for(const alter of [
  z=>{z.ordinaryExternal.offers=z.ordinaryExternal.offers.filter(q=>q.external!==review.supplier);},
  z=>{const p=participant(z,review.outsideBuyer);pay(p,z.region,p.cash,'controlled buyer liquidity absence');},
  z=>{participant(z,review.outsideBuyer).ask=review.price;}
 ]){const z=structuredClone(prior);alter(z);advanceWorld(z,1);assert.ok(!orders(z).some(o=>o.outsideBuyer===review.outsideBuyer&&o.orderedWeek===review.orderedWeek));assert.equal(census(z).money,6033006);assert.ok(verifyOrdinaryExternal(z));}
 for(let i=0;i<6;i++)advanceWorld(b,1);
 advanceWorld(a,elapsed+6);
 const arrived=orders(b).find(o=>o.id===review.id);assert.equal(arrived.status,'arrived');assert.ok(arrived.paid===arrived.quantity*arrived.price+arrived.outsideFee);
 const h=participant(b,m.household),old=participant(a,m.household);assert.ok(h.consumed>old.consumed);assert.ok(m.paidWages>0);assert.ok(participant(b,review.externalCarrier).paidWages>0);assert.equal(orders(a).length,0);
 assert.equal(census(a).money,6033006);assert.equal(census(b).money,6033006);assert.ok(verifyOrdinaryExternal(a)&&verifyOrdinaryExternal(b));
 const d=mkdtempSync(join(tmpdir(),'exterior-bid-review-'));try{const p=join(d,'s');save(b,p);const q=load(p);assert.deepEqual(q,b);advanceWorld(b,1);advanceWorld(q,1);assert.deepEqual(q,b);}finally{rmSync(d,{recursive:true,force:true});}
});
