import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';
import {pay} from './market.mjs';
import {resetWardFood} from './ward-production.mjs';
import {quoteAggregateRegionalFood,recordAggregateRegionalFoodSale,regionalFoodNotice} from './aggregate-regional-food.mjs';
const sum=(rows,k)=>rows.reduce((n,r)=>n+(r[k]||0),0);
function check(s,money){
 const m=s.aggregateRegionalFoodMarket,r=m.last,f=s.wards.map(w=>w.production.last),reg=s.region.poolLedger.last,town=s.town.poolLedger.last;
 assert.equal(census(s).money,money);assert.equal(r.week,s.week);
 assert.equal(r.opening-r.expired+r.freshProduced-r.sold,r.closing);
 assert.equal(r.closing,s.region.foodPortions);assert.equal(s.region.stock.food,Math.ceil(r.closing/50));
 assert.equal(m.firstStock+m.totals.freshProduced-m.totals.sold-m.totals.expired,r.closing);
 assert.equal(m.firstImported+m.totals.sold,s.importedFoodPortions);
 assert.equal(r.sold,r.named.sold+r.aggregate.sold);assert.equal(r.sold,sum(f,'regionalNamed')+sum(f,'regionalAggregate'));
 assert.equal(r.named.paid,reg.received['named food imports']??0);assert.equal(r.aggregate.paid,reg.received['aggregate food imports']??0);
 assert.equal(r.named.paid,town.spent['named food imports']??0);assert.equal(r.aggregate.paid,town.spent['aggregate food imports']??0);
 assert.equal(r.paid,r.sold*4);assert.equal(r.freshProduced+r.fromCarry,r.sold);assert.equal(r.requested,r.fundable+r.unfunded);
 assert.equal(r.fundable,r.sold+r.fundedUnfilled);assert.ok(r.freshProduced<=m.productionCapacityPortions);
 for(const w of r.byWard){const v=f[w.ward];assert.equal(w.named.sold,v.regionalNamed);assert.equal(w.aggregate.sold,v.regionalAggregate);}
 return r;
}
test('calibrated representative food uses real leftover portions first and produces only exact paid imports after local provision; default state and both saved options replay',t=>{
 const s=startPrototype(1851),control=startPrototype(1851),money=census(s).money,opening=s.region.foodPortions;
 s.aggregateRegionalTextiles=true;control.aggregateRegionalTextiles=true;s.aggregateRegionalFood=true;assert.equal(opening,2600);
 for(let i=0;i<3;i++){
  advanceWorld(s,1);advanceWorld(control,1);const r=check(s,money);
  assert.equal(r.fromCarry,i===0?opening:0);assert.equal(r.closing,0);assert.equal(r.freshProduced,r.sold-r.fromCarry);
  assert.equal(s.aggregateRegionalFoodMarket.productionCapacityPortions,17400);assert.equal(r.fundedUnfilled,0);
  assert.ok(sum(s.wards.map(w=>w.production.last),'localNamed')>0);
  const strip=q=>{const v=structuredClone(q);delete v.aggregateRegionalFood;delete v.aggregateRegionalFoodMarket;delete v.region.stock.food;delete v.region.foodPortions;return v;};
  assert.deepEqual(strip(s),strip(control));
 }
 const d=mkdtempSync(join(tmpdir(),'regional-food-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const file=join(d,'sample.save');save(s,file);const q=load(file);assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);check(s,money);
});
test('a modest explicit representative capacity reduction leaves actual funded shortages, not imaginary receipts, while local staple purchases still settle',()=>{
 const s=startPrototype(1853),money=census(s).money;s.aggregateRegionalTextiles=true;s.aggregateRegionalFood={productionCapacityPortions:17000};
 advanceWorld(s,1);let r=check(s,money);assert.equal(r.fromCarry,2600);assert.equal(r.fundedUnfilled,0);
 advanceWorld(s,1);r=check(s,money);assert.equal(r.fromCarry,0);assert.equal(r.sold,17000);assert.equal(r.freshProduced,17000);assert.ok(r.fundedUnfilled>0);
 assert.ok(r.unmetAggregate+r.unmetNamed>=r.fundedUnfilled);assert.ok(sum(s.wards.map(w=>w.production.last),'localStaple')>0);
 const affected=r.byWard.find(x=>x.named.fundedUnfilled+x.aggregate.fundedUnfilled>0);assert.ok(affected);
 const notice=regionalFoodNotice(s,affected.ward);assert.equal(notice.week,s.week);assert.equal(notice.fundedUnfilledRegionalAttempts,affected.named.fundedUnfilled+affected.aggregate.fundedUnfilled);assert.equal(notice.paidRegionalPortions,affected.named.sold+affected.aggregate.sold);assert.equal(notice.price,4);
 assert.deepEqual(Object.keys(notice).sort(),['fundedUnfilledRegionalAttempts','paidRegionalPortions','price','ward','week']);
});
test('an unfunded actual actor request cannot create new regional stock, cannot be recorded as a paid delivery, and the prior stock is only present for its configured lifetime',()=>{
 // Controlled boundary, not a claim of naturally bankrupt opening residents.
 const s=startPrototype(1851),money=census(s).money,p=s.people.find(p=>!p.rep&&p.cash>0);
 pay(p,s.region,p.cash,'controlled provision opportunity stress');s.aggregateRegionalFood=true;s.week++;resetWardFood(s);
 const q=quoteAggregateRegionalFood(s,p,10,p.homeWard);assert.equal(q.fundable,0);assert.equal(q.freshProduced,0);assert.equal(q.quantity,0);
 const opening=s.region.foodPortions;recordAggregateRegionalFoodSale(s,q);assert.equal(s.region.foodPortions,opening);assert.equal(s.aggregateRegionalFoodMarket.current.unfunded,10);assert.equal(s.aggregateRegionalFoodMarket.current.freshProduced,0);
 assert.equal(census(s).money,money);
 const t=startPrototype(1851),funded=t.people.find(p=>!p.rep&&p.cash>=4);t.aggregateRegionalFood={carryWeeks:0};t.week++;resetWardFood(t);
 assert.equal(t.aggregateRegionalFoodMarket.current.expired,2600);assert.equal(t.region.foodPortions,0);assert.equal(t.region.stock.food,0);
 const offer=quoteAggregateRegionalFood(t,funded,1,funded.homeWard);assert.equal(offer.freshProduced,1);assert.equal(offer.quantity,1);assert.throws(()=>recordAggregateRegionalFoodSale(t,offer),/exact paid transfer/);
 assert.equal(t.region.foodPortions,0);assert.equal(t.aggregateRegionalFoodMarket.current.freshProduced,0);
});
