const test=require('node:test'),assert=require('node:assert/strict'),{runScenario,summarizeTrade}=require('../tools/audit-strategies.cjs'),sim=require('../src/simulation/simulation.js');
test('all five backgrounds and both synthetic policies advance, conserve money and validate',()=>{
 for(const background of Object.keys(sim.backgrounds)){
  for(const policy of ['shelter-only','local-wage-and-rest']){
   const r=runScenario(background,policy,5);
   assert.equal(r.days,5);assert.equal(r.bedNights+r.shelterNights,5);
   assert.equal(r.accountingTotal,sim.total(sim.fresh()));assert.equal(r.valid,true);
  }
 }
});
test('the audit is deterministic and rejects unknown policies',()=>{
 assert.deepEqual(runScenario('dockhand','local-wage-and-rest',3),runScenario('dockhand','local-wage-and-rest',3));
 assert.throws(()=>runScenario('unknown','shelter-only',1));
 assert.throws(()=>runScenario('dockhand','unknown',1));
 assert.throws(()=>runScenario('dockhand','shelter-only',0));
});

test('external trade audit separates commodity inflows and outflows and rejects invalid rows',()=>{
 const t=summarizeTrade([{type:'import',key:'grain',quantity:3,cost:9},{type:'export',key:'flour',quantity:2,cost:8},{type:'service-sale',key:'services',quantity:1,cost:5}]);
 assert.equal(t.imports,9);assert.equal(t.exports,13);assert.equal(t.netExternalBalance,-4);
 assert.equal(t.byCommodity.grain.importUnits,3);assert.equal(t.byCommodity.services.exportUnits,1);
 assert.throws(()=>summarizeTrade([{type:'unknown',key:'x',quantity:1,cost:1}]));
});
