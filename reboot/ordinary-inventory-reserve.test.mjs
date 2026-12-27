import test from 'node:test';
import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {inventoryReserveQuote,recordInventoryReserve} from './ordinary-inventory-reserve.mjs';

// Reproduce the observed W28→30 grain quote fields in a focused policy
// fixture; actual campaign checkpoints separately verify execution and cash.
function scenario(){
 const s=startIntegratedExperimental(1851),c=s.industry.chains.find(c=>c.id==='grain'),f=s.industry.facilities[c.facilities.at(-1)],carrier=s.industry.facilities[c.facilities.at(-2)];
 s.ordinaryStockAwareProcurement=true;s.ordinaryInventoryReserve=true;s.week=30;
 f.cash=129;f.stock={[c.raw]:0};carrier.stock[c.raw]=42;
 f.lastFundedRawShortage={week:28,shortfall:30,required:30,rawBefore:0,carrierBefore:0,cashBefore:147,price:2};
 s.industry.journal.push({week:29,chain:c.id,from:f.name,item:c.main,kind:'outlet dispatch',qty:30,amount:90});
 return{s,c,f,carrier};
}
test('reserve quote is limited by actual prior funded shortage, actual paid sales, current paid capacity and retained payroll',()=>{
 const{s,c,f,carrier}=scenario(),before=structuredClone(s),q=inventoryReserveQuote(s,c,f,carrier,40,32);
 assert.equal(q.ordinaryWanted,32);assert.equal(q.reserveTarget,8);assert.equal(q.reservePurchase,8);assert.equal(q.wanted,40);assert.equal(q.nextPayrollReserve,30);assert.equal(q.price,2);assert.equal(q.cashBefore-q.wanted*q.price,49);assert.deepEqual(s,before);
 for(const clear of [z=>{delete z.f.lastFundedRawShortage;},z=>{z.f.lastFundedRawShortage.week=1;},z=>{z.s.industry.journal=[];},z=>{z.f.cash=90;},z=>{z.f.shares[z.f.owner]=25;},z=>{z.carrier.stock[z.c.raw]=20;},z=>{z.f.stock[z.c.raw]=40;},z=>{delete z.s.ordinaryInventoryReserve;}]){
  const z=scenario();clear(z);const q=inventoryReserveQuote(z.s,z.c,z.f,z.carrier,40,32);assert.equal(q.reservePurchase,0);assert.equal(q.wanted,q.ordinaryWanted);
 }
});
test('only funded current input shortfall with insufficient physical carrier stock records qualifying shortage',()=>{
 const{s,c,f,carrier}=scenario();delete f.lastFundedRawShortage;f.stock[c.raw]=0;carrier.stock[c.raw]=0;f.cash=2;
 let q=inventoryReserveQuote(s,c,f,carrier,40,30);recordInventoryReserve(s,c,f,q);assert.equal(f.lastFundedRawShortage,undefined);
 f.cash=147;q=inventoryReserveQuote(s,c,f,carrier,40,30);recordInventoryReserve(s,c,f,q);assert.deepEqual(f.lastFundedRawShortage,{week:30,shortfall:30,required:30,rawBefore:0,carrierBefore:0,cashBefore:147,price:2});
 assert.equal(f.lastInventoryReserve.purchased,0);
});
