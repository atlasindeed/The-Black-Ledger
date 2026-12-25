const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
const fresh=()=>a.freshCampaign({name:'Boswick',background:'dockhand'},{fundedHouseholds:true});
test('clearing receipts pay real suppliers only for physical output, never fabricate cash or stock',()=>{
 const s=fresh(),b=s.enterprises.find(e=>e.id==='borough-services'),west=s.enterprises.find(e=>e.id==='west-end-services');
 const total=a.total(s),account='lodging',price=a.marketPrice(s,'services');
 s.funds.employers-=3*price;s.funds[account]+=3*price;
 const cash=s.funds[b.account],pool=s.funds[account];b.inventory.services=3;west.inventory.services=0;
 assert.ok(pool>=3*price);
 assert.equal(a.clearCommerce(s,account,3*price),3*price);
 assert.equal(b.inventory.services,0);assert.equal(s.funds[b.account],cash+3*price);
 assert.equal(s.funds[account],pool-3*price);assert.equal(b.sales,3*price);
 assert.deepEqual(s.commerceClearing,{spent:3*price,goods:{services:3}});
 assert.equal(a.total(s),total);
 const before=JSON.stringify(s);
 assert.equal(a.clearCommerce(s,account,3*price),0);
 assert.equal(a.clearCommerce(s,account,s.funds[account]+1),0);
 assert.equal(a.clearCommerce(s,'__proto__',3),0);
 assert.equal(JSON.stringify(s),before);assert.deepEqual(a.migrateSave(s),s);
 const damage=structuredClone(s);damage.commerceClearing.goods.services=-1;assert.throws(()=>a.migrateSave(damage));
});
test('market receipts respect separate basket budgets and do not buy household bread',()=>{
 const s=fresh(),total=a.total(s);
 const service=s.enterprises.find(b=>b.id==='borough-services'),dock=s.enterprises.find(b=>b.id==='dock-company'),iron=s.enterprises.find(b=>b.id==='ironworks'),shop=s.enterprises.find(b=>b.id==='rookery-shops');
 service.inventory.services=100;dock.inventory.freight=100;iron.inventory.tools=100;shop.inventory.bread=99;
 const budget=100,cash=s.funds.market,expected=['services','freight','tools'].reduce((sum,k,i)=>sum+Math.floor([50,30,20][i]/a.marketPrice(s,k))*a.marketPrice(s,k),0);
 assert.equal(a.clearCommerce(s,'market',budget),expected);assert.equal(s.funds.market,cash-expected);
 assert.equal(shop.inventory.bread,99);assert.equal(a.total(s),total);
 const legacy=a.freshCampaign(),before=JSON.stringify(legacy);assert.equal(a.clearCommerce(legacy,'market',100),0);assert.equal(JSON.stringify(legacy),before);
});
test('one-year funded profile circulates city receipts while retaining exact accounting, real firm sales and wage payment',()=>{
 const s=fresh(),total=a.total(s);
 for(let i=0;i<365;i++){assert.ok(a.act(s,0,'shelter'));assert.equal(a.total(s),total);}
 assert.ok(s.commerceClearing.spent>0);
 assert.ok(s.commerceClearing.goods.services>0&&s.commerceClearing.goods.tools>0&&s.commerceClearing.goods.freight>0);
 assert.ok(s.staffing.some(x=>x.paidWorkers>0));
 assert.ok(s.householdMarket.districts.some(r=>r.spent>0));
 assert.deepEqual(a.migrateSave(s),s);
});
