const test=require('node:test'),assert=require('node:assert/strict'),{planRegionalTrade:plan}=require('../src/simulation/regional-budget-plan.js');
const setup=()=>({offers:[{region:'r1',supply:{grain:5},demand:{tools:9}},{region:'r2',supply:{grain:4},demand:{tools:7}}],balances:{r1:12,r2:6}});
const sum=x=>Object.values(x).reduce((a,b)=>a+b,0);
test('exports respect budgets and demand, preserve inputs, and cannot overspend across successive calls',()=>{
 const {offers,balances}=setup(),before=JSON.stringify({offers,balances});
 const r=plan(offers,balances,{direction:'export',key:'tools',quantity:10,price:5});
 assert.deepEqual(r.lots.map(x=>[x.region,x.quantity,x.cost]),[['r1',2,10],['r2',1,5]]);
 assert.equal(r.filled,3);assert.equal(r.unfilled,7);assert.equal(r.total,15);
 assert.equal(sum(balances)-sum(r.balances),r.domesticDelta);
 assert.equal(JSON.stringify({offers,balances}),before);
 const next=plan(r.offers,r.balances,{direction:'export',key:'tools',quantity:10,price:5});
 assert.equal(next.filled,0);assert.deepEqual(next.balances,r.balances);
});
test('imports consume stock and buyer cash, credit exact supplier balances, then permit funded exports',()=>{
 const {offers,balances}=setup();
 const r=plan(offers,balances,{direction:'import',key:'grain',quantity:7,price:3,buyerBudget:18});
 assert.equal(r.filled,6);assert.equal(r.unfilled,1);assert.equal(r.buyerRemaining,0);
 assert.deepEqual(r.lots.map(x=>[x.region,x.quantity]),[['r1',5],['r2',1]]);
 assert.equal(sum(r.balances)-sum(balances),-r.domesticDelta);
 const e=plan(r.offers,r.balances,{direction:'export',key:'tools',quantity:10,price:5});
 assert.equal(e.filled,6);assert.equal(e.total,30);
 assert.equal(sum(r.balances)-sum(e.balances),e.domesticDelta);
});
test('missing/duplicate/unsafe counterparty balances reject, overflow receipt is bounded',()=>{
 const {offers,balances}=setup(),req={direction:'export',key:'tools',quantity:1,price:5};
 assert.equal(plan(offers,{r1:12},req),null);
 assert.equal(plan([...offers,offers[0]],balances,req),null);
 assert.equal(plan(offers,{...balances,r2:-1},req),null);
 assert.equal(plan(offers,balances,{...req,quantity:Number.MAX_SAFE_INTEGER}),null);
 assert.equal(plan(offers,balances,{direction:'import',key:'grain',quantity:1,price:3}),null);
 const r=plan(offers,{r1:Number.MAX_SAFE_INTEGER-1,r2:0},{direction:'import',key:'grain',quantity:1,price:3,buyerBudget:10});
 assert.equal(r.lots[0].region,'r2');assert.equal(r.balances.r1,Number.MAX_SAFE_INTEGER-1);
});
