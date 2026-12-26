import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';
import {ordinaryInvestmentPreference} from './business-judgment.mjs';import {disposition} from './disposition.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('actual local lawful investors can decline despite a viable opportunity; accepting uses existing title and separate labor',()=>{
 const s=startCampaign(1851),money=census(s).money;s.ordinaryProprietorChoice=true;advanceWorld(s,2);
 const decisions=s.people.filter(p=>p.lastOrdinaryInvestmentDecision?.week===s.week);
 assert.ok(decisions.some(p=>!p.lastOrdinaryInvestmentDecision.invest));assert.ok(decisions.some(p=>p.lastOrdinaryInvestmentDecision.invest));
 for(const p of decisions){const q=p.lastOrdinaryInvestmentDecision;
  assert.ok(q.knownOpportunity&&q.projectedSurplus>0&&q.offer.ward===p.locationWard);
  assert.equal(q.offer.supplyWeek,s.week);assert.equal(q.offer.demandWeek,s.week-1);
  if(q.invest){const f=s.industry.facilities[q.facility];assert.equal(f.owner,p.id);assert.equal(f.shares[p.id],100);assert.ok(q.cash-q.offer.capital>=q.reserve);assert.equal(f.outlet.lastProprietorDecision.facility,f.id);assert.equal(f.workers.length,0);assert.equal(f.cash,q.offer.capital);assert.equal(q.personalAfter,q.cash-q.offer.capital);assert.equal(q.facilityAfter,q.offer.capital);}
  else assert.equal(q.facility,undefined);
 }
 const accepted=decisions.filter(p=>p.lastOrdinaryInvestmentDecision.invest);
 assert.ok(accepted.some(p=>p.wardJob));assert.ok(accepted.some(p=>p.age>=65));
 const first=accepted[0],quote=first.lastOrdinaryInvestmentDecision.offer;
 const snapshot=structuredClone(s);const stale=ordinaryInvestmentPreference(s,first,{...quote,demandWeek:s.week-2});assert.equal(stale.invest,false);assert.equal(stale.knownOpportunity,false);
 const remote=ordinaryInvestmentPreference(s,first,{...quote,ward:(quote.ward+1)%8});assert.equal(remote.invest,false);assert.deepEqual(s,snapshot);
 assert.equal(census(s).money,money);
 const dir=mkdtempSync(join(tmpdir(),'proprietor-choice-'));try{save(s,join(dir,'a'));const r=load(join(dir,'a'));assert.deepEqual(r,s);advanceWorld(s,2);advanceWorld(r,2);assert.deepEqual(r,s);assert.equal(census(s).money,money);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('the old default leaves no proprietor preference metadata',()=>{
 const s=startCampaign(1851);advanceWorld(s,2);assert.ok(s.industry.facilities.some(f=>f.outlet));assert.ok(s.people.every(p=>!p.lastOrdinaryInvestmentDecision));assert.ok(s.industry.facilities.every(f=>!f.outlet?.lastProprietorDecision));
});
test('on an actual current local quote, same shared advice distinguishes saving and diligent paid-work preference (trait-only counterfactual)',()=>{
 const original=startCampaign(1851);original.ordinaryProprietorChoice=true;advanceWorld(original,2);
 const actor=original.people.find(p=>p.lastOrdinaryInvestmentDecision?.invest&&(p.namedWageEvidence||[]).filter(x=>x.paid>0).length>=2);
 assert.ok(actor);const quote=actor.lastOrdinaryInvestmentDecision.offer,s=structuredClone(original),p=s.people[actor.id];
 // This does not execute a second investment or grant anything to the real
 // playthrough. Hold actual acquired quote constant and compare advice.
 p.cash=actor.lastOrdinaryInvestmentDecision.cash; const fixed=disposition(p);p.traits={...fixed.traits,greed:.5,pride:.5};p.tastes={...fixed.tastes,savings:.5};p.virtue='diligence';p.namedDividendEvidence=[];
 const before=structuredClone(s);const diligent=ordinaryInvestmentPreference(s,p,quote);assert.equal(diligent.reason,'prefer established paid work');assert.deepEqual(s,before);
 p.virtue=null;const willing=ordinaryInvestmentPreference(s,p,quote);assert.equal(willing.invest,true);
 p.traits={...fixed.traits,greed:.05,pride:.05};p.tastes={...fixed.tastes,savings:.95};const cautious=ordinaryInvestmentPreference(s,p,quote);assert.equal(cautious.reason,'prefer saving to uncertain new investment');
});
