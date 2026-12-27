import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {census,advanceWorld} from './game.mjs';import {initWardHouseholdWallets,verifyWardHouseholdWallets} from './ward-household-wallet.mjs';import {planCohortFoodProcurement} from './pooled-food-procurement.mjs';import {save,load} from './save.mjs';import {ledgerAccounts} from './ledger-accounts.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const sum=(xs,k)=>xs.reduce((n,x)=>n+(x[k]??0),0);
function check(s){
 assert.ok(verifyWardHouseholdWallets(s));
 assert.equal(census(s).money,6033006);assert.equal(ledgerAccounts(s).filter(r=>r.kind==='aggregate household cohort').length,8);
 for(const [i,a] of s.wardHouseholds.entries()){
  const w=s.wards[i],p=w.production.last,l=a.poolLedger,r=l.last;assert.equal(l.firstCash,0);
  const wage=r.received['aggregate cooperative payroll']??0,food=r.spent['aggregate food imports']??0,bread=r.spent['household bread']??0,staple=r.spent['household staple aggregate']??0,textiles=r.spent['aggregate textile replacement']??0;
  assert.equal(wage,w.finance.last.aggregatePayroll);assert.equal(r.opening+wage-food-bread-staple-textiles,a.cash);assert.equal(a.cash,l.received['aggregate cooperative payroll']-sum(Object.entries(l.spent).map(([k,v])=>({v})),'v'));
  if(s.week>1){assert.equal(food,p.regionalAggregate*4);assert.equal(bread,(p.localAggregate-p.localStapleAggregate)*3);assert.equal(staple,p.localStapleAggregate*4);assert.equal(textiles,w.localTextile.last.paid);assert.equal(p.aggregateConsumed+p.unmetAggregate,p.demand-p.namedConsumed-p.unmetNamed);
   assert.ok(w.localTextile.cohortFunding.unspent<=a.cash);assert.equal(w.localTextile.cohortFunding.paid,textiles);}
 }
 const t=s.town.poolLedger.last;assert.equal(t.received['aggregate cooperative payroll']??0,0);
 for(const k of ['aggregate food imports','household staple aggregate','aggregate textile replacement'])assert.equal(t.spent[k]??0,0);
}
test('fresh zero-funded cohort records only actual wages, food and physical clothing; named and collective pay boundaries coexist, exact reload',t=>{
 const s=startCampaign(1851,{wardHouseholdWallets:true});check(s);assert.deepEqual(s.wardHouseholds.map(x=>x.cash),Array(8).fill(0));const broken=structuredClone(s);broken.wardHouseholds[0].cash++;assert.throws(()=>verifyWardHouseholdWallets(broken),/does not reconcile/);assert.throws(()=>initWardHouseholdWallets(s));
 s.aggregateRegionalFood=true;s.aggregateRegionalFoodProcurement=true;s.aggregateRegionalTextiles=true;s.aggregateTextilePartialProvision=true;s.aggregateTextileDenomination=true;
 let paid=0;for(let i=0;i<3;i++){advanceWorld(s,1);check(s);paid+=sum(s.wards.map(w=>w.localTextile.last),'paid');}
 assert.ok(paid>0);const d=mkdtempSync(join(tmpdir(),'ward-cohort-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const f=join(d,'save');save(s,f);const a=load(f);assert.deepEqual(s,a);advanceWorld(s,1);advanceWorld(a,1);assert.deepEqual(s,a);check(a);
});
test('independent funded limits on pooled stock; no cross-cohort transfer or unsupported cash-backed consumption',()=>{
 const q=planCohortFoodProcurement([5,5,5],[0,8,100],20,4,0);assert.deepEqual(q.orders.map(x=>x.allocated),[0,2,5]);
 const s=startCampaign(1853,{wardHouseholdWallets:true});s.aggregateRegionalFood=true;s.aggregateRegionalFoodProcurement=true;s.aggregateRegionalTextiles={productionCapacityLots:80};s.aggregateTextilePartialProvision=true;s.aggregateTextileDenomination=true;
 advanceWorld(s,1);advanceWorld(s,1);check(s);const r=s.aggregateRegionalFoodMarket.last;assert.ok(r.aggregate.unfunded>0);assert.equal(r.aggregate.fundedUnfilled,0);assert.ok(r.procurement.orders.every(x=>x.paid<=r.procurement.cohortBudgets[x.ward]));assert.equal(sum(s.wards.map(w=>w.localTextile.last),'paid'),0);
});
test('legacy opening never creates cohort accounts',()=>{const s=startCampaign(1851);assert.equal(s.wardHouseholds,undefined);assert.equal(ledgerAccounts(s).some(x=>x.kind==='aggregate household cohort'),false);assert.equal(census(s).money,6033006);});
