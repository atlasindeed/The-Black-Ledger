import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {ownerFacilityActivity} from './facility-activity.mjs';import {industryView} from './industry.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('ordinary owner sees actual dated settlement, paid work and stock without mutation; outsider only sees original public notice',()=>{
 const s=startCampaign(1851),money=census(s).money;advanceWorld(s,2);
 const f=s.industry.facilities.find(f=>f.chain==='livestock'&&f.statement?.spent['industrial payroll']>0&&f.statement?.received.goods>0),p=s.people[f.owner],outsider=s.people.find(q=>q.id!==p.id&&!(f.shares[q.id]>0));assert.ok(f);
 const prior=structuredClone(s),a=ownerFacilityActivity(s,f,p);assert.equal(a.registration,'registered open');assert.equal(a.statement.week,s.week);assert.equal(a.statement.payroll,f.statement.spent['industrial payroll']);assert.equal(a.statement.tradeReceipts,f.statement.received.goods);assert.equal(a.lastRecordedPaidWork.week,s.week);assert.deepEqual(a.stock,f.stock);assert.match(industryView(s,String(f.id),p),/registered open.*last closed week/);assert.equal(ownerFacilityActivity(s,f,outsider),null);assert.doesNotMatch(industryView(s,String(f.id),outsider),/last closed week|trade receipts|paid work|inventory/);assert.deepEqual(s,prior);assert.equal(census(s).money,money);
 const dir=mkdtempSync(join(tmpdir(),'activity-'));try{save(s,join(dir,'s'));const t=load(join(dir,'s'));assert.deepEqual(t,s);assert.deepEqual(ownerFacilityActivity(t,t.industry.facilities[f.id],t.people[p.id]),a);advanceWorld(t,1);advanceWorld(s,1);assert.deepEqual(t,s);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('missing records are unknown, not invented dormancy; capital/escrow not earned receipt',()=>{
 const s=startCampaign(1851),f=s.industry.facilities.find(f=>f.chain==='livestock'),p=s.people[f.owner];delete f.statement;delete f.pending;s.industry.journal=[];for(const q of s.people)delete q.namedWageEvidence;
 let a=ownerFacilityActivity(s,f,p);assert.equal(a.registration,'registered open');assert.match(a.activity,/unknown/);assert.equal(a.lastRecordedTradeReceipt,null);assert.equal(a.lastRecordedPaidWork,null);assert.equal(a.lastRecordedOutput,null);
 f.statement={week:s.week,opening:1,closing:241,spent:{},received:{'industrial capital':240}};
 a=ownerFacilityActivity(s,f,p);assert.equal(a.statement.tradeReceipts,0);assert.equal(a.activity,'no paid work or trade receipts recorded');assert.equal(a.registration,'registered open');
 f.statement.received.other=10;a=ownerFacilityActivity(s,f,p);assert.equal(a.statement.unclassifiedReceipts,10);assert.match(a.activity,/uncertain/);
 f.closed=true;assert.equal(ownerFacilityActivity(s,f,p).registration,'closed');
});
test('ambiguous names cannot acquire another facility production record',()=>{
 const s=startCampaign(1851),f=s.industry.facilities.find(f=>f.chain==='livestock'),p=s.people[f.owner],g=s.industry.facilities.find(x=>x!==f&&x.chain===f.chain);g.name=f.name;
 s.industry.journal=[{week:s.week,kind:'abstract conversion',from:f.name,to:f.name,chain:f.chain,item:'milk',qty:3,actors:f.workers}];
 assert.equal(ownerFacilityActivity(s,f,p).lastRecordedOutput,null);
 s.industry.journal[0].facility=f.id;assert.equal(ownerFacilityActivity(s,f,p).lastRecordedOutput.quantity,3);
});
