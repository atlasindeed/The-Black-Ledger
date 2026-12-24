const test=require('node:test'),assert=require('node:assert/strict'),sim=require('../src/simulation/simulation.js');
const defects={
 'bad price':s=>s.prices={grain:-20},
 'negative stock':s=>s.enterprises[0].inventory={services:-99},
 'missing business account':s=>delete s.funds[s.enterprises[0].account],
 'shared business account':s=>s.enterprises[1].account=s.enterprises[0].account,
 'reserved business account':s=>s.enterprises[0].account='market',
 'malformed world':s=>s.world={regions:null,conditions:[],news:[]},
 'invalid external balance':s=>s.externalBalance='x',
 'unknown job':s=>s.enterprises[0].jobs=['bad'],
 'bad external trade log':s=>s.externalTrade={},
 'bad commodity trade log':s=>s.commodityTrades={},
 'orphan business funds':s=>delete s.enterprises,
 'fractional supply':s=>{sim.initializeWorld(s);s.world.regions[0].supply.coal=0.5},
 'unknown condition region':s=>{sim.initializeWorld(s);s.world.conditions.push({region:'missing',start:1,end:2,reason:'test'})}
};
test('malformed market save rejects before replacing or advancing a campaign, with no source mutation',()=>{
 for(const [name,mutate] of Object.entries(defects)){
  const s=sim.freshCampaign();mutate(s);const before=JSON.stringify(s);
  assert.equal(sim.validSave(s),false,name);assert.throws(()=>sim.migrateSave(s),/Invalid save/,name);
  assert.equal(JSON.stringify(s),before,name);
 }
});
test('legacy missing enterprise/world/price fields initialize normally without money loss',()=>{
 const s=sim.fresh();for(const b of s.enterprises){s.funds.employers+=s.funds[b.account];delete s.funds[b.account]}
 delete s.enterprises;s.people.forEach(p=>delete p.id);const before=JSON.stringify(s),total=sim.total(s);
 const m=sim.migrateSave(s);assert.equal(JSON.stringify(s),before);assert.equal(m.enterprises,undefined);
 assert.ok(sim.act(m,0,'shelter'));assert.equal(sim.total(m),total);assert.ok(sim.validSave(m));
 sim.initializeWorld(m);delete m.world.foreign;
 const oldWorld=sim.migrateSave(m);assert.equal(oldWorld.world.foreign,undefined);
 assert.ok(sim.act(oldWorld,0,'shelter'));assert.equal(sim.total(oldWorld),total);
});
test('actual seeded and legacy backgrounds still round-trip after advancing',()=>{
 for(const background of Object.keys(sim.backgrounds)){
  for(const make of [sim.fresh,sim.freshCampaign]){
   const s=make({name:'Boswick',background});const initial=sim.total(s);
   for(let i=0;i<30;i++)assert.ok(sim.act(s,0,'shelter'));
   assert.ok(sim.validSave(s));const m=sim.migrateSave(s);
   assert.deepEqual(m,s);assert.equal(sim.total(m),initial);
   assert.ok(sim.act(m,0,'shelter'));assert.equal(sim.total(m),initial);
  }
 }
});
