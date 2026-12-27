import test from 'node:test';
import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {act,actIndustrialApplication,advanceWorld,census} from './game.mjs';
import {observeWardJob} from './ward-production.mjs';
import {observeLawfulJobs,releaseIndustryJob} from './industry.mjs';
import {facilityWard} from './information.mjs';
import {employmentRecords,employmentConflicts} from './employment.mjs';
import {clockUnits,timeOf,forced} from './action-time.mjs';
import {detail} from './lives.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {save,load} from './save.mjs';
function available(s){let p=s.people[s.playerId];for(let n=0;n<10&&forced(p);n++)act(s,'sleep 8h');}
function run(s,line){for(let n=0;n<12;n++){available(s);const r=act(s,line);if(!r?.forcedRest&&!r?.travelOnly)return r;}throw Error('interrupted '+line);}
test('actual earlier cooperative work and application use identical actor-neutral time; vacancy is observed, not granted',()=>{
 const s=startIntegratedExperimental(1851,['industrial-applications']),p=s.people[0],money=census(s).money;
 const f=s.industry.facilities.find(q=>q.name==='Guild Grain Mill'),ward=facilityWard(f);
 // Controlled vacancy, no invented stock, pay, labor or attendance.
 releaseIndustryJob(s,s.people[f.workers.at(-1)]);
 while(p.locationWard!==ward)run(s,'walk '+ward);
 observeWardJob(s,p);run(s,'wardapply '+ward);
 const t=timeOf(clockUnits(s));if(t.dayUnit<32)run(s,'idle '+(32-t.dayUnit)*15+'m');
 run(s,'wardwork');run(s,'wardwork');assert.equal(p.wardWorkEarned.units,32);
 const earned=s.wards[ward].earnedDuty.claims.find(c=>c.person===p.id&&c.earnedWeek===s.week);assert.equal(earned.amount,1);assert.equal(earned.paid,0);
 available(s);const prior=structuredClone(p.wardWorkEarned),before=s.clock.units,cash=p.cash;
 assert.throws(()=>act(s,'lawfulapply '+f.id),/current|actual local funded/);
 assert.equal(s.clock.units,before);
 observeLawfulJobs(s,p);
 const twin=structuredClone(s);twin.playerId=1;detail(twin.people[1]);const q=twin.people[p.id];
 const a=run(s,'lawfulapply '+f.id),b=actIndustrialApplication(twin,q,'lawfulapply '+f.id);
 assert.equal(a.status,'accepted');assert.equal(b.status,'accepted');
 assert.equal(s.clock.units,before+4);assert.equal(twin.clock.units,s.clock.units);
 assert.equal(p.cash,cash);assert.equal(p.industryJob,f.id);assert.equal(q.industryJob,f.id);
 assert.deepEqual(p.wardWorkEarned,prior);assert.deepEqual(q.wardWorkEarned,prior);
 assert.deepEqual(p.wardResigned,q.wardResigned);assert.equal(p.wardJob,undefined);assert.equal(q.wardJob,undefined);
 assert.deepEqual(employmentConflicts(s),[]);assert.equal(census(s).money,money);
 const d=mkdtempSync(join(tmpdir(),'industrial-test-'));try{const path=join(d,'s');save(s,path);const restored=load(path);assert.deepEqual(restored,s);advanceWorld(restored,1);advanceWorld(s,1);assert.deepEqual(restored,s);assert.equal(census(s).money,money);assert.equal(p.lastWardPay?.amount,1);assert.equal(p.lastLawfulPay.facility,f.id);assert.ok(p.lastLawfulPay.amount>0);const settled=s.wards[ward].earnedDuty.claims.find(c=>c.person===p.id&&c.earnedWeek===earned.earnedWeek);assert.equal(settled.paid,1);}finally{rmSync(d,{recursive:true,force:true});}
});

import {startCampaign} from './campaign-start.mjs';
import {readFileSync} from 'node:fs';
test('authored higher funded industrial wage attracts an independently choosing cooperative worker',()=>{
 const definition=JSON.parse(readFileSync(new URL('./industry-paper-family-example.json',import.meta.url),'utf8'));
 definition.wageRate=8;definition.nodes.find(n=>n.kind==='processor').ward=2;
 const s=startCampaign(1851,{extraIndustries:[definition],appointmentExitAutonomy:true,ordinaryOpportunityPolicy:true}),p=s.people[0],money=census(s).money;
 s.ordinaryIndustrialApplications=true;s.ordinaryNetAppointmentChoice=true;s.cooperativeEarnedDutyClaims=true;
 observeWardJob(s,p);run(s,'wardapply 2');run(s,'sleep 7h');run(s,'wardwork');run(s,'next');
 assert.equal(p.lastWardPay.amount,6);assert.ok(p.cash<16||p.hungry);assert.equal(p.wardJob.ward,2);
 const f=s.industry.facilities.find(q=>q.chain===definition.id&&q.stageKind==='processor');assert.equal(f.wageRate,8);assert.equal(facilityWard(f),2);
 // Controlled vacancy(s) at an existing fully funded authored employer;
 // actual prior cooperative pay and independent preference are not altered.
 for(const id of f.workers.slice(-2))releaseIndustryJob(s,s.people[id]);
 s.playerId=1;detail(s.people[1]);
 advanceWorld(s,1);
 const result=p.lastIndustrialApplication;assert.ok(result,JSON.stringify(p.lastAppointmentDecision));assert.equal(result.status,'accepted');assert.equal(result.facility,f.id);assert.equal(result.rate,8);assert.equal(result.fromWard,2);assert.equal(result.unit-result.start,4);assert.equal(p.industryJob,f.id);assert.equal(p.wardJob,undefined);assert.deepEqual(employmentConflicts(s),[]);assert.equal(census(s).money,money);
 advanceWorld(s,1);assert.equal(p.lastLawfulPay.facility,f.id);assert.ok(p.lastLawfulPay.amount>0&&p.lastLawfulPay.amount<=8);assert.equal(census(s).money,money);
});
