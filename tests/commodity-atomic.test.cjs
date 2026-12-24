const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
function setup(){
 const s=a.fresh(),seller=s.enterprises.find(b=>b.id==='market-traders'),buyer=s.enterprises.find(b=>b.id==='rookery-shops');
 seller.inventory.flour=10;return {s,seller,buyer};
}
function unchanged(x,q=2,price=4){
 const before=JSON.stringify(x.s);
 assert.equal(a.tradeCommodity(x.s,x.seller,x.buyer,'flour',q,price),false);
 assert.equal(JSON.stringify(x.s),before);
}
test('insufficient funds does not create inventory or other counters in a failed trade',()=>{
 const x=setup();
 for(const prop of ['inventory','production','consumption','shifts'])delete x.buyer[prop];
 x.s.funds[x.buyer.account]=0;
 unchanged(x);
});
test('reject an unsafe seller balance or financial counter before any trade mutation',()=>{
 for(const field of ['balance','sales','purchases']){
  const x=setup();
  if(field==='balance')x.s.funds[x.seller.account]=Number.MAX_SAFE_INTEGER;
  if(field==='sales')x.seller.sales=Number.MAX_SAFE_INTEGER;
  if(field==='purchases')x.buyer.purchases=Number.MAX_SAFE_INTEGER;
  unchanged(x);
 }
});
test('invalid or shared-account inventories fail without transaction mutations',()=>{
 for(const stock of [-1,2.5,NaN]){
  const x=setup();x.seller.inventory.flour=stock;unchanged(x);
 }
 const x=setup();x.buyer.account=x.seller.account;unchanged(x);
 const y=setup();y.s.commodityTrades={};unchanged(y);
 const z=setup();z.buyer.inventory='malformed';unchanged(z);
});
test('successful trade can initialize absent destination inventory and conserves valid money',()=>{
 const x=setup();delete x.buyer.inventory;
 const total=a.total(x.s);
 assert.ok(a.tradeCommodity(x.s,x.seller,x.buyer,'flour',2,4));
 assert.equal(x.buyer.inventory.flour,2);
 assert.equal(x.seller.inventory.flour,8);
 assert.equal(a.total(x.s),total);
 assert.ok(a.validSave(x.s));
});
test('production failures leave absent counters and input stock unchanged',()=>{
 for(const b of [
  {id:'market-traders'},
  {id:'constructor'},
  {id:'market-traders',inventory:{grain:2,flour:199}},
  {id:'market-traders',inventory:{grain:2,flour:0},production:{flour:Number.MAX_SAFE_INTEGER}},
  {id:'market-traders',inventory:{grain:2,flour:0},consumption:{grain:Number.MAX_SAFE_INTEGER}},
  {id:'market-traders',inventory:'malformed'}
 ]){
  const before=JSON.stringify(b);
  assert.equal(a.produce(b),false);
  assert.equal(JSON.stringify(b),before);
 }
});
test('valid production consumes, creates and counts exactly once',()=>{
 const b={id:'market-traders',inventory:{grain:2,flour:0}};
 assert.ok(a.produce(b));
 assert.deepEqual(b.inventory,{grain:0,flour:12});
 assert.deepEqual(b.consumption,{grain:2});assert.deepEqual(b.production,{flour:12});
 const before=JSON.stringify(b);assert.equal(a.produce(b),false);assert.equal(JSON.stringify(b),before);
});
