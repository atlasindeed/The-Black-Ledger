import test from 'node:test';import assert from 'node:assert/strict';
import{startIntegratedExperimental}from './prototype-profile.mjs';import{advanceWorld,census}from './game.mjs';import{employmentConflicts}from './employment.mjs';import{industrialOfferBudget,industrialStartupEvidence}from './industrial-hiring-offer.mjs';
import{save,load}from './save.mjs';import{mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';
const selections=['competitive-staple-network','competitive-exchange-network','coproduct-allocation','exterior-bid-review','municipal-tenure','route-restart','ward-household-wallets','reopening-evidence','municipal-budget-review','outlet-portfolio-review','multi-forward-orders','forward-order-templates','outlet-payroll-review','industrial-applications','industrial-wage-offers','industrial-input-wage-offers','recorded-enterprise-obligations'];
test('actual mature ordinary startup hires and upstream demand-funded replenishment', {timeout:240000},()=>{
 const s=startIntegratedExperimental(1853,selections),money=census(s).money;advanceWorld(s,104);
 const c=s.industry.chains.find(c=>c.id==='livestock'),f=c.network.processor.map(i=>s.industry.facilities[i]).find(f=>f.capacityWorkers===2);
 assert.equal(s.week,105);assert.equal(f.workers.length,0);assert.equal(f.cash,300);assert.equal(industrialOfferBudget(s,f,7).affordable,false);
 s.ordinaryIndustrialStartupOffers=true;advanceWorld(s,1);
 const quote=industrialStartupEvidence(s,f,7);assert.ok(quote);assert.equal(quote.recordedFilled,0);assert.equal(quote.recordedFunded,16);assert.equal(quote.lots,8);assert.equal(quote.capitalAtRisk,69);
 const negative=structuredClone(s),nf=negative.industry.facilities[f.id];nf.cash=quote.capitalAtRisk-1;assert.equal(industrialStartupEvidence(negative,nf,7),null);
 advanceWorld(s,5);
 assert.equal(f.startupTrial.worker,f.workers[0]);assert(f.weekly.length);const p=s.people[f.startupTrial.worker];assert.equal(p.industryJob,f.id);assert.equal(f.startupTrial.fullWeekWage,7);assert.equal(f.startupTrial.openingCash,300);
 const review=s.people[f.owner].lastStartupReview;assert.equal(review.home,review.location);assert.equal(review.ended-review.start,review.plannedTravel+4);assert.equal(review.posting,true);
 advanceWorld(s,21);
 const carrier=c.network.carrier.map(i=>s.industry.facilities[i]).find(f=>f.startupTrial?.stage==='carrier');assert.ok(carrier);
 assert.equal(carrier.startupTrial.lots,8);assert.equal(carrier.weekly.length,1);assert.equal(carrier.stock[c.raw],8);assert.equal(s.industry.ordinaryInputDemandNotices[c.id].filled,8);assert.equal(s.industry.ordinaryInputDemandNotices[c.id].unfilled,0);
 assert.equal(f.statement.received.goods,32);assert.equal(f.statement.spent['industrial payroll'],7);assert.equal(carrier.statement.received.goods,16);assert.equal(carrier.statement.spent.goods,8);assert.equal(carrier.statement.spent['industrial payroll'],7);
 const d=mkdtempSync(join(tmpdir(),'startup-proof-'));try{const path=join(d,'save');save(s,path);const r=load(path);advanceWorld(s,2);advanceWorld(r,2);assert.deepEqual(r,s);assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);}finally{rmSync(d,{recursive:true,force:true});}
});
