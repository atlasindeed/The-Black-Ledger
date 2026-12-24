const test=require('node:test'),assert=require('node:assert/strict'),{projectTradeBudget}=require('../tools/audit-region-budgets.cjs');
test('finite hypothetical purses cannot run negative or mint cash even when exports are rejected',()=>{
 const r=projectTradeBudget({days:10,openingPerRegion:0});
 assert.equal(r.kind,'historical-request-replay-not-simulation');
 assert.ok(r.unfilledExports>0);
 assert.equal(r.ending,r.starting-r.projectedNet);
 assert.ok(Object.values(r.balances).every(n=>n>=0));
 assert.ok(r.exports<=r.imports+r.starting);
});
test('ample explicit funding permits all observed requests; no default or negative funding',()=>{
 const r=projectTradeBudget({days:10,openingPerRegion:100000});
 assert.equal(r.unfilledImports,0);assert.equal(r.unfilledExports,0);
 assert.equal(r.projectedNet,r.observedNet);
 assert.throws(()=>projectTradeBudget({days:10}));
 assert.throws(()=>projectTradeBudget({days:10,openingPerRegion:-1}));
});
