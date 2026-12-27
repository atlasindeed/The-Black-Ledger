import test from 'node:test';import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {act,actIndustrialHiringOffer,actIndustrialExit,advanceWorld,census} from './game.mjs';
import {industrialOfferBudget,currentIndustrialHiringOffer} from './industrial-hiring-offer.mjs';
import {observeLawfulJobs,lawfulJobNotice} from './industry.mjs';
import {observeWardJob} from './ward-production.mjs';
import {localIndustrialOpportunity} from './industrial-application.mjs';
import {detail} from './lives.mjs';
import {industryPolicy} from './industry-definitions.mjs';
import {facilityWard} from './information.mjs';
import {releaseIndustryJob,employmentConflicts} from './employment.mjs';
import {forced,clockUnits,isOccupied,UNITS_PER_WEEK} from './action-time.mjs';
import {contractedWage} from './wage-contract.mjs';
import {industrialEarnedExitPreview} from './industrial-wage-claims.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const run=(s,line)=>{for(let i=0;i<12;i++){if(forced(s.people[s.playerId])){act(s,'sleep 8h');continue;}const q=act(s,line);if(!q?.forcedRest&&!q?.travelOnly)return q;}throw Error('interrupted '+line);};
test('actual trading receipts support a named timed vacancy offer, paid contractual wage and earned exit',()=>{
 const s=startIntegratedExperimental(1851,['industrial-applications','industrial-wage-offers']);advanceWorld(s,1);const p=s.people[s.playerId],money=census(s).money;
 // Controlled real vacancy, leaving existing earned payroll and stock intact.
 const found=s.industry.facilities.find(f=>{const o=s.people[f.owner];if(!f.workers.length||o.locationWard!==facilityWard(f)||industryPolicy(f).rate!==6||forced({...o,schedule:o.schedule?{...o.schedule}:undefined})||isOccupied(o,s.clock.units))return false;const t=structuredClone(s),q=t.industry.facilities[f.id];releaseIndustryJob(t,t.people[q.workers.at(-1)]);return industrialOfferBudget(t,q,7)?.affordable;});assert.ok(found);
 const f=found,o=s.people[f.owner];releaseIndustryJob(s,s.people[f.workers.at(-1)]);assert(industrialOfferBudget(s,f,7)?.affordable);
 const negative=structuredClone(s),nf=negative.industry.facilities[f.id];nf.statement.received={'authorized working capital':Object.values(nf.statement.received).reduce((n,v)=>n+v,0)};assert.equal(industrialOfferBudget(negative,nf,7).affordable,false);
 const before=s.clock.units,offer=actIndustrialHiringOffer(s,o,'postindustrialwage '+f.id+' 7');assert.equal(offer.status,'posted');assert.equal(s.clock.units-before,4);assert.equal(lawfulJobNotice(s,f).rate,7);
 while(p.locationWard!==facilityWard(f))run(s,'walk '+facilityWard(f));
 const noNotice=s.clock.units;assert.throws(()=>act(s,'lawfulapply '+f.id),/actual local funded/);assert.equal(s.clock.units,noNotice);
 observeLawfulJobs(s,p);const r=run(s,'lawfulapply '+f.id);assert.equal(r.status,'accepted');assert.equal(r.rate,7);assert.equal(p.industryJob,f.id);assert.equal(currentIndustrialHiringOffer(s,f),null);
 const term=f.wageContracts[p.id].terms[0];assert.equal(term.fullWeek,7);assert.equal(term.effectiveSettlementWeek,term.approvedWeek+2);assert.equal(contractedWage(f,p.id,term.approvedWeek+1,6),6);assert.equal(contractedWage(f,p.id,term.effectiveSettlementWeek,6),7);
 const d=mkdtempSync(join(tmpdir(),'industrial-hire-proof-'));try{
  const path=join(d,'save');save(s,path);const t=load(path);assert.deepEqual(t,s);advanceWorld(s,2);advanceWorld(t,2);assert.deepEqual(t,s);assert.equal(p.lastLawfulPay?.facility,f.id);assert.equal(p.lastLawfulPay.amount,7);assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);
  // One actual further full workweek before settlement; voluntary exit records the offered rate, not the base.
  const at=(s.week-1)*UNITS_PER_WEEK+452;advanceWorld(s,(at-clockUnits(s))/UNITS_PER_WEEK);
  const preview=industrialEarnedExitPreview(s,p,f);assert.ok(preview);assert.equal(preview.rate,7);assert.equal(preview.amount,7);
  const exit=actIndustrialExit(s,p,'industryresign');assert.equal(exit.earnedWages,7);assert.equal(p.industryJob,undefined);assert.equal(f.wageContracts[p.id].closedWeek,s.week);assert.equal(census(s).money,money);
  const boundary=s.week*UNITS_PER_WEEK;advanceWorld(s,(boundary-clockUnits(s))/UNITS_PER_WEEK);const claim=f.formerWageClaims.find(c=>c.person===p.id&&c.rate===7);assert.equal(claim.paid,7);assert.equal(census(s).money,money);
 }finally{rmSync(d,{recursive:true,force:true});}
});


test('a real zero opening settlement does not turn a newly accepted six-penny cooperative job into a two-penny wage opportunity',()=>{
 const s=startIntegratedExperimental(1851,['industrial-applications','industrial-wage-offers']),p=s.people[0],money=census(s).money;
 const at=UNITS_PER_WEEK-100;advanceWorld(s,(at-clockUnits(s))/UNITS_PER_WEEK);
 while(p.locationWard!==3)run(s,'walk 3');
 assert.equal(observeWardJob(s,p).rate,6);assert.equal(run(s,'wardapply 3').wage,6);
 run(s,'next');assert.equal(p.wardJob.since,1);assert.deepEqual(p.lastWardPay,{week:2,ward:3,amount:0,units:0,fullWage:6});
 while(p.locationWard!==3)run(s,'walk 3');
 const f=s.industry.facilities.find(f=>f.name==='Market Ward Carriers');if(f.workers.length===f.capacityWorkers)releaseIndustryJob(s,s.people[f.workers.at(-1)]);
 s.playerId=1;detail(s.people[1]);
 const legacy=structuredClone(s);legacy.ordinaryIndustrialWageOffers=false;
 assert.equal(localIndustrialOpportunity(legacy,legacy.people[p.id]).rate,2);
 assert.equal(localIndustrialOpportunity(s,p),null);
 assert.equal(p.wardJob.wage,6);assert.equal(p.lastWardPay.amount,0);assert.equal(census(s).money,money);
});
