const test=require('node:test'),assert=require('node:assert/strict'),sim=require('../src/simulation/simulation.js');
function aggregate(rows){
 const supply={},demand={};
 for(const row of rows){
  for(const [k,v] of Object.entries(row.supply))supply[k]=(supply[k]??0)+v;
  for(const [k,v] of Object.entries(row.demand))demand[k]=(demand[k]??0)+v;
 }
 return {supply,demand};
}
test('offers are named, deterministic, and do not initialize or mutate the live world',()=>{
 const s=sim.fresh(),before=JSON.stringify(s),rows=sim.regionalTradeOffers(s);
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(rows,sim.regionalTradeOffers(s));
 assert.equal(rows.length,7);
 assert.equal(new Set(rows.map(r=>r.region)).size,7);
 assert.deepEqual(rows.find(r=>r.region==='uplands'),{region:'uplands',activity:100,transport:100,supply:{coal:90,iron:65},demand:{tools:30,freight:25}});
 assert.equal(rows.find(r=>r.region==='continental-league').supply.iron,27);
 assert.deepEqual(aggregate(rows),sim.worldDay(s));
});
test('same seasonal and overlapping condition effects are reflected in offers and aggregate',()=>{
 const s=sim.fresh();
 assert.ok(sim.addWorldCondition(s,{region:'uplands',start:20,end:40,reason:'test A',activity:50,transport:80}));
 assert.ok(sim.addWorldCondition(s,{region:'uplands',start:25,end:35,reason:'test B',activity:50,transport:90}));
 assert.ok(sim.setForeignPolicy(s,'continental-league',{tariff:50,access:60}));
 s.day=30;s.tradeShock=75;
 const before=JSON.stringify(s),rows=sim.regionalTradeOffers(s);
 assert.equal(JSON.stringify(s),before);
 const uplands=rows.find(r=>r.region==='uplands');
 assert.deepEqual(uplands,{region:'uplands',activity:25,transport:72,supply:{coal:16,iron:11},demand:{tools:3,freight:3}});
 const foreign=rows.find(r=>r.region==='continental-league');
 assert.equal(foreign.supply.iron,12);assert.equal(foreign.demand.tools,6);
 assert.deepEqual(aggregate(rows),sim.worldDay(s));
 assert.equal(s.world.regions[0].activity,25);
 assert.equal(s.world.regions[0].transport,72);
 s.day=40;
 const after=sim.regionalTradeOffers(s);
 assert.equal(after.find(r=>r.region==='uplands').activity,100);
 assert.equal(after.find(r=>r.region==='uplands').transport,100);
 assert.deepEqual(aggregate(after),sim.worldDay(s));
});
test('projection can read older world with absent foreign list without writing it',()=>{
 const s=sim.fresh();sim.initializeWorld(s);delete s.world.foreign;
 const before=JSON.stringify(s);
 assert.equal(sim.regionalTradeOffers(s).length,7);
 assert.equal(JSON.stringify(s),before);
});
