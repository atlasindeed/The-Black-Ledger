import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actPublicDesk,census} from './game.mjs';
import {publicDeskView} from './public-desk.mjs';
import {clockUnits} from './clock.mjs';
import {save,load} from './save.mjs';import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const run=(s,list)=>list.forEach(c=>act(s,c));
const desk=s=>s.people[s.government.publicDesk.clerk];
const arrived=()=>{const s=start();run(s,['sleep 8h','go reading-room']);return s;};
test('actual opening clerk leaves real home through shared travel clock, works one service reservation concurrently with visitor',()=>{
 const s=start(),p=s.people[0],q=desk(s),money=census(s).money,home=q.homeWard,roof=q.residence;
 assert.equal(q.name,'Forest Dye');assert.equal(q.civicJob,'clerk');assert.equal(q.locationWard,home);assert.equal(home,6);assert.equal(q.lastCommute,undefined);assert.ok(!q.rep);
 assert.doesNotMatch(publicDeskView(s,p),/Forest Dye/);assert.throws(()=>act(s,'consultdesk education'),/No actual available/);
 act(s,'sleep 6h');assert.equal(clockUnits(s),24);assert.equal(q.locationWard,home);assert.equal(q.schedule.current.action,'travel');
 act(s,'idle 1h');assert.equal(clockUnits(s),28);assert.notEqual(q.locationWard,home);
 act(s,'idle 1h');assert.equal(clockUnits(s),32);assert.equal(q.locationWard,0);assert.equal(q.homeWard,home);assert.equal(q.residence,roof);
 act(s,'go reading-room');assert.equal(p.locationWard,0);assert.equal(clockUnits(s),40);assert.match(publicDeskView(s,p),/Available now: Forest Dye/);
 const qCash=q.cash,pCash=p.cash,attendance=q.schedule.work['civic:clerk'],petitions=s.government.petitions.length;
 const r=act(s,'consultdesk education');assert.equal(clockUnits(s),44);assert.equal(r.clerk,q.id);assert.equal(r.topic,'education');assert.equal(r.unit,44);assert.equal(q.schedule.work['civic:clerk'],attendance+.25);assert.equal(q.schedule.current.start,44);assert.equal(q.cash,qCash);assert.equal(p.cash,pCash);assert.equal(s.government.petitions.length,petitions);assert.equal(census(s).money,money);assert.equal(q.lastCommute,undefined);assert.ok(!q.rep);
});
test('real office availability requires actual local full remaining work slot, no remote or stale identity, no time/pay grant',()=>{
 const s=arrived(),p=s.people[0],q=desk(s),money=census(s).money;
 act(s,'idle 1u');const n=clockUnits(s);assert.throws(()=>act(s,'consultdesk works'),/No actual available/);assert.equal(clockUnits(s),n);assert.equal(p.publicDeskReceipts,undefined);assert.doesNotMatch(publicDeskView(s,p),/Available now: Forest Dye/);
 assert.throws(()=>act(s,'consultdesk criminal'),/Choose works/);assert.throws(()=>actPublicDesk(s,{...p},'consultdesk works'),/unavailable/);
 const t=arrived(),q2=desk(t);delete q2.civicJob;assert.throws(()=>act(t,'consultdesk relief'),/No actual available/);assert.equal(clockUnits(t),40);assert.equal(census(s).money,money);
});
test('actor-parameterized actual detailed NPC visitor uses identical four-unit shared desk work, no player record or relocation',()=>{
 const s=arrived(),q=desk(s),p=s.people[15],player=s.people[0],money=census(s).money,before=p.cash,att=q.schedule.work['civic:clerk'];
 assert.equal(p.locationWard,0);const r=actPublicDesk(s,p,'consultdesk relief');assert.equal(r.unit,44);assert.equal(r.clerk,q.id);assert.equal(q.schedule.work['civic:clerk'],att+.25);assert.equal(p.cash,before);assert.equal(s.playerId,player.id);assert.equal(player.publicDeskReceipts,undefined);assert.equal(census(s).money,money);
});
test('ordinary weekly settlement pays once from actual clerk attendance and preserves prior direct petition functionality',()=>{
 const s=arrived(),q=desk(s),p=s.people[0],money=census(s).money;act(s,'consultdesk works');act(s,'petition works');assert.equal(s.government.petitions.length,1);
 act(s,'next');const payroll=s.government.publicDesk.lastPayroll;
 assert.equal(payroll.person,q.id);assert.equal(payroll.source,'actual office attendance');assert.equal(payroll.attendanceBlocks,q.schedule.lastWeekWork['civic:clerk']);assert.equal(payroll.wage,Math.floor(8*Math.min(1,payroll.attendanceBlocks/10)));assert.equal(q.lastCommute,undefined);assert.equal(census(s).money,money);assert.equal(p.publicDeskReceipts.length,1);
});
test('ordinary terminal consultation and actual save/reload preserve recorded receipt and work reservation exactly',()=>{
 const s=arrived(),d=mkdtempSync(tmpdir()+'/desk-');try{
 save(s,d+'/s.json');assert.deepEqual(load(d+'/s.json'),s);act(s,'consultdesk works');
 const cli=spawnSync(process.execPath,['play.mjs',d+'/s.json'],{cwd:process.cwd(),input:'desk\nconsultdesk works\ndesk\nquit\n',encoding:'utf8',maxBuffer:12*1024*1024});
 assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/Forest Dye · works · received unit 44/);assert.deepEqual(load(d+'/s.json'),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
