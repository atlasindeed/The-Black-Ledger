import assert from 'node:assert/strict';import {load,save} from './save.mjs';import {advanceWorld,census} from './game.mjs';import {verifyOrdinaryExternal} from './ordinary-external.mjs';
// Counterfactual negative: real reserved checkpoint, cargo is unavailable
// at due week (not a claim that the horse naturally disappeared).
for(const seed of [1851,1853])for(const direction of ['import','export']){
 const s=load((direction==='import'?'external':'export')+'-reserved-'+seed+'.save'),money=census(s).money,o=s.industry.forwardOrders.findLast(o=>o.kind==='ordinary external freight'&&o.direction===direction&&o.status==='reserved'),cash=o.cash;
 s.industry.facilities[o.cart].transportAsset.stock.horse=0;
 advanceWorld(s,1);assert.equal(o.status,'refunded');assert.equal(o.cash,0);assert.equal(o.refunded,cash);assert.equal(o.inTransit,undefined);assert.equal(census(s).money,money);assert.ok(verifyOrdinaryExternal(s));
 if(direction==='import')assert.ok(!s.firms[o.firm].freight.some(x=>x.externalOrder===o.id));
 console.log(JSON.stringify({counterfactual:'unavailable local cargo asset at fulfilment',seed,direction,order:o.id,refund:o.refunded,reason:o.reason,money}));
}
