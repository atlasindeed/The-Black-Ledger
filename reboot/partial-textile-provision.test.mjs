import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';
import {pay} from './market.mjs';
import {localTextileDemand,prepareLocalTextileOrders} from './local-textile.mjs';
const sum=(rows,k)=>rows.reduce((n,r)=>n+(r[k]||0),0);
function city(seed,cap=17000,partial=true,denomination=false){const s=startPrototype(seed);s.aggregateRegionalTextiles=true;s.aggregateRegionalFood=cap===17400?true:{productionCapacityPortions:cap};s.aggregateRegionalFoodProcurement=true;if(partial)s.aggregateTextilePartialProvision=true;if(denomination)s.aggregateTextileDenomination=true;return s;}
function check(s,prior,money){
 const b=s.aggregateTextileBudget,t=s.wards.map(w=>w.localTextile.last);
 assert.equal(census(s).money,money);assert.equal(b.paid,sum(t,'paid'));assert.equal(b.unspent,Math.max(0,b.opening+b.additions-b.deficits)-b.paid);
 assert.equal(b.observedNeedReserve??0,4*sum(prior,'unmetAggregate'));
 for(let i=0;i<t.length;i++){const p=prior[i],r=t[i],e=r.eligibility;
  assert.equal(r.waitingBefore-r.allotments,r.waitingAfter);
  if(p.unmetAggregate>0){assert.ok(e);assert.equal(e.fulfilled,p.localAggregate+p.regionalAggregate);assert.equal(e.unmet,p.unmetAggregate);assert.equal(e.needs,e.fulfilled+e.unmet);assert.equal(e.eligibleWaiting,Math.floor(r.waitingBefore*e.fulfilled/e.needs));assert.equal(e.needReserve,4*p.unmetAggregate);assert.ok(r.allotments<=e.eligibleWaiting);}
  if(p.localAggregate!=null&&p.regionalAggregate!=null){const foodPaid=3*(p.localAggregate-(p.localStapleAggregate||0))+4*((p.localStapleAggregate||0)+p.regionalAggregate);assert.ok(r.priorFoodResidual<=Math.max(0,p.aggregateWages-foodPaid-(p.unmetAggregate||0)*4));}
 }
}
test('an actual small pooled provision shortage no longer removes every ward’s existing fed-share clothing eligibility, while unmet food costs are reserved first',()=>{
 const s=city(1851),money=census(s).money;advanceWorld(s,2);
 const before=structuredClone(s);const q=prepareLocalTextileOrders(s);
 assert.deepEqual(s,before);assert.ok(q.every(x=>x.eligibility&&x.eligibility.unmet>0&&x.eligibleWaiting>0&&x.eligibleWaiting<=x.waiting));
 assert.equal(q[0].budgetRecord.observedNeedReserve,4*sum(s.wards.map(w=>w.production.last),'unmetAggregate'));
 for(const [i,x] of q.entries()){const p=s.wards[i].production.last,actualFood=3*(p.localAggregate-(p.localStapleAggregate||0))+4*((p.localStapleAggregate||0)+p.regionalAggregate);assert.equal(x.foodNet,p.aggregateWages-actualFood-p.unmetAggregate*4);assert.equal(x.eligibleWaiting,Math.floor(x.waiting*p.aggregateConsumed/(p.aggregateConsumed+p.unmetAggregate)));}
 assert.ok(sum(q,'orderLots')>0);
 const clone=structuredClone(s);clone.aggregateTextileBudget={...clone.aggregateTextileBudget,sourceWeek:q[0].budgetRecord.sourceWeek};const already=prepareLocalTextileOrders(clone)[0].budgetRecord;assert.equal(already.additions,0);assert.equal(already.deficits,0);assert.equal(already.observedNeedReserve,undefined);
 const prior=s.wards.map(w=>structuredClone(w.production.last));advanceWorld(s,1);check(s,prior,money);assert.ok(s.aggregateTextileBudget.paid>0);
});
test('actual pooled shortage preserves funded physical clothing purchases and waiting accounting without adding new meals, money or imaginary consumers',()=>{
 const s=city(1853),control=city(1853,17000,false),money=census(s).money;
 let paid=0,oldPaid=0;
 for(let i=0;i<6;i++){
  const prior=s.wards.map(w=>structuredClone(w.production.last));advanceWorld(s,1);advanceWorld(control,1);check(s,prior,money);
  const a=s.aggregateRegionalFoodMarket.last,b=control.aggregateRegionalFoodMarket.last;
  assert.equal(a.sold,b.sold);assert.equal(a.unmetNamed,b.unmetNamed);assert.equal(a.unmetAggregate,b.unmetAggregate);assert.equal(a.paid,b.paid);
  paid+=s.aggregateTextileBudget.paid;oldPaid+=control.aggregateTextileBudget.paid;
 }
 assert.ok(paid>oldPaid);assert.ok(sum(s.wards.map(w=>w.localTextile),'waiting')<sum(control.wards.map(w=>w.localTextile),'waiting'));
});
test('calibrated no shortage keeps the exact previous model state apart from the opted-in flag',()=>{
 const s=city(1851,17400),control=city(1851,17400,false);
 for(let i=0;i<3;i++){advanceWorld(s,1);advanceWorld(control,1);const q=structuredClone(s);delete q.aggregateTextilePartialProvision;assert.deepEqual(q,control);}
});
test('existing physical denomination path shares eligibility and exact retained inventory, budget, and save replay',t=>{
 const s=city(1851,17000,true,true),money=census(s).money;let bought=false;
 for(let i=0;i<6;i++){const prior=s.wards.map(w=>structuredClone(w.production.last));advanceWorld(s,1);check(s,prior,money);for(const w of s.wards){const r=w.localTextile.last,d=r.denomination;assert.equal(d.opening+d.opened*d.unitsPerLot-d.sold,d.closing);assert.equal(d.sold*d.unitPrice,r.paid);assert.equal(w.localTextile.lots*d.unitsPerLot,w.localTextile.allotments+d.closing);bought||=!!r.eligibility&&r.allotments>0;}}
 assert.ok(bought);
 const d=mkdtempSync(join(tmpdir(),'partial-textile-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const path=join(d,'sample.save');save(s,path);const q=load(path);assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);
});
test('controlled zero provision and zero actual pooled cash cannot fabricate a funded wardrobe cohort',()=>{
 const s=city(1851);advanceWorld(s,2);const w=s.wards[0],p=w.production.last;
 // Controlled negative eligibility fixture, not a claim of naturally
 // starving an entire ward: no observed fulfilled slots in this ward.
 p.unmetAggregate+=p.aggregateConsumed;p.localAggregate=0;p.localStapleAggregate=0;p.regionalAggregate=0;p.aggregateConsumed=0;
 const q=localTextileDemand(s,0);assert.equal(q.eligibleWaiting,0);assert.equal(q.budget,0);assert.equal(q.eligibility.needReserve,4*p.unmetAggregate);
 // Transfer existing money rather than create it. A memo balance cannot make
 // any purchase beyond the actual town wallet and current food cash reserve.
 const money=census(s).money;pay(s.town,s.region,s.town.cash,'controlled textile wallet stress');s.aggregateTextileBudget.unspent=10000000;
 assert.equal(sum(prepareLocalTextileOrders(s),'orderLots'),0);assert.equal(census(s).money,money);
});
