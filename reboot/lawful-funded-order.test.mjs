import test from 'node:test';
import assert from 'node:assert/strict';
import {fundedLawfulOrder} from './market.mjs';
import {start,census,advanceWorld} from './game.mjs';
const firm=(market,item,stock)=>({market,cash:100,shares:{1:100},stock:{[item]:stock}});
function checkLast(b){const f=b.lawfulFulfillment.last;assert.equal(f.offered,f.funded+f.uncommitted);assert.equal(f.inputBefore-f.inputAfter,f.funded);assert.equal(f.buyerCashBefore-f.buyerCashAfter,f.paid);assert.equal(f.paid,f.funded*f.price);}
test('partially funded mill order delivers only whole paid bolts; uncommitted raw stays physical',()=>{
 const b=firm('cloth','flax',5),buyer={cash:50},before=b.cash+buyer.cash;assert.equal(fundedLawfulOrder(b,buyer,'flax',5,24,3),48);checkLast(b);assert.equal(b.stock.flax,3);assert.equal(buyer.cash,2);assert.equal(b.cash,148);assert.equal(b.cash+buyer.cash,before);assert.equal(b.pending.received.sales,48);assert.equal(b.lawfulFulfillment.uncommitted,3);
});
test('zero funded freight orders do not consume coal or create a cash receipt',()=>{
 const b=firm('freight','coal',7),buyer={cash:2};assert.equal(fundedLawfulOrder(b,buyer,'coal',4,25,3),0);checkLast(b);assert.equal(b.stock.coal,7);assert.equal(b.cash,100);assert.equal(buyer.cash,2);assert.equal(b.pending,undefined);assert.equal(b.lawfulFulfillment.uncommitted,4);
});
test('funded lawful order cannot overrun physical availability, and a refused order consumes nothing',()=>{
 const b=firm('cloth','flax',2),buyer={cash:200};assert.equal(fundedLawfulOrder(b,buyer,'flax',5,24,3),48);checkLast(b);assert.equal(b.stock.flax,0);b.stock.flax=3;assert.equal(fundedLawfulOrder(b,buyer,'flax',3,24,4,false),0);checkLast(b);assert.equal(b.stock.flax,3);assert.equal(buyer.cash,152);assert.equal(b.lawfulFulfillment.funded,2);assert.equal(b.lawfulFulfillment.uncommitted,6);assert.equal(b.cash+buyer.cash,300);
});
test('ordinary weekly firm operations use the lawful final order ledger and conserved actual receipts',()=>{
 const s=start(),money=census(s).money;for(let i=0;i<8;i++)advanceWorld(s,1);
 for(const b of s.firms.filter(b=>['cloth','freight'].includes(b.market)&&!b.illicit&&!b.house&&!b.corporate&&!b.closed)){checkLast(b);const f=b.lawfulFulfillment.last;assert.equal(f.week,s.week);assert.equal(b.sales,f.paid);assert.equal(b.statement.received.sales||0,f.paid);assert.equal(b.stock[f.item],f.inputAfter);assert.ok(b.lawfulFulfillment.funded>0);}
 assert.equal(census(s).money,money);
});
