const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
const fresh=()=>a.freshCampaign({name:'Boswick',background:'dockhand'},{fundedHouseholds:true});
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
test('authored funded profile includes explicit opening capital, no legacy change, and actual monthly commodity demand',()=>{
 const s=fresh(),total=a.total(s),legacy=a.freshCampaign();
 assert.equal(legacy.householdMarket,undefined);assert.equal(legacy.regionalFunding,undefined);
 assert.equal(total,a.total(legacy)+sum(s.regionalFunding.openingBalances));
 assert.ok(a.validSave(s));assert.equal(s.householdMarket.lastDay,null);
 for(let day=1;day<=30;day++){assert.ok(a.act(s,0,'shelter'));assert.equal(a.total(s),total)}
 assert.equal(s.householdMarket.lastDay,30);
 assert.equal(s.householdMarket.districts.length,8);
 assert.ok(s.householdMarket.districts.some(r=>r.spent>0));
 assert.ok(s.householdMarket.districts.some(r=>r.goods.bread.purchased>0));
 for(const r of s.householdMarket.districts){
  const c=s.cohorts.find(c=>c.district===r.district);
  assert.equal(r.spent,c.consumption);assert.equal(r.goods.bread.demand,c.population);
  assert.ok(r.spent<=Math.floor(c.income*.8));
  for(const g of Object.values(r.goods)){assert.equal(g.unmet,g.demand-g.purchased);assert.equal(g.spent,g.price*g.purchased);assert.ok(g.purchased<=g.affordable)}
 }
 const before=JSON.stringify(s);assert.equal(a.settleHouseholdMarket(s),false);assert.equal(JSON.stringify(s),before);
 assert.ok(s.externalTrade.some(r=>r.type==='household-import'));assert.deepEqual(a.migrateSave(s),s);
});
test('monthly basket respects stock, income, regional offer and budget; unmet needs stay visible',()=>{
 const s=fresh(),total=a.total(s),shop=s.enterprises.find(b=>b.id==='rookery-shops');
 s.day=30;shop.inventory.bread=1;
 for(const c of s.cohorts){c.income=0;c.consumption=0;}
 const c=s.cohorts[0],account='households:'+c.district;
 const amount=300; s.funds.market-=amount;s.funds[account]+=amount;c.income=amount;
 const beforeWallet=s.funds[account],beforeShop=s.funds[shop.account],beforeExternal=s.externalBalance;
 const demand=a.householdDemand(s);assert.ok(demand.bread>1&&demand.tea>0);
 assert.ok(a.settleHouseholdMarket(s));const row=s.householdMarket.districts.find(r=>r.district===c.district);
 assert.equal(row.goods.bread.purchased,1);assert.equal(shop.inventory.bread,0);
 assert.equal(s.funds[shop.account]-beforeShop,row.goods.bread.spent);
 assert.equal(s.externalBalance-beforeExternal,row.goods.coal.spent+row.goods.tea.spent);
 assert.equal(beforeWallet-s.funds[account],row.spent);
 assert.ok(s.householdMarket.districts.filter(r=>r.district!==c.district).every(r=>r.spent===0));
 assert.equal(a.total(s),total);assert.deepEqual(a.migrateSave(s),s);
 const bad=structuredClone(s);bad.householdMarket.districts[0].goods.bread.unmet=-1;assert.throws(()=>a.migrateSave(bad));
 const badRow=structuredClone(s);badRow.externalTrade.find(r=>r.type==='household-import').district=99;assert.throws(()=>a.migrateSave(badRow));
});
test('direct household regional payment rejects invalid request atomically and reserves the same offer capacity',()=>{
 const s=fresh(),account='households:0',n=2000;s.funds.market-=n;s.funds[account]+=n;
 const req={district:0,key:'tea',quantity:10000,price:1,budget:10};
 const before=JSON.stringify(s);
 for(const bad of [{...req,district:99},{...req,budget:-1},{...req,price:0},{...req,key:'unknown'}]){assert.equal(a.settleRegionalHouseholdImport(s,bad),null);assert.equal(JSON.stringify(s),before)}
 const supply=s.regionalFunding.offers.reduce((n,r)=>n+(r.supply.tea??0),0),total=a.total(s);
 assert.equal(a.settleRegionalHouseholdImport(s,req).filled,Math.min(10,supply));
 const left=s.regionalFunding.offers.reduce((n,r)=>n+(r.supply.tea??0),0);
 assert.equal(left,supply-Math.min(10,supply));assert.equal(a.total(s),total);
 const fill=a.settleRegionalHouseholdImport(s,{...req,budget:2000});assert.equal(fill?.filled??0,left);
 assert.equal(a.settleRegionalHouseholdImport(s,req),null);assert.equal(a.total(s),total);assert.ok(a.validSave(s));
});
test('365-day funded household replay conserves named regions and domestic funds, records actual imports, and restores exactly',()=>{
 function run(){const s=fresh(),total=a.total(s);for(let i=0;i<365;i++){assert.ok(a.act(s,0,'shelter'));assert.equal(a.total(s),total);assert.equal(s.externalBalance,sum(s.regionalFunding.balances));assert.ok(Object.values(s.regionalFunding.balances).every(v=>v>=0))}assert.deepEqual(a.migrateSave(s),s);return s}
 const first=run(),second=run();assert.deepEqual(first,second);
 assert.ok(first.externalTrade.some(r=>r.type==='household-import'));
});
test('affordable monthly demand feeds the actual price update; unfunded demand is not priced as cash demand',()=>{
 const s=fresh(),m=require('../src/simulation/markets.js').createMarkets({commodities:a.commodities,recipes:a.recipes,initializeInventory(){}});
 s.day=30;
 const shop=s.enterprises.find(b=>b.id==='rookery-shops');shop.inventory.bread=36;
 for(const c of s.cohorts)c.income=0;
 const c=s.cohorts[0];s.funds['households:'+c.district]=1200;c.income=1200;
 const low=structuredClone(s);low.cohorts[0].income=0;
 const hiDemand=a.householdDemand(s),loDemand=a.householdDemand(low);
 assert.ok(hiDemand.bread>0);assert.equal(loDemand.bread,0);
 m.updatePrices(low,{householdDemand:loDemand});
 m.updatePrices(s,{householdDemand:hiDemand});
 assert.ok(s.prices.bread>low.prices.bread);
});
