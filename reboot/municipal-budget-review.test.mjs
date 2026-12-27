import test from 'node:test';import assert from 'node:assert/strict';
import{startCampaign}from './campaign-start.mjs';import{act,advanceWorld,census}from './game.mjs';import{clockUnits}from './action-time.mjs';import{municipalBudgetEvidence,municipalRentBudgetProposal,validMunicipalRentBudgetAuthority}from './municipal-budget-review.mjs';import{reviewMunicipalRent}from './municipal-rent.mjs';import{save,load}from './save.mjs';import{mkdtempSync,rmSync}from 'node:fs';import{tmpdir}from 'node:os';import{join}from 'node:path';
function file(seed,weeks){const s=startCampaign(seed);advanceWorld(s,weeks);s.civicPolicyCharter=true;s.municipalBudgetCharter=true;
 act(s,'sleep 8h');act(s,'go reading-room');const e=municipalBudgetEvidence(s);assert.ok(e.needed&&e.eligibleRent>0);const r=act(s,'filepolicy municipal-rent-budget');assert.equal(r.caseId,1);assert.equal(s.government.rentPolicy,undefined);return s;}
test('real fiscal observations and independently named council defer; no automatic rent, tax or appropriation',()=>{
 const s=file(1851,8),e=municipalBudgetEvidence(s);assert.equal(e.deficit,e.serviceBurden-e.ordinaryReceipts);assert.equal(e.salaryPaid,s.government.publicSalaryLiability.paid);
 assert.throws(()=>act(s,'filepolicy municipal-rent-budget'));act(s,'readpolicy 1');assert.throws(()=>act(s,'reviewpolicy 1 approve'));
 advanceWorld(s,4);const c=s.government.civicPolicyDocket.cases[0];assert.equal(c.status,'deferred');assert.deepEqual(c.reviews.map(x=>x.vote),['approve','defer']);assert.ok(c.reviews.every(x=>x.unit-x.start===4&&x.budget.evidence.needed));assert.equal(s.government.rentPolicy,undefined);assert.equal(s.government.ordinaryPeriodTax,undefined);assert.equal(census(s).money,6033006);
 // Charter prevents an automatic second authority at an actual review date.
 const p=structuredClone(s),g=p.government;g.history.at(-1).treasury=0;reviewMunicipalRent(p,18512,0);assert.equal(g.rentPolicy,undefined);
});
test('naturally favorable named council authorizes a prospective finite existing rent assignment; actual accounting and authority replay',t=>{
 const s=file(1868,9);advanceWorld(s,3);const g=s.government,c=g.civicPolicyDocket.cases[0],p=g.rentPolicy;
 assert.equal(c.status,'approved');assert.deepEqual(p.approvedBy,[102,100]);assert.equal(p.since,12);assert.equal(p.effective,14);assert.equal(p.until,39);assert.equal(g.lastRentAppropriation,undefined);assert.ok(validMunicipalRentBudgetAuthority(s,p));
 const d=mkdtempSync(join(tmpdir(),'municipal-budget-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const f=join(d,'save');save(s,f);const a=load(f);assert.deepEqual(a,s);
 const bad=structuredClone(s);bad.government.civicPolicyDocket.cases[0].reviews[0].vote='defer';assert.equal(validMunicipalRentBudgetAuthority(bad,bad.government.rentPolicy),false);advanceWorld(bad,1);assert.equal(bad.government.lastRentAppropriation,undefined);assert.equal(census(bad).money,6033006);
 advanceWorld(s,1);advanceWorld(a,1);assert.deepEqual(s,a);const r=g.lastRentAppropriation;assert.equal(r.week,14);assert.equal(r.received,s.town.poolLedger.last.received.rent);assert.equal(r.amount,Math.floor(r.received/4));assert.ok(r.amount>0);assert.equal(g.poolLedger.last.received['municipal rent appropriation'],r.amount);assert.equal(s.town.poolLedger.last.spent['municipal rent appropriation'],r.amount);assert.equal(census(s).money,6033006);assert.equal(g.ordinaryPeriodTax,undefined);
 assert.equal(municipalRentBudgetProposal(s).valid,false);
});
test('default charter cannot file municipal rent budget and existing automatic path remains separate',()=>{const s=startCampaign(1851);s.civicPolicyCharter=true;assert.equal(municipalRentBudgetProposal(s).valid,false);assert.throws(()=>act(s,'filepolicy municipal-rent-budget'));assert.equal(s.government.rentPolicy,undefined);});
