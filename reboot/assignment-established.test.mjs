import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {assignmentProjection} from './assignments.mjs';
import {clockUnits,calendar} from './clock.mjs';
import {known,venueFor} from './social.mjs';
import {save,load} from './save.mjs';import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';
const replay=JSON.parse(readFileSync(new URL('assignment-established-day.json',import.meta.url),'utf8'));
const run=(s,list)=>list.forEach(c=>act(s,c));
test('established rented household wakes at 06:00, completes actual ordinary venue shift, independent shop proprietor defers generic concern, groceries, home, meal, sleep by next dawn',()=>{
 const s=start(replay.seed),p=s.people[0],owner=s.people[1],shop=s.people[13],total=census(s).money;assert.equal(p.cash,6);
 run(s,replay.prerequisites);const x=replay.expected;
 assert.equal(clockUnits(s),x.startUnit);assert.equal(calendar(s).hour,6);assert.equal(p.locationWard,p.homeWard);assert.equal(p.residence.kind,'rented');assert.equal(p.cash,x.startCash);
 assert.ok(known(p,owner)&&known(p,shop));assert.deepEqual(p.dutyRecords.map(r=>r.status),['completed','declined','offered']);
 const r=p.dutyRecords.at(-1);assert.equal(r.employer,x.employer);assert.equal(r.firm,s.firms[0].id);assert.equal(r.id,x.assignment);
 run(s,replay.day.slice(0,2));assert.equal(clockUnits(s),x.shiftStart);assert.equal(p.locationWard,x.workWard);
 const b=s.firms[r.firm],opening=b.cash;act(s,replay.day[2]);assert.equal(clockUnits(s),x.shiftEnd);assert.equal(r.wage,x.paidWage);assert.equal(p.cash,x.startCash+x.paidWage);assert.equal(b.cash,opening-x.paidWage);assert.ok(r.consequence?.heatChange>0);
 run(s,replay.day.slice(3,6));assert.equal(p.locationWard,x.reviewWard);assert.equal(shop.locationWard,x.reviewWard);assert.equal(venueFor(s,shop),'market');
 const before=p.cash,shopBefore=shop.cash;act(s,replay.day[6]);assert.equal(r.incident.reviewer,x.reviewer);assert.equal(r.incident.status,x.reviewResult);assert.equal(r.incident.reviewWard,x.reviewWard);assert.equal(p.cash,before);assert.equal(shop.cash,shopBefore);assert.ok(r.incident.reviewBasis.includes('observed public ward'));
 const projection=assignmentProjection(s,p),view=projection.at(-1);assert.equal(view.incident.reviewerName,shop.name);assert.ok(!('employerOpening'in view)&&!('employerClosing'in view)&&!('worker'in view));
 run(s,replay.day.slice(7));assert.equal(clockUnits(s),x.endUnit);assert.equal(x.endUnit-x.startUnit,96);assert.equal(calendar(s).hour,6);assert.equal(p.cash,x.endCash);assert.equal(p.locationWard,x.homeWard);assert.equal(p.residence.kind,'rented');assert.ok(p.lastMealDay>0);assert.ok(p.schedule.lastDaySleep>0);assert.equal(census(s).money,total);
 assert.ok(s.events.some(e=>e[2].kind==='lodging rent'&&e[2].cost===x.weeklyRent));
});
test('unknown, remote or unsupported independent reviewer cannot receive a review, actor records remain knowledge scoped',()=>{
 const s=start();run(s,replay.prerequisites);run(s,replay.day.slice(0,3));const t=clockUnits(s),p=s.people[0];
 assert.throws(()=>act(s,'reviewduty 3 13'),/introduced|present/);assert.equal(clockUnits(s),t);
 assert.throws(()=>act(s,'reviewduty 3 200'),/introduced|present/);assert.equal(clockUnits(s),t);
 assert.deepEqual(assignmentProjection(s,s.people[200]),[]);assert.equal(p.dutyRecords.at(-1).incident.status,'awaiting review');
});
test('established day works in actual terminal and resumes exactly from the genuine rented-home dawn save',()=>{
 const s=start(),d=mkdtempSync(tmpdir()+'/established-duty-');try{
 run(s,replay.prerequisites);save(s,d+'/dawn.json');const t=load(d+'/dawn.json');assert.deepEqual(t,s);
 run(s,replay.day);
 const cli=spawnSync(process.execPath,['play.mjs',d+'/dawn.json'],{cwd:process.cwd(),input:['assignments',...replay.day,'assignments','quit',''].join('\n'),encoding:'utf8',maxBuffer:12*1024*1024});assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);
 assert.match(cli.stdout,/Frontage watch · Nell Hart · Night Jar · East Docks · completed · 13d paid · review deferred · reviewed with Flora North/);assert.deepEqual(load(d+'/dawn.json'),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
