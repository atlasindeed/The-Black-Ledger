import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actAssignment,census} from './game.mjs';
import {assignmentProjection,assignmentView} from './assignments.mjs';
import {known,venueFor} from './social.mjs';
import {clockUnits} from './clock.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {spawnSync} from 'node:child_process';
const replay=JSON.parse(readFileSync(new URL('assignment-established-day.json',import.meta.url),'utf8'));
const run=(s,list)=>list.forEach(c=>act(s,c));
function established(){const s=start();run(s,[...replay.prerequisites,...replay.day.slice(0,7)]);return s;}
test('actual named affected worker may independently seek ordinary support, retaining earlier genuine deferral and no payment or charge',()=>{
 const s=established(),p=s.people[0],q=s.people[1],n=clockUnits(s),money=census(s).money,cash=p.cash,otherCash=q.cash,heat=p.heat,record=p.record;
 assert.equal(n,638);assert.ok(known(p,q)&&known(q,p)&&venueFor(s,q)==='market'&&p.locationWard===q.locationWard);
 const r=act(s,'seekconcern 3 1');assert.equal(clockUnits(s),n+4);assert.equal(r.incident.status,'review deferred');assert.equal(r.incident.reviews.length,1);
 assert.deepEqual(r.incident.concernActions,[{kind:'support conversation',unit:642,contact:q.id,contactName:q.name,status:'heard concern',ward:3}]);
 assert.equal(p.cash,cash);assert.equal(q.cash,otherCash);assert.equal(p.heat,heat);assert.equal(p.record,record);assert.equal(census(s).money,money);
 assert.deepEqual(assignmentProjection(s,p).at(-1).incident.concernActions,r.incident.concernActions);assert.deepEqual(assignmentProjection(s,q),[]);
 assert.throws(()=>act(s,'closeconcern 3'),/already attended/);assert.equal(clockUnits(s),642);
});
test('unlearned or busy contact does not disclose facts, cost time or establish concern history',()=>{
 const s=established(),p=s.people[0],n=clockUnits(s);
 assert.throws(()=>act(s,'seekconcern 3 200'),/introduced|present/);
 assert.throws(()=>act(s,'seekconcern 3 13'),/available|present/);
 assert.throws(()=>act(s,'seekconcern 3'),/introduced/);
 assert.equal(clockUnits(s),n);assert.equal(p.dutyRecords.at(-1).incident.concernActions,undefined);
});
test('actual named worker may disengage voluntarily, preserving actual review and closing that concern only',()=>{
 const s=established(),p=s.people[0],n=clockUnits(s),money=census(s).money,cash=p.cash,heat=p.heat,record=p.record;
 const r=act(s,'closeconcern 3');assert.equal(clockUnits(s),n+2);assert.equal(r.incident.closedUnit,n+2);assert.equal(r.incident.status,'review deferred');assert.equal(r.incident.reviews.length,1);
 assert.match(assignmentView(s,p),/concern closed/);assert.throws(()=>act(s,'seekconcern 3 1'),/No open/);assert.throws(()=>act(s,'reviewduty 3 1'),/No unresolved/);
 assert.equal(p.cash,cash);assert.equal(p.heat,heat);assert.equal(p.record,record);assert.equal(census(s).money,money);assert.equal(clockUnits(s),n+2);
});
test('independently played detailed NPC can choose same concern closure, with own real record and clock',()=>{
 const s=start();run(s,['sleep 8h','idle 8h','go garden','meet 13','walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden']);
 const p=s.people[16],player=s.people[0],money=census(s).money;assert.equal(actAssignment(s,p,'askduty 13 shop-clerk').status,'offered');act(s,'sleep 12h');actAssignment(s,p,'dutyshift 1');
 const before=p.cash,n=clockUnits(s);const r=actAssignment(s,p,'closeconcern 1');assert.equal(r.incident.closedUnit,n+2);assert.equal(p.cash,before);assert.equal(s.playerId,player.id);assert.deepEqual(assignmentProjection(s,player),[]);assert.equal(census(s).money,money);
});
test('actual terminal and save/reload reproduce ordinary support chronology',()=>{
 const s=established(),folder=mkdtempSync(tmpdir()+'/concern-');try{
 save(s,folder+'/s.json');const t=load(folder+'/s.json');assert.deepEqual(t,s);
 act(s,'seekconcern 3 1');const cli=spawnSync(process.execPath,['play.mjs',folder+'/s.json'],{cwd:process.cwd(),input:'seekconcern 3 1\nassignments\nquit\n',encoding:'utf8',maxBuffer:12*1024*1024});
 assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/heard concern/);assert.deepEqual(load(folder+'/s.json'),s);
 }finally{rmSync(folder,{recursive:true,force:true});}
});
