const test=require('node:test'),assert=require('node:assert/strict'),sim=require('../src/simulation/simulation.js');
const balances=(s,n)=>Object.fromEntries(sim.regionalTradeOffers(s).map(r=>[r.region,n]));
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);

test('explicit opening funds only; no silent endowment, duplicate configuration or late mutation',()=>{
 const s=sim.freshCampaign(),before=JSON.stringify(s),domestic=sim.total(s);
 assert.equal(sim.configureRegionalFunding(s,{}),false);
 assert.equal(sim.configureRegionalFunding(s,balances(s,-1)),false);
 assert.equal(JSON.stringify(s),before);
 const b=balances(s,1000);
 assert.ok(sim.configureRegionalFunding(s,b));
 assert.equal(sim.total(s),domestic+sum(b));
 assert.equal(s.externalBalance,sum(b));
 const configured=JSON.stringify(s);assert.equal(sim.configureRegionalFunding(s,b),false);assert.equal(JSON.stringify(s),configured);
 const late=sim.freshCampaign();sim.act(late,0,'shelter');assert.equal(sim.configureRegionalFunding(late,balances(late,1000)),false);
});

test('funded live orders are partial, reserve daily capacity, and reject atomically',()=>{
 const s=sim.freshCampaign(),b=balances(s,0);
 b.uplands=30;assert.ok(sim.configureRegionalFunding(s,b));
 const dock=s.enterprises.find(e=>e.id==='dock-company');dock.inventory.freight=100;
 const total=sim.total(s),price=10,req={direction:'export',business:dock.id,key:'freight',quantity:100,price};
 const initial=s.funds[dock.account];
 const q=sim.settleRegionalTrade(s,req);
 assert.equal(q.filled,3);assert.equal(q.total,30);assert.equal(s.regionalFunding.balances.uplands,0);
 assert.equal(s.funds[dock.account],initial+30);assert.equal(dock.inventory.freight,97);assert.equal(sim.total(s),total);
 const frozen=JSON.stringify(s);assert.equal(sim.settleRegionalTrade(s,req),null);assert.equal(JSON.stringify(s),frozen);
 for(const bad of [{...req,quantity:-1},{...req,price:Number.MAX_SAFE_INTEGER},{...req,business:'missing'},{...req,key:'missing'}]){
  assert.equal(sim.settleRegionalTrade(s,bad),null);assert.equal(JSON.stringify(s),frozen);
 }
 // Import to a real business funds a named producer, using the same day's offer capacity.
 const mill=s.enterprises.find(e=>e.id==='ironworks');const prev=mill.inventory.coal??0;
 const buy={direction:'import',business:mill.id,key:'coal',quantity:100,price:1};
 const bought=sim.settleRegionalTrade(s,buy);assert.ok(bought.filled>0);assert.equal(mill.inventory.coal,prev+bought.filled);
 assert.equal(sim.total(s),total);assert.equal(s.externalBalance,sum(s.regionalFunding.balances));
 assert.equal(s.externalTrade.reduce((n,r)=>n+(r.type==='import'?r.cost:-r.cost),0),s.externalBalance-30);
 const available=s.regionalFunding.offers.reduce((n,o)=>n+(o.supply.coal??0),0);
 const next=sim.settleRegionalTrade(s,buy);assert.ok(next===null||next.filled<=available);
 const restored=sim.migrateSave(s);assert.deepEqual(restored,s);
 const damaged=structuredClone(s);damaged.regionalFunding.balances.uplands=-1;assert.throws(()=>sim.migrateSave(damaged));
 const forged=structuredClone(s);forged.regionalFunding.balances.uplands+=1;forged.externalBalance+=1;assert.throws(()=>sim.migrateSave(forged));
 const badRow=structuredClone(s);delete badRow.externalTrade[0].region;assert.throws(()=>sim.migrateSave(badRow));
});

test('actual one-year funded simulation is conserved and deterministic, with named funded trade and legacy unaffected',()=>{
 function run(n){
  const s=sim.freshCampaign();assert.ok(sim.configureRegionalFunding(s,balances(s,n)));const total=sim.total(s);
  for(let i=0;i<365;i++){
   assert.ok(sim.act(s,0,'shelter'));assert.equal(sim.total(s),total);assert.equal(s.externalBalance,sum(s.regionalFunding.balances));
   assert.ok(Object.values(s.regionalFunding.balances).every(v=>v>=0));
  }
  assert.ok(s.externalTrade.length>0);assert.ok(s.externalTrade.every(r=>typeof r.region==='string'));
  assert.deepEqual(sim.migrateSave(s),s);return s;
 }
 const a=run(1000),b=run(1000);assert.deepEqual(a,b);
 const legacy=sim.freshCampaign();assert.ok(sim.act(legacy,0,'shelter'));assert.equal(legacy.regionalFunding,undefined);
});
