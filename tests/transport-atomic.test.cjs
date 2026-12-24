const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
const seller='enterprise:rookery-shops',buyer='enterprise:dock-company',owner='person:citizen-1',actor='person:player';
function route(){
 const s=a.fresh();
 // Only path from the seller's district 2 to the buyer's district 1 is via 0.
 for(const [id,from,to,fee] of [['first',2,0,3],['last',0,1,9]]){
  assert.ok(a.registerAsset(s,{id,kind:'property',owner}));
  assert.ok(a.registerFacility(s,{id,asset:id,kind:'rail',capacity:20}));
  assert.ok(a.registerTransportLink(s,{id,facility:id,from,to,fee}));
 }
 return s;
}
test('delivered purchase rolls back goods, first-leg fee, capacity, and log if final leg fails',()=>{
 const s=route();
 s.funds['business:dock-company']=10; // 4 goods + 3 first fee, not enough for the final fee of 9.
 const before=JSON.stringify(s);
 assert.equal(a.deliveredQuote(s,seller,buyer,'flour',1,4).total,16);
 assert.equal(a.tradeDelivered(s,seller,buyer,'flour',1,4),null);
 assert.equal(JSON.stringify(s),before);
 assert.equal(a.facilityAvailable(s,'first'),20);
 assert.equal(a.facilityAvailable(s,'last'),20);
});
test('journey rollback on later fee failure leaves unrelated history unchanged',()=>{
 const s=route();
 s.people[0].cash=6; // enough only for the first leg.
 const before=JSON.stringify(s);
 assert.equal(a.purchaseJourney(s,actor,2,1),null);
 assert.equal(JSON.stringify(s),before);
});
test('successful trades append exactly one trade and both settlements to existing logs',()=>{
 const s=route();
 const total=a.total(s);
 assert.ok(a.tradeDelivered(s,seller,buyer,'flour',1,4));
 const trade=s.commodityTrades[0],fees=s.settlements.slice(),eventLog=s.events;
 assert.equal(fees.length,2);
 assert.ok(a.tradeDelivered(s,seller,buyer,'flour',1,4));
 assert.equal(s.commodityTrades.length,2);
 assert.deepEqual(s.commodityTrades[0],trade);
 assert.deepEqual(s.settlements.slice(0,2),fees);
 assert.equal(s.settlements.length,4);
 assert.equal(s.events,eventLog);
 assert.equal(a.total(s),total);
 assert.ok(a.validTransport(a.migrateSave(s)));
});
test('zero-fee route does not introduce a settlement history',()=>{
 const s=a.fresh();
 const t=a.total(s);
 assert.ok(a.registerAsset(s,{id:'road',kind:'property',owner:buyer}));
 assert.ok(a.registerFacility(s,{id:'road',asset:'road',kind:'road',capacity:20}));
 assert.ok(a.registerTransportLink(s,{id:'road',facility:'road',from:1,to:2,fee:0}));
 const had=Object.hasOwn(s,'settlements');
 assert.ok(a.tradeDelivered(s,seller,buyer,'flour',1,4));
 assert.equal(Object.hasOwn(s,'settlements'),had);
 assert.equal(a.total(s),t);
});
