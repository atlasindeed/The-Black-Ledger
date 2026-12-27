import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {act,actWardJob,census,advanceWorld} from './game.mjs';import {observeWardJob} from './ward-production.mjs';
import {pay} from './market.mjs';import {save,load} from './save.mjs';import {detail,death} from './lives.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {settleWardDutyClaims,outstandingWardDutyClaims,prepareWardDutyClaims} from './ward-duty-claims.mjs';import {cooperativeEmploymentEvidence} from './aggregate-employment-evidence.mjs';
function world(enable=true){const s=startCampaign(1851);if(enable)s.cooperativeEarnedDutyClaims=true;return s;}
function work(s,twoDays=false){const p=s.people[s.playerId],i=p.locationWard;observeWardJob(s,p);for(const cmd of ['wardapply '+i,'sleep 7h','wardwork','wardwork',...(twoDays?['sleep 16h','wardwork','wardwork']:[]),'wardresign']){const r=act(s,cmd);assert.ok(!r?.forcedRest&&!r?.travelOnly);}return {p,i};}
function funds(s,w,amount){if(w.cash>amount)pay(w,s.town,w.cash-amount,'fixture actual restricted ward cash');else if(w.cash<amount)pay(s.town,w,amount-w.cash,'fixture actual restored ward cash');}
function strip(s){const q=structuredClone(s);delete q.cooperativeEarnedDutyClaims;for(const w of q.wards)delete w.earnedDuty;return q;}
function reconcile(s,i,money){const w=s.wards[i],f=w.finance.last,p=w.production.last;assert.equal(census(s).money,money);assert.equal(f.closing,f.opening+f.netOperatingCash);assert.equal(f.netOperatingCash,f.exportReceipts+f.domesticReceipts-f.inputCosts-f.namedPayroll-f.aggregatePayroll-(f.earnedDutyPayroll??0));assert.equal(f.earnedDutyPayroll,p.earnedDutyPayroll);assert.equal(f.earnedDutyBudgetApplied,p.earnedDutyBudgetApplied);assert.equal(f.earnedDutyPayroll,w.earnedDuty?.last?.extraPaid||undefined);}
test('ordinary full funding credits existing paid named duty exactly once; identical gameplay apart from the claims ledger',()=>{
 const s=world(),b=world(false),money=census(s).money,{p,i}=work(s);work(b);
 assert.equal(p.wardWorkEarned.units,32);assert.equal(outstandingWardDutyClaims(s.wards[i]),1);
 act(s,'next');act(b,'next');assert.deepEqual(strip(s),b);reconcile(s,i,money);
 const c=s.wards[i].earnedDuty.claims[0];assert.equal(c.paid,1);assert.equal(c.ordinaryPaid,1);assert.equal(c.extraPaid,undefined);assert.equal(p.lastWardPay.amount,1);
 act(s,'next');act(b,'next');assert.deepEqual(strip(s),b);assert.equal(c.paid,1);
});
test('actually earned former duty survives zero output, partial payment and exact save/reload without new money or duplicate pay',t=>{
 const s=world(),money=census(s).money,{p,i}=work(s,true),w=s.wards[i];s.aggregateEmploymentReporting=true;assert.equal(p.wardWorkEarned.units,64);assert.equal(outstandingWardDutyClaims(w),2);
 funds(s,w,1);act(s,'next');reconcile(s,i,money);assert.equal(w.finance.last.rawLots,0);assert.equal(w.finance.last.earnedDutyPayroll,1);assert.equal(w.finance.last.earnedDutyBudgetApplied,0);
 assert.equal(w.earnedDuty.claims[0].paid,1);assert.equal(w.earnedDuty.last.outstanding,1);assert.equal(p.lastWardPay.amount,1);
 const report=cooperativeEmploymentEvidence(s,i);assert.equal(report.status,'settled');assert.equal(report.physicalProductionCapacityEquivalents,0);assert.equal(report.actualWardWageOutlay,1);assert.equal(report.earnedDutyPaidOutsideCurrentBudget,1);assert.equal(report.earnedDutyOutstanding,1);
 const dir=mkdtempSync(join(tmpdir(),'ward-claims-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const file=join(dir,'save');save(s,file);const a=load(file);assert.deepEqual(a,s);
 for(const q of [s,a]){funds(q,q.wards[i],1);act(q,'next');reconcile(q,i,money);assert.equal(q.wards[i].earnedDuty.claims[0].paid,2);assert.equal(q.wards[i].earnedDuty.last.outstanding,0);assert.equal(q.wards[i].finance.last.rawLots,0);assert.equal(q.wards[i].finance.last.earnedDutyPayroll,1);}
 assert.deepEqual(a,s);advanceWorld(s,1);advanceWorld(a,1);assert.deepEqual(s,a);assert.equal(w.earnedDuty.claims[0].paid,2);assert.equal(w.finance.totals.earnedDutyPayroll,2);
});
test('actual existing recorded midweek duty survives activation, a zero-cash employer retains an unpaid claim, no invented payment',()=>{
 const s=world(false),money=census(s).money,{p,i}=work(s),w=s.wards[i];assert.equal(w.earnedDuty,undefined);s.cooperativeEarnedDutyClaims=true;funds(s,w,0);act(s,'next');reconcile(s,i,money);assert.equal(w.earnedDuty.claims[0].amount,1);assert.equal(w.earnedDuty.claims[0].paid,0);assert.equal(w.earnedDuty.last.outstanding,1);assert.equal(w.finance.last.rawLots,0);assert.equal(p.lastWardPay,undefined);assert.equal(p.namedWageEvidence,undefined);
 funds(s,w,1);act(s,'next');reconcile(s,i,money);assert.equal(w.earnedDuty.claims[0].paid,1);assert.equal(w.earnedDuty.last.outstanding,0);
});
test('player and NPC shared activity record the same actual earned claim and duplicate/corrupt claims cannot debit cash',()=>{
 const a=world(),p=a.people[0],i=p.locationWard;observeWardJob(a,p);const b=structuredClone(a);b.playerId=1;detail(b.people[1]);const q=b.people[p.id];
 act(a,'wardapply '+i);actWardJob(b,q,'wardapply '+i);act(a,'sleep 7h');b.playerId=q.id;act(b,'sleep 7h');b.playerId=1;
 act(a,'wardwork');actWardJob(b,q,'wardwork');act(a,'wardwork');actWardJob(b,q,'wardwork');assert.deepEqual(a.wards[i].earnedDuty,b.wards[i].earnedDuty);
 const bad=structuredClone(a),w=bad.wards[i];w.earnedDuty.claims[0].amount++;const before=structuredClone(w);
 assert.throws(()=>settleWardDutyClaims(bad,i,0),/Invalid cooperative earned duty/);assert.deepEqual(w,before);
 const disabled=structuredClone(a);delete disabled.cooperativeEarnedDutyClaims;const unchanged=structuredClone(disabled.wards[i]);assert.throws(()=>prepareWardDutyClaims(disabled,i),/cannot silently revert/);assert.deepEqual(disabled.wards[i],unchanged);
 const dup=structuredClone(a),ww=dup.wards[i];ww.earnedDuty.claims.push({...ww.earnedDuty.claims[0]});const old=structuredClone(ww);assert.throws(()=>settleWardDutyClaims(dup,i,0),/Duplicate cooperative earned duty/);assert.deepEqual(ww,old);
});
test('actual pre-death earned claim follows existing settled estate recipient, never a dead wallet',()=>{
 const s=world(),money=census(s).money,{p,i}=work(s),w=s.wards[i];s.playerId=1;death(s,p,'controlled natural mortality fixture');const e=s.estateRegistry.find(x=>x.subject.id===p.id);assert.ok(e);assert.equal(s.people[p.id].cash,0);
 funds(s,w,1);advanceWorld(s,1);reconcile(s,i,money);const pmt=w.earnedDuty.last.payments[0];assert.equal(pmt.estate,e.id);assert.equal(pmt.recipient,e.settlement.recipient??'town');assert.equal(pmt.paid,1);assert.equal(s.people[p.id].cash,0);assert.equal(w.earnedDuty.last.outstanding,0);
});
