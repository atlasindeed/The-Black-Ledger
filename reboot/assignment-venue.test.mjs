import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {assignmentView} from './assignments.mjs';
import {known,venueFor} from './social.mjs';
import {clockUnits,calendar} from './clock.mjs';
import {save,load} from './save.mjs';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const beforeDay=['sleep 8h','idle 9h','go reading-room','meet 1','walk 1','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 11h','go reading-room','askduty 1 watch','walk 1','walk 2','sleep 2h'];
const day=['sleep 8h','walk 1','dutyshift 1','walk 2','rentroom','walk 3','buybread','eat','idle 2h','reviewduty 1','walk 2','sleep 3h'];
const run=(s,list)=>list.forEach(c=>act(s,c));
test('ordinary fresh playable contact with actual fictional venue proprietor, funded abstract assignment and full 96-unit day with groceries, independent review and return home',()=>{
 const s=start(),p=s.people[0],owner=s.people[1],b=s.firms[0],total=census(s).money;
 assert.equal(p.cash,6);assert.equal(owner.id,s.orgs[b.house].leader);assert.ok(!known(p,owner));assert.ok(!assignmentView(s,p).includes(owner.name));
 run(s,beforeDay);assert.equal(clockUnits(s)%96,0);assert.ok(known(p,owner)&&known(owner,p));assert.equal(p.locationWard,p.homeWard);assert.equal(p.cash,6);
 const r=p.dutyRecords[0];assert.equal(r.employer,owner.id);assert.equal(r.firm,b.id);assert.equal(r.status,'offered');assert.equal(r.ward,1);
 const startDay=clockUnits(s),opening=b.cash;
 run(s,day.slice(0,2));assert.equal(p.locationWard,r.ward);assert.equal(clockUnits(s),startDay+36);
 act(s,'dutyshift 1');assert.equal(clockUnits(s),startDay+52);assert.equal(r.status,'completed');assert.equal(r.wage,12);assert.equal(b.cash,opening-12);
 assert.equal(p.cash,18);assert.equal(r.workerNet,12);assert.ok(r.consequence?.heatChange>0);assert.equal(r.consequence.recordChange,0);
 assert.ok(s.events.some(x=>x[2].kind==='workplace incident'&&x[2].actors.includes(owner.id)));
 run(s,day.slice(3,9));assert.equal(p.cash,7);assert.equal(p.residence.kind,'rented');assert.equal(p.lastMealDay,calendar(s).day);assert.equal(p.locationWard,3);assert.equal(venueFor(s,owner),'market');
 act(s,'reviewduty 1');assert.equal(r.incident.status,'acknowledged');assert.equal(p.cash,7);
 run(s,day.slice(10));assert.equal(clockUnits(s)-startDay,96);assert.equal(p.locationWard,p.homeWard);assert.equal(p.cash,7);assert.equal(census(s).money,total);assert.ok(p.schedule.lastDaySleep>0);
});
test('same normal terminal entry point and save reload exactly preserve fictional venue assignment and the full day',()=>{
 const dir=mkdtempSync(tmpdir()+'/venue-duty-');try{
 const s=start();run(s,[...beforeDay,...day]);const cli=spawnSync(process.execPath,['play.mjs',dir+'/cli.json'],{cwd:process.cwd(),input:['assignments',...beforeDay,'assignments',...day,'assignments','quit',''].join('\n'),encoding:'utf8',maxBuffer:12*1024*1024});
 assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/No records yet/);assert.match(cli.stdout,/Frontage watch · Nell Hart · Night Jar · East Docks · completed · 12d paid · acknowledged/);
 const loaded=load(dir+'/cli.json');assert.deepEqual(loaded,s);
 save(loaded,dir+'/again.json');assert.deepEqual(load(dir+'/again.json'),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('fictional venue cannot offer unlearned or unsupported roles, no forced/coercive interactions added',()=>{
 const s=start(),p=s.people[0],time=clockUnits(s);assert.throws(()=>act(s,'askduty 1 watch'),/introduced|unavailable/);assert.equal(clockUnits(s),time);assert.equal(p.dutyRecords,undefined);
 run(s,beforeDay.slice(0,-4)); // before the first accepted offer, known proprietor physically present
 const now=clockUnits(s);assert.throws(()=>act(s,'askduty 1 shop-clerk'),/does not have/);assert.equal(clockUnits(s),now);assert.equal(p.dutyRecords,undefined);
});
