import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actAssignment,advanceWorld,census} from './game.mjs';
import {assignmentProjection,assignmentView} from './assignments.mjs';
import {clockUnits,calendar} from './clock.mjs';
import {known,venueFor} from './social.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';import {spawnSync} from 'node:child_process';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const fixture=JSON.parse(readFileSync(new URL('assignment-supplement-replay.json',import.meta.url),'utf8'));
const run=(s,cs)=>cs.forEach(c=>act(s,c));
const standing=()=>{const s=start();run(s,fixture.standingPrerequisites);return s;};
const atWeekend=()=>{const s=standing();run(s,[...fixture.toOffer,...fixture.weekdayArrival]);assert.throws(()=>act(s,fixture.weekdayRejected),/off-duty weekend/);run(s,fixture.toWeekend);return s;};
test('fresh actual player takes standing firm post, attends ordinary week, acquires distinct lawful offer, weekday rejected, real weekend pay no standing attendance credit',()=>{
 const s=standing(),p=s.people[0],x=fixture.expected,money=census(s).money;assert.equal(p.job,x.standingFirm);assert.equal(p.schedule.lastWeekWork[String(x.standingFirm)],x.standingRoutineWeekWork);
 run(s,fixture.toOffer);const rec=p.dutyRecords[0];assert.equal(rec.contractKind,'supplemental');assert.equal(rec.standingFirm,x.standingFirm);assert.equal(rec.firm,x.supplementFirm);assert.equal(rec.status,'offered');assert.notEqual(s.firms[x.standingFirm].owner,s.firms[x.supplementFirm].owner);
 assert.equal(rec.expiresUnit,(Math.floor(rec.offeredUnit/672)+1)*672);
 run(s,fixture.weekdayArrival);const t=clockUnits(s),cash=p.cash;assert.equal(t,x.weekdayUnit);assert.throws(()=>act(s,fixture.weekdayRejected),/off-duty weekend/);assert.equal(clockUnits(s),t);assert.equal(p.cash,cash);assert.equal(rec.status,'offered');
 run(s,fixture.toWeekend);assert.equal(clockUnits(s),x.weekendUnit);assert.equal(calendar(s).weekday,6);assert.equal(p.cash,x.cashBefore);
 const work=structuredClone(p.schedule.work),daily=p.schedule.workDayUnits,b=s.firms[x.supplementFirm],opening=b.cash,standingCash=s.firms[x.standingFirm].cash;
 act(s,fixture.weekendShift);assert.equal(clockUnits(s),x.endUnit);assert.equal(rec.status,'completed');assert.equal(rec.wage,x.wage);assert.equal(p.cash,x.cashAfter);assert.equal(b.cash,opening-x.wage);assert.equal(s.firms[x.standingFirm].cash,standingCash);assert.equal(p.job,x.standingFirm);assert.deepEqual(p.schedule.work,work);assert.equal(p.schedule.workDayUnits,daily);assert.equal(p.schedule.last.action,'supplemental work');assert.equal(p.schedule.last.firm,x.supplementFirm);assert.equal(census(s).money,money);
 // Existing standing salary policy remains untouched; this actual casual
 // attendance must not manufacture standing productivity/service credit.
 assert.ok(!p.schedule.work[String(x.supplementFirm)]);assert.match(assignmentView(s,p),/supplemental weekend/);
});
test('actual detailed standing fictional venue worker can independently take lawful side role, keeps genuine nonzero standing attendance and same clock',()=>{
 const s=start(),money=census(s).money;advanceWorld(s,4);const p=s.people[16],q=s.people[13],player=s.people[0];
 assert.equal(p.job,7);assert.ok(s.firms[p.job].house);assert.ok(known(p,q));
 for(let i=0;i<5;i++)act(s,'sleep 96u');act(s,'sleep 44u');assert.equal(calendar(s).weekday,6);assert.ok(p.locationWard===q.locationWard&&venueFor(s,q)==='garden');
 const rec=actAssignment(s,p,'asksupplement 13 shop-clerk');assert.equal(rec.status,'offered');assert.equal(rec.contractKind,'supplemental');assert.equal(rec.standingFirm,7);assert.equal(rec.firm,12);
 act(s,'sleep 88u');assert.equal(calendar(s).weekday,7);assert.equal(p.locationWard,3);
 const pre=structuredClone(p.schedule.work),daily=p.schedule.workDayUnits,b=s.firms[12],cash=p.cash,t=clockUnits(s),opening=b.cash;assert.ok(pre['7']>0);
 actAssignment(s,p,'dutyshift 1');assert.equal(clockUnits(s),t+16);assert.equal(rec.status,'completed');assert.equal(p.cash,cash+rec.wage);assert.equal(b.cash,opening-rec.wage);assert.deepEqual(p.schedule.work,pre);assert.equal(p.schedule.workDayUnits,daily);assert.equal(p.schedule.last.action,'supplemental work');assert.equal(p.job,7);assert.equal(s.playerId,player.id);assert.equal(census(s).money,money);
});
test('supplement requires actual standing post and different lawful known employer; ordinary assignment noPost unchanged',()=>{
 const s=standing(),p=s.people[0];run(s,fixture.toOffer.slice(0,-1));let t=clockUnits(s);
 assert.ok(venueFor(s,s.people[13])==='market'&&known(p,s.people[13]));
 assert.throws(()=>act(s,'asksupplement 13 shop-clerk'),/different lawful employer/);assert.equal(clockUnits(s),t);
 assert.throws(()=>act(s,'askduty 14 school-assistant'),/standing post/);assert.equal(clockUnits(s),t);assert.equal(p.dutyRecords,undefined);
 const u=start();run(u,['sleep 8h','idle 8h','go garden','meet 14','walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden']);t=clockUnits(u);
 assert.throws(()=>act(u,'asksupplement 14 school-assistant'),/standing ordinary firm post/);assert.equal(clockUnits(u),t);
 const v=start();run(v,['sleep 8h','idle 9h','go reading-room','meet 1','walk 1','walk 2','sleep 8h','walk 3','work 12','work 12','apply 12','walk 2','sleep 8h','idle 16h','sleep 8h','idle 13h','go reading-room']);t=clockUnits(v);
 assert.ok(known(v.people[0],v.people[1])&&venueFor(v,v.people[1])==='reading-room');assert.throws(()=>act(v,'asksupplement 1 tavern-staff'),/does not have/);assert.equal(clockUnits(v),t);assert.equal(v.people[0].dutyRecords,undefined);
});
test('unfunded or changed standing supplemental contract rejects without any attendance or cash grant',()=>{
 const s=atWeekend(),p=s.people[0],b=s.firms[13],t=clockUnits(s),money=census(s).money;pay(b,s.town,b.cash,'fixture unavailable pay');
 const work=structuredClone(p.schedule.work),cash=p.cash;assert.throws(()=>act(s,'dutyshift 1'),/fund/);assert.equal(clockUnits(s),t);assert.equal(p.cash,cash);assert.deepEqual(p.schedule.work,work);assert.equal(census(s).money,money);
 const u=atWeekend(),a=u.people[0],n=clockUnits(u),before=a.cash;a.job=null; // targeted standing-post loss fixture
 assert.throws(()=>act(u,'dutyshift 1'),/compatible standing/);assert.equal(clockUnits(u),n);assert.equal(a.cash,before);
});
test('normal terminal desk can reproduce voluntary standing weekend contract and exact save following expected weekday rejection',()=>{
 const s=standing(),d=mkdtempSync(tmpdir()+'/supplement-');try{
 run(s,[...fixture.toOffer,...fixture.weekdayArrival]);assert.throws(()=>act(s,fixture.weekdayRejected),/off-duty weekend/);save(s,d+'/s');assert.deepEqual(load(d+'/s'),s);
 run(s,[...fixture.toWeekend,fixture.weekendShift]);const cli=spawnSync(process.execPath,['play.mjs',d+'/s'],{cwd:process.cwd(),input:['assignments',...fixture.toWeekend,fixture.weekendShift,'assignments','quit',''].join('\n'),encoding:'utf8',maxBuffer:12*1024*1024});
 assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/School assistant \(supplemental weekend\).*completed.*15d paid/);assert.deepEqual(load(d+'/s'),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
