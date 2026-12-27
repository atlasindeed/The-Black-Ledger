import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';
import {pay} from './market.mjs';
import {planPooledFoodProcurement} from './pooled-food-procurement.mjs';
const sum=(rows,k)=>rows.reduce((n,r)=>n+(r[k]||0),0);
function check(s,money){
 const m=s.aggregateRegionalFoodMarket,r=m.last,f=s.wards.map(w=>w.production.last),reg=s.region.poolLedger.last,town=s.town.poolLedger.last;
 assert.equal(census(s).money,money);assert.equal(r.opening-r.expired+r.freshProduced-r.sold,r.closing);
 assert.equal(r.sold,sum(f,'regionalAggregate')+sum(f,'regionalNamed'));assert.equal(r.paid,r.sold*4);
 assert.equal(reg.received['aggregate food imports']??0,r.aggregate.paid);assert.equal(town.spent['aggregate food imports']??0,r.aggregate.paid);
 assert.equal(reg.received['named food imports']??0,r.named.paid);assert.equal(s.region.foodPortions,r.closing);
 assert.equal(m.firstStock+m.totals.freshProduced-m.totals.sold-m.totals.expired,r.closing);
 for(const w of r.byWard){const v=f[w.ward];assert.equal(w.named.sold,v.regionalNamed);assert.equal(w.aggregate.sold,v.regionalAggregate);assert.equal(v.demand,v.portions+v.unmetNamed+v.unmetAggregate);assert.equal(v.aggregateConsumed,v.localAggregate+v.regionalAggregate);assert.equal(v.namedConsumed,v.localNamed+v.regionalNamed);}
 const p=r.procurement;if(p){assert.equal(p.status,'complete');assert.equal(p.requested,p.requests.reduce((n,x)=>n+x,0));assert.equal(sum(p.orders,'fundable'),p.fundable);assert.equal(sum(p.orders,'allocated'),p.allocated);assert.equal(p.fundable,Math.min(p.requested,Math.floor(p.settlementTownCash/4)));assert.equal(p.allocated,Math.min(p.fundable,p.available));assert.equal(p.sold,p.allocated);assert.equal(p.paid,p.sold*4);assert.equal(p.closingTownCash,p.settlementTownCash-p.paid);assert.equal(p.closingRegionCash,p.settlementRegionCash+p.paid);assert.equal(r.aggregate.sold,p.sold);assert.equal(r.aggregate.fundedUnfilled,p.fundable-p.allocated);assert.equal(r.aggregate.unfunded,p.requested-p.fundable);assert.ok(p.orders.every(x=>x.settled&&x.sold===x.allocated&&x.allocated<=x.fundable&&x.fundable<=x.wanted));for(const x of p.orders){if(p.requested)assert.ok(Math.abs(x.fundable-p.fundable*x.wanted/p.requested)<1);if(p.fundable)assert.ok(Math.abs(x.allocated-p.allocated*x.fundable/p.fundable)<1);}}
 return r;
}
test('pooled order distributes only affordable goods and rotates exact remainder ties',()=>{
 const a=planPooledFoodProcurement([4,4,4],8,50,4,0),b=planPooledFoodProcurement([4,4,4],8,50,4,1);
 assert.equal(a.fundable,2);assert.equal(a.allocated,2);
 assert.deepEqual(a.orders.map(x=>x.allocated),[1,1,0]);assert.deepEqual(b.orders.map(x=>x.allocated),[0,1,1]);
 const c=planPooledFoodProcurement([3,10,5],48,7,4,0);assert.equal(c.fundable,12);assert.equal(c.allocated,7);assert.equal(sum(c.orders,'allocated'),7);assert.ok(c.orders.every(x=>x.allocated<=x.fundable&&x.fundable<=x.wanted));
 assert.equal(planPooledFoodProcurement([3,10,5],0,999,4,1).allocated,0);
});
test('calibrated no-shortage world does not reorder ordinary settlement and remains exact with only the stored option flag removed',t=>{
 const a=startPrototype(1851),b=startPrototype(1851),money=census(a).money;
 a.aggregateRegionalTextiles=b.aggregateRegionalTextiles=true;a.aggregateRegionalFood=b.aggregateRegionalFood=true;b.aggregateRegionalFoodProcurement=true;
 for(let i=0;i<3;i++){advanceWorld(a,1);advanceWorld(b,1);assert.equal(check(b,money).procurement,undefined);const q=structuredClone(b);delete q.aggregateRegionalFoodProcurement;assert.deepEqual(a,q);}
 const d=mkdtempSync(join(tmpdir(),'pooled-regional-food-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const file=join(d,'sample.save');save(b,file);const q=load(file);assert.deepEqual(q,b);advanceWorld(b,1);advanceWorld(q,1);assert.deepEqual(q,b);
});
test('actual constrained imports allocate the existing town buyer’s funded residual demand proportionally across all wards after real local purchases',()=>{
 const a=startPrototype(1853),b=startPrototype(1853),money=census(a).money;
 a.aggregateRegionalTextiles=b.aggregateRegionalTextiles=true;a.aggregateRegionalFood=b.aggregateRegionalFood={productionCapacityPortions:17000};b.aggregateRegionalFoodProcurement=true;
 advanceWorld(a,1);advanceWorld(b,1);assert.equal(check(b,money).procurement,undefined);
 advanceWorld(a,1);advanceWorld(b,1);const seq=check(a,money),pool=check(b,money);
 assert.ok(pool.procurement);assert.equal(seq.sold,pool.sold);assert.equal(seq.paid,pool.paid);assert.equal(seq.fundedUnfilled,pool.fundedUnfilled);assert.ok(pool.fundedUnfilled>0);
 assert.equal(seq.byWard.filter(w=>w.aggregate.fundedUnfilled>0).length,1);
 assert.equal(pool.byWard.filter(w=>w.aggregate.fundedUnfilled>0).length,b.wards.length);
 assert.ok(pool.byWard.every(w=>w.aggregate.fundedUnfilled>0&&w.aggregate.fundedUnfilled<pool.fundedUnfilled));
 assert.ok(sum(b.wards.map(w=>w.production.last),'localStaple')>0);
 assert.equal(sum(a.wards.map(w=>w.production.last),'localStaple'),sum(b.wards.map(w=>w.production.last),'localStaple'));
});
test('controlled constrained town working-capital scenario cannot purchase more than the actual collective wallet can fund',()=>{
 const s=startPrototype(1851),money=census(s).money;
 // Explicit conserved shock before the genuine settlement; the cooperative
 // wages earned this week still enter the ordinary pooled town budget.
 pay(s.town,s.region,s.town.cash,'controlled pooled provision capital shock');
 s.aggregateRegionalTextiles={productionCapacityLots:80};s.aggregateRegionalFood=true;s.aggregateRegionalFoodProcurement=true;
 advanceWorld(s,1);const r=check(s,money),p=r.procurement;assert.ok(p);assert.equal(p.reason,'opening town budget below planned gross need');
 assert.ok(p.fundable<p.requested);assert.ok(p.allocated>0);assert.equal(p.allocated,p.fundable);assert.ok(p.paid<=p.settlementTownCash);assert.ok(r.aggregate.unfunded>0);
});
