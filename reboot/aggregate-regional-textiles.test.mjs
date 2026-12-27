import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';
import {pay} from './market.mjs';
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
const actual=(s,money)=>{
 const m=s.aggregateRegionalTextileMarket,r=m.last,finance=s.wards.map(w=>w.finance.last),region=s.region.poolLedger.last,town=s.town.poolLedger.last;
 assert.equal(r.week,s.week);assert.equal(census(s).money,money);
 assert.equal(r.fibrePaid,region.received['cooperative fibre inputs']??0);
 assert.equal(r.textilesPaid,region.spent['cooperative textile exports']??0);
 assert.equal(sum(finance,'aggregatePayroll'),town.received['aggregate cooperative payroll']??0);
 assert.equal(r.openingFibre+r.fibreProduced-r.fibrePurchased,r.closingFibre);
 assert.equal(r.openingTextiles+r.textilesPurchased-r.textilesConsumed,r.closingTextiles);
 assert.equal(r.due-r.textilesConsumed,r.overdue);
 assert.equal(m.overdue+m.replacements.reduce((a,b)=>a+b,0),m.cohortLots);
 assert.ok(r.fibreProduced<=m.productionCapacityLots);
 assert.ok(r.textilesConsumed<=m.consumptionCapacityLots);
 assert.ok(r.rows.every(x=>x.raw<=x.allocated&&x.allocated<=x.funded&&x.funded<=x.requested&&x.rawPaid===100*x.raw&&x.exported<=x.exportEligible&&x.exportEligible<=x.exportOffered&&x.exportPaid===300*x.exported));
 assert.ok(s.wards.every((w,i)=>w.finance.last.rawLots===r.rows[i].raw&&w.finance.last.exportedLots===r.rows[i].exported));
 return r;
};
test('optional regional aggregate model consumes opening stock before producing the funded order gap and reconciles actual paid purchases',t=>{
 const s=startPrototype(1851),control=startPrototype(1851),money=census(s).money,opening=s.region.stock.fibre;
 assert.equal(opening,52);s.aggregateRegionalTextiles=true;
 for(let i=0;i<3;i++){advanceWorld(s,1);advanceWorld(control,1);const r=actual(s,money);assert.equal(r.fibrePurchased,348);assert.equal(r.fibreProduced,348-(i===0?opening:0));assert.equal(r.closingFibre,0);
  const strip=x=>{const q=structuredClone(x);delete q.aggregateRegionalTextiles;delete q.aggregateRegionalTextileMarket;delete q.region.stock.fibre;return q;};
  assert.deepEqual(strip(s),strip(control));
 }
 assert.ok(s.aggregateRegionalTextileMarket.overdue>0,'domestic sales mean fewer external textile replacements were fulfilled');
 const d=mkdtempSync(join(tmpdir(),'regional-aggregate-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const file=join(d,'sample.save');save(s,file);const copy=load(file);assert.deepEqual(copy,s);advanceWorld(s,1);advanceWorld(copy,1);assert.deepEqual(copy,s);actual(s,money);
});
test('actual opening city with constrained fibre output rations finite goods across funded wards and pays reduced real wages',()=>{
 const s=startPrototype(1851),money=census(s).money;
 s.aggregateRegionalTextiles={productionCapacityLots:80};
 advanceWorld(s,1);let r=actual(s,money);
 assert.equal(r.openingFibre,52);assert.equal(r.fibreProduced,80);assert.equal(r.fibrePurchased,132);assert.ok(r.fibrePurchased<r.fibreFunded);
 assert.ok(r.rows.every(w=>w.allocated>0&&w.allocated<w.funded));
 assert.equal(sum(s.wards.map(w=>w.finance.last),'aggregatePayroll')+sum(s.wards.map(w=>w.finance.last),'namedPayroll'),26400);
 advanceWorld(s,1);r=actual(s,money);assert.equal(r.fibreProduced,80);assert.equal(r.fibrePurchased,80);assert.equal(r.closingFibre,0);assert.ok(r.overdue>0);
});
test('external replacement and intake are finite: unsold ward textiles retain real stock and consume carrying room, no automatic export receipts',()=>{
 const s=startPrototype(1853),money=census(s).money;
 s.aggregateRegionalTextiles={weeklyReplacementLots:100,consumptionCapacityLots:60};
 advanceWorld(s,1);let r=actual(s,money);
 assert.equal(r.due,100);assert.equal(r.textilesPurchased,60);assert.equal(r.textilesConsumed,60);assert.equal(r.overdue,40);
 assert.equal(sum(s.wards.map(w=>w.finance.last),'closingTextiles'),r.fibrePurchased-r.textilesPurchased-sum(s.wards.map(w=>w.finance.last),'domesticLots'));
 assert.ok(sum(s.wards.map(w=>w.finance.last),'closingTextiles')>0);
 const before=r.textilesOffered;
 advanceWorld(s,1);r=actual(s,money);assert.equal(r.due,140);assert.equal(r.textilesPurchased,60);assert.equal(r.overdue,80);assert.ok(r.textilesOffered>before);
 for(let i=0;i<4;i++){advanceWorld(s,1);r=actual(s,money);}
 assert.ok(r.fibreFunded<r.fibreRequested,'persistent unsold goods occupy actual cooperative carrying capacity');
 assert.ok(r.textilesPurchased<r.textilesOffered);assert.equal(r.textilesPaid,18000);
});
test('zero funded regional production order does not create fibre and zero intake never buys finished stock',()=>{
 const s=startPrototype(1851),money=census(s).money;
 s.aggregateRegionalTextiles={productionCapacityLots:0,weeklyReplacementLots:0,consumptionCapacityLots:0};
 advanceWorld(s,1);let r=actual(s,money);assert.equal(r.fibreProduced,0);assert.equal(r.fibrePurchased,52);assert.equal(r.textilesPurchased,0);assert.equal(r.textilesConsumed,0);
 advanceWorld(s,1);r=actual(s,money);assert.equal(r.fibreProduced,0);assert.equal(r.fibrePurchased,0);assert.equal(r.textilesPaid,0);assert.equal(r.textilesConsumed,0);
 assert.equal(sum(s.wards.map(w=>w.finance.last),'namedPayroll')+sum(s.wards.map(w=>w.finance.last),'aggregatePayroll'),0);
});

test('a controlled conserved working-capital shock produces no new regional fibre without funded cooperative orders',()=>{
 const s=startPrototype(1851),money=census(s).money,opening=s.region.stock.fibre;
 // This is an explicit counterfactual; the fixture transfers existing cash,
 // not a claim that this wealth distribution arose naturally.
 for(const w of s.wards)pay(w,s.town,w.cash,'controlled aggregate working-capital shock');
 s.aggregateRegionalTextiles=true;
 advanceWorld(s,1);const r=actual(s,money);
 assert.equal(r.fibreRequested,348);assert.equal(r.fibreFunded,0);
 assert.equal(r.fibreProduced,0);assert.equal(r.fibrePurchased,0);assert.equal(r.closingFibre,opening);
 assert.equal(r.textilesPurchased,0);assert.equal(r.overdue,348);
 assert.equal(sum(s.wards.map(w=>w.finance.last),'namedPayroll')+sum(s.wards.map(w=>w.finance.last),'aggregatePayroll'),0);
});
