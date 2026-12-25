import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actAssignment,census} from './game.mjs';
import {assignmentProjection,assignmentRoleCatalog} from './assignments.mjs';
import {clockUnits,calendar} from './clock.mjs';
import {known,venueFor} from './social.mjs';
import {save,load} from './save.mjs';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';
const replays=JSON.parse(readFileSync(new URL('assignment-role-replays.json',import.meta.url),'utf8'));
const visual=JSON.parse(readFileSync(new URL('visual-role-replays.json',import.meta.url),'utf8'));
const run=(s,c)=>c.forEach(a=>act(s,a));
for(const r of replays.cases)test('actual reusable role: '+r.name+' ordinary 96-unit home day, money and generic scene disclosure',()=>{
 const s=start(replays.seed),p=s.people[0],total=census(s).money,x=r.expected;assert.equal(p.cash,6);assert.equal(assignmentProjection(s,p).length,0);
 run(s,r.prerequisites);assert.equal(clockUnits(s),x.startUnit);assert.equal(calendar(s).hour,6);assert.equal(p.cash,x.startCash);assert.equal(p.residence.kind,x.startRoom);assert.ok(known(p,s.people[r.employer]));
 for(const c of r.day){
  if(c.startsWith('dutyshift ')){
   const rec=p.dutyRecords.find(y=>y.id===Number(c.split(' ')[1])),b=s.firms[rec.firm],stock=structuredClone(b.stock),money=b.cash,before=p.cash,u=clockUnits(s);
   act(s,c);assert.equal(rec.status,'completed');assert.equal(clockUnits(s),u+16);assert.deepEqual(b.stock,stock,'ordinary role does not implement any goods transaction');assert.equal(b.cash,money-rec.wage);assert.equal(p.cash,before+rec.workerNet);
  }else act(s,c);
 }
 const rec=p.dutyRecords.find(y=>y.id===r.assignment),projection=assignmentProjection(s,p),v=projection.find(y=>y.id===r.assignment);
 assert.equal(rec.status,'completed');assert.equal(rec.role,r.role);assert.equal(rec.wage,x.wage);assert.equal(v.sceneArchetype,r.expectedScene);assert.equal(rec.incident?.status,x.review);assert.equal(clockUnits(s),x.endUnit);assert.equal(x.endUnit-x.startUnit,96);assert.equal(calendar(s).hour,6);
 assert.equal(p.cash,x.endCash);assert.equal(p.residence.kind,x.endRoom);assert.equal(p.locationWard,x.homeWard);assert.equal(p.homeWard,x.homeWard);assert.equal(census(s).money,total);
 assert.equal(p.school,x.school);if(r.school)assert.ok(s.events.some(e=>e[2].kind==='school'&&e[2].actors.includes(p.id)));
 assert.equal(projection.filter(y=>y.status==='declined').length,x.refused);
 for(const y of projection.filter(y=>y.status==='declined'||y.status==='unfunded'&&y.offeredUnit==null))assert.ok(!('sceneArchetype'in y)&&!('firmName'in y)&&!('ward'in y));
 assert.ok(!('employerOpening'in v)&&!('market'in v));
});
test('qualified office job requires actual existing schooling, role catalog contains no hidden market/employer directory',()=>{
 const s=start();const p=s.people[0];const before=replays.cases.find(r=>r.name==='office-bookkeeper-fresh').prerequisites;
 // Ordinary introduction to the same real individual, without education.
 run(s,['sleep 8h','idle 8h','go garden','meet 6','walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden']);
 assert.ok(known(p,s.people[6]));assert.equal(p.school,0);const n=clockUnits(s);assert.throws(()=>act(s,'askduty 6 office-bookkeeper'),/schooling/);assert.equal(clockUnits(s),n);assert.equal(p.dutyRecords,undefined);
 const roles=assignmentRoleCatalog();assert.ok(roles.some(r=>r.role==='office-bookkeeper'&&r.requiresSchool));assert.ok(roles.some(r=>r.role==='venue-attendant'));
 for(const a of roles)assert.deepEqual(Object.keys(a).sort(),['label','requiresSchool','role']);
 assert.ok(s.firms.every(b=>!['tavern','licensed tavern'].includes(b.market)),'licensed tavern job is a data gap, not a fabricated opening');
});
test('existing detailed NPC can take another ordinary role at same actual local employer, same time and wage; no player grant',()=>{
 const s=start(),p=s.people[0];const prefix=visual.cases.find(c=>c.role==='shop-clerk').commands;run(s,prefix.slice(0,prefix.indexOf('askduty 13 shop-clerk')));
 const q=s.people[13],olive=s.people[16],money=census(s).money;assert.ok(known(olive,q)&&olive.locationWard===q.locationWard);
 const r=actAssignment(s,olive,'askduty 13 goods-porter');assert.equal(r.status,'offered');assert.equal(r.sceneArchetype,'shop');act(s,'sleep 12h');assert.equal(olive.locationWard,r.ward);
 const before=olive.cash,t=clockUnits(s);actAssignment(s,olive,'dutyshift 1');assert.equal(clockUnits(s),t+16);assert.equal(olive.cash,before+r.wage);assert.equal(s.playerId,p.id);assert.equal(p.dutyRecords,undefined);assert.equal(census(s).money,money);
});
test('independent previously verified player UI fixtures retain exact actual completed/declined and money states with generalized role catalog',()=>{
 const expectedScene={'shop-clerk':'shop','workshop-steward':'workshop'};
 for(const c of visual.cases){const s=start(),money=census(s).money,p=s.people[0];run(s,c.commands);const r=p.dutyRecords.at(-1),v=assignmentProjection(s,p).at(-1);assert.equal(r.status,c.expected.status);assert.equal(p.cash,c.expected.cash);assert.equal(clockUnits(s),c.expected.unit);if(c.expected.home!=null)assert.equal(p.residence.kind,c.expected.home);assert.equal(census(s).money,money);
 if(r.status==='completed'){assert.equal(r.wage,c.expected.wage);assert.equal(v.sceneArchetype,expectedScene[c.role]);if(c.expected.review!=null)assert.equal(r.incident.status,c.expected.review);}else assert.ok(!('sceneArchetype'in v)&&!('firmName'in v));
 }
});
test('all five ordinary role paths execute through normal terminal and exact dawn save reload',()=>{
 const d=mkdtempSync(tmpdir()+'/role-replay-');try{for(const r of replays.cases){
  const s=start();run(s,r.prerequisites);const file=d+'/'+r.name+'.json';save(s,file);assert.deepEqual(load(file),s);run(s,r.day);
  const cli=spawnSync(process.execPath,['play.mjs',file],{cwd:process.cwd(),input:['dutyroles','assignments',...r.day,'assignments','quit',''].join('\n'),encoding:'utf8',maxBuffer:12*1024*1024});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/Office bookkeeper · basic schooling required/);assert.deepEqual(load(file),s);
 }}finally{rmSync(d,{recursive:true,force:true});}
});
