import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {startIntegratedExperimental} from './prototype-profile.mjs';import {enableOrdinarySources} from './source-land.mjs';
import {advanceWorld,census} from './game.mjs';import {load,save} from './save.mjs';import {employmentConflicts,releaseIndustryJob} from './employment.mjs';
import {industrialOfferBudget,industrialSourceHiringEvidence} from './industrial-hiring-offer.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('actual paid local source receipts can fund a shared wage offer, not initial investment capital',()=>{
 const s=startCampaign(1851);enableOrdinarySources(s);s.ordinaryIndustrialWageOffers=true;s.ordinaryIndustrialApplications=true;advanceWorld(s,6);
 const c=s.industry.chains.find(c=>c.directSource&&s.industry.facilities[c.facilities[0]].statement?.received['local business inputs']>0);assert.ok(c);const f=s.industry.facilities[c.facilities[0]],money=census(s).money;
 if(f.workers.length===f.capacityWorkers)releaseIndustryJob(s,s.people[f.workers.at(-1)]);
 assert.equal(industrialOfferBudget(s,f,7),null);
 s.ordinaryIndustrialInputWageOffers=true;const b=industrialOfferBudget(s,f,7);assert.ok(b?.affordable);assert.equal(b.receipts,f.statement.received['local business inputs']);assert.equal(census(s).money,money);
 const x=structuredClone(s),q=x.industry.facilities[f.id];q.statement.received={'authorized working capital':Object.values(q.statement.received).reduce((n,v)=>n+v,0)};assert.equal(industrialOfferBudget(x,q,7).affordable,false);
});
test('actual funded source shortage motivates one independent hire; later ample stocks do not', {timeout:300000},()=>{
 const add=['coproduct-allocation','exterior-bid-review','municipal-tenure','route-restart','ward-household-wallets','reopening-evidence','municipal-budget-review','outlet-portfolio-review','industrial-applications','industrial-wage-offers','recorded-enterprise-obligations'];
 const off=startIntegratedExperimental(1851,add);advanceWorld(off,53);assert.equal(off.week,54);const money=census(off).money;
 const chain=off.industry.chains.find(c=>c.directSource?.land==='agriculture:7:01');const id=chain.facilities[0],f=off.industry.facilities[id];assert.equal(f.stock[chain.main],0);
 const on=structuredClone(off),g=on.industry.facilities[id];on.ordinaryIndustrialInputWageOffers=true;
 const e=industrialSourceHiringEvidence(on,g,7);assert.ok(e);assert.equal(e.ownSold,8);assert.equal(e.shortage,4);assert.equal(e.incrementalReceipts,28);
 advanceWorld(on,4);advanceWorld(off,4);const agrees=on.events.filter(x=>x[0]>=54&&x[2].kind==='industrial wage agreement'&&x[2].facility===id);
 assert.equal(agrees.length,1);const worker=on.people[agrees[0][2].actors[0]];assert.equal(worker.lastLawfulPay.amount,7);assert.equal(worker.industryJob,id);
 const c=on.industry.chains.find(c=>c.id===chain.id);assert.ok(c.delivered>chain.delivered);assert.equal(c.created,c.delivered+(g.stock[c.main]||0));assert.equal(census(on).money,money);assert.equal(census(off).money,money);assert.deepEqual(employmentConflicts(on),[]);
 const dir=mkdtempSync(join(tmpdir(),'source-contract-'));try{const p=join(dir,'save');save(on,p);const r=load(p);assert.deepEqual(r,on);advanceWorld(r,1);advanceWorld(on,1);assert.deepEqual(r,on);}finally{rmSync(dir,{recursive:true,force:true});}
 advanceWorld(off,7);const ample=structuredClone(off),af=ample.industry.facilities[id];ample.ordinaryIndustrialInputWageOffers=true;assert.ok(industrialOfferBudget(ample,af,7)?.affordable);assert.equal(industrialSourceHiringEvidence(ample,af,7),null);
});
