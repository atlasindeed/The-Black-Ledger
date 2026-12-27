import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {cooperativeEmploymentEvidence} from './aggregate-employment-evidence.mjs';
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
function check(s,money){
 const before=structuredClone(s),c=census(s),e=c.employment,t=e.totals,finance=s.wards.map(w=>w.finance.last);
 assert.deepEqual(s,before);assert.equal(c.money,money);assert.equal(e.settlementWeek,s.week);assert.equal(e.settlementStatus,'settled');assert.equal(e.equivalentPence,4);
 assert.deepEqual(e.nominalCompatibility,{aggregate:c.aggregate,named:c.named,employed:c.employed,basis:'nominal pooled roster plus named appointment pointers'});
 assert.equal(t.nominalCooperativeRoster,17400);assert.equal(t.physicalProductionCapacityEquivalents,50*sum(finance,'rawLots'));assert.equal(t.plannedPayroll,200*sum(finance,'rawLots'));
 assert.equal(t.actualPooledPayroll,sum(finance,'aggregatePayroll'));assert.equal(t.actualNamedPayroll,sum(finance,'namedPayroll'));assert.equal(t.actualTotalPayroll,t.actualPooledPayroll+t.actualNamedPayroll);
 assert.equal(t.pooledPaidWageEquivalents,t.actualPooledPayroll/4);assert.equal(t.paidCooperativeWageEquivalents,t.actualTotalPayroll/4);assert.equal(t.productionPayrollGap,t.plannedPayroll-t.actualTotalPayroll);
 assert.equal(t.nominalRosterLessPaidWageEquivalents,t.productionCapacityGapEquivalents+t.productionPayrollGap/4);
 assert.equal(t.townLedgerPooledPayrollReconciles,true);assert.equal(t.food.townLedgerRegionalFoodReconciles,true);assert.equal(t.food.foodOutlayAbovePooledPay,Math.max(0,t.food.paid-t.actualPooledPayroll));
 assert.equal(e.namedWageRecipientsDatedWeek,s.people.filter(p=>p.namedWageEvidence?.some(r=>r.week===s.week&&r.paid>0)).length);
 return e;
}
test('employment reporting is a read-only dated witness and preserves nominal compatibility and exact economic state',t=>{
 const s=startPrototype(1851),control=startPrototype(1851),money=census(s).money;
 assert.equal(census(control).employment,undefined);s.aggregateEmploymentReporting=true;
 for(let i=0;i<3;i++){advanceWorld(s,1);advanceWorld(control,1);const q=structuredClone(s);delete q.aggregateEmploymentReporting;assert.deepEqual(q,control);check(s,money);}
 const d=mkdtempSync(join(tmpdir(),'employment-evidence-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const file=join(d,'example.save');save(s,file);const q=load(file);assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);check(s,money);
});
test('actual finite textile shortage distinguishes fixed cooperative roster, supplied production capacity, paid aggregate wage-equivalents and real food outlay',t=>{
 const s=startPrototype(1851),money=census(s).money;s.aggregateRegionalTextiles={productionCapacityLots:80};s.aggregateRegionalFood=true;s.aggregateEmploymentReporting=true;
 advanceWorld(s,2);const e=check(s,money),r=e.totals;
 assert.equal(r.rawLots,80);assert.equal(r.physicalProductionCapacityEquivalents,4000);assert.equal(r.productionCapacityGapEquivalents,13400);assert.equal(r.plannedPayroll,16000);assert.equal(r.paidCooperativeWageEquivalents,4000);
 assert.ok(r.pooledPaidWageEquivalents<r.currentNominalPooledRoster);assert.ok(r.food.paid>r.actualPooledPayroll);assert.ok(r.food.fulfilled>r.physicalProductionCapacityEquivalents);
 assert.ok(e.nominalScheduledAggregateWorkQuarterHours>0);
 const d=mkdtempSync(join(tmpdir(),'employment-status-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const file=join(d,'scarcity.save');save(s,file);
 const cli=spawnSync(process.execPath,[fileURLToPath(new URL('./play.mjs',import.meta.url)),file],{input:'quit\n',encoding:'utf8',timeout:60000});
 assert.equal(cli.status,0,cli.stderr);assert.match(cli.stdout,/pooled 4d wage-equivalents/);assert.match(cli.stdout,/named appointments/);assert.doesNotMatch(cli.stdout,/residents · \d+ working/);assert.deepEqual(load(file),s);
});
test('controlled conserved working-capital shock separates physical output from unpaid production budget; no fictitious employment or vanished food needs',()=>{
 const s=startPrototype(1853),money=census(s).money;s.aggregateRegionalTextiles={weeklyReplacementLots:0,consumptionCapacityLots:0};s.aggregateRegionalFood=true;s.aggregateEmploymentReporting=true;
 // Explicit conserved controlled scenario: one raw lot affordable per ward,
 // no outside buyer and no extra capital to pay wages in this period.
 for(const w of s.wards)pay(w,s.town,w.cash-100,'controlled cooperative working-capital stress');
 advanceWorld(s,1);const e=check(s,money),r=e.totals;
 assert.equal(r.rawLots,8);assert.equal(r.physicalProductionCapacityEquivalents,400);assert.equal(r.plannedPayroll,1600);assert.equal(r.actualTotalPayroll,0);assert.equal(r.productionPayrollGap,1600);assert.equal(r.pooledPaidWageEquivalents,0);
 assert.ok(r.food.paid>0);assert.equal(r.food.foodOutlayAbovePooledPay,r.food.paid);assert.ok(r.food.fulfilled>0);
});
test('missing or unreconciled saved evidence is not reconstructed into a fictitious paid-worker count',()=>{
 const s=startPrototype(1851);s.aggregateEmploymentReporting=true;
 const old=structuredClone(s);delete old.wards[0].finance;assert.equal(cooperativeEmploymentEvidence(old,0).status,'unavailable');assert.equal(census(old).employment.settlementStatus,'unavailable');assert.equal(census(old).employment.totals,null);
 const noActors=structuredClone(s);delete noActors.wards[0].production.last.workers;assert.equal(cooperativeEmploymentEvidence(noActors,0).status,'unavailable');assert.equal(census(noActors).employment.totals,null);
 const wrong=structuredClone(s);wrong.wards[0].production.last.aggregateWages++;assert.equal(cooperativeEmploymentEvidence(wrong,0).status,'unreconciled');assert.equal(census(wrong).employment.totals,null);assert.equal(census(wrong).employment.settlementStatus,'unreconciled');
});
