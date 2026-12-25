import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actAssignment,census} from './game.mjs';
import {assignmentProjection,assignmentView,assignmentRoleCatalog} from './assignments.mjs';
import {clockUnits,calendar} from './clock.mjs';
import {known,venueFor} from './social.mjs';
import {save,load} from './save.mjs';import {spawnSync} from 'node:child_process';import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';
const rps=JSON.parse(readFileSync(new URL('assignment-reception-replays.json',import.meta.url),'utf8'));
const established=JSON.parse(readFileSync(new URL('assignment-established-day.json',import.meta.url),'utf8'));
const run=(s,cs)=>cs.forEach(c=>act(s,c));
for(const r of rps.cases)test('actual ordinary non-transactional '+r.name+' 96-unit dawn-to-dawn with genuine adult proprietor and paid shift',()=>{
 const s=start(),p=s.people[0],total=census(s).money;assert.equal(p.cash,6);assert.equal(assignmentProjection(s,p).length,0);run(s,r.prerequisites);const x=r.expected;
 assert.equal(clockUnits(s),x.startUnit);assert.equal(calendar(s).hour,6);assert.equal(p.cash,x.startCash);assert.ok(p.age>=18);assert.ok(known(p,s.people[r.employer])&&s.people[r.employer].age>=18);
 for(const c of r.day){if(c.startsWith('dutyshift ')){const rec=p.dutyRecords.find(y=>y.id===r.assignment),b=s.firms[rec.firm],stock=structuredClone(b.stock),before=b.cash,t=clockUnits(s);act(s,c);assert.equal(clockUnits(s),t+16);assert.equal(b.cash,before-rec.wage);assert.deepEqual(b.stock,stock,'ordinary desk attendance never changes goods or services');}else act(s,c);}
 const rec=p.dutyRecords.find(y=>y.id===r.assignment),v=assignmentProjection(s,p).find(y=>y.id===r.assignment);assert.equal(clockUnits(s),x.endUnit);assert.equal(x.endUnit-x.startUnit,96);assert.equal(calendar(s).hour,6);assert.equal(rec.status,'completed');assert.equal(rec.wage,x.wage);assert.equal(v.sceneArchetype,'reception-room');assert.equal(rec.incident.status,x.review);assert.equal(p.cash,x.endCash);assert.equal(p.residence.kind,x.endRoom);assert.equal(p.locationWard,x.homeWard);assert.equal(census(s).money,total);
 assert.equal(p.dutyRecords.filter(y=>y.status==='declined').length,x.refused);for(const d of assignmentProjection(s,p).filter(y=>y.status==='declined'))assert.ok(!('firm'in d)&&!('sceneArchetype'in d)&&!('quotedWage'in d));
});
test('remote stale owner or closure cannot reveal changed facts; actual daytime arrival records only unavailable old workplace, no wage or time grant',()=>{
 const r=rps.cases[0];const seed=start(),p=seed.people[0];run(seed,r.prerequisites.slice(0,-3)); // known accepted offer at market (remote to recorded ward 2).
 const rec=p.dutyRecords[0];assert.equal(rec.status,'offered');assert.notEqual(p.locationWard,rec.ward);
 for(const kind of ['closure','owner']){
  const s=structuredClone(seed),a=s.people[0],d=a.dutyRecords[0],b=s.firms[d.firm],money=census(s).money;
  if(kind==='closure')b.closed=1;else b.owner=17; // targeted fixtures, not granted game progression.
  const before=clockUnits(s),view=assignmentProjection(s,a);assert.throws(()=>act(s,'dutyshift 1'),/Travel to the recorded workplace/);assert.equal(clockUnits(s),before);assert.deepEqual(assignmentProjection(s,a),view);assert.ok(!('arrivalCheck'in d));
  run(s,['walk 2','sleep 3h','sleep 6h','idle 2h']);assert.equal(a.locationWard,d.ward);const time=clockUnits(s),cash=a.cash,firmCash=b.cash;
  const observed=act(s,'dutyshift 1');assert.equal(observed.status,'withdrawn');assert.equal(clockUnits(s),time);assert.equal(a.cash,cash);assert.equal(b.cash,firmCash);assert.equal(census(s).money,money);
  const safe=assignmentProjection(s,a)[0];assert.equal(safe.employer,d.employer);assert.equal(safe.arrivalCheck.status,'recorded workplace unavailable');assert.ok(!('newOwner'in safe)&&!('actualWard'in safe.arrivalCheck));assert.equal(safe.wage,0);assert.ok(assignmentView(s,a).includes('withdrawn'));
 }
});
test('general independent review can actually recur with a separate known lawful local non-bakery proprietor, preserving the earlier real deferral',()=>{
 const s=start(),p=s.people[0],money=census(s).money;run(s,[...established.prerequisites,...established.day]);const rec=p.dutyRecords.at(-1);assert.equal(rec.incident.status,'review deferred');assert.equal(rec.incident.reviewer,13);
 run(s,['idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','walk 3','walk 4','walk 5','meet 14','idle 1u']);const q=s.people[14];assert.ok(known(p,q)&&q.locationWard===p.locationWard&&venueFor(s,q)==='garden');const before=p.cash,t=clockUnits(s),other=q.cash;
 act(s,'reviewduty 3 14');assert.equal(clockUnits(s),t+4);assert.equal(p.cash,before);assert.equal(q.cash,other);assert.equal(census(s).money,money);assert.equal(rec.incident.reviewer,14);assert.equal(rec.incident.status,'acknowledged');
 const hist=assignmentProjection(s,p).at(-1).incident.reviews;assert.equal(hist.length,2);assert.equal(hist[0].reviewer,13);assert.equal(hist[0].status,'review deferred');assert.equal(hist[1].reviewer,14);assert.equal(hist[1].reviewWard,5);
});
test('reception role public catalog is generic and does not expose actual venue tags; unknown and underage actors cannot obtain an offer',()=>{
 const catalog=assignmentRoleCatalog();assert.ok(catalog.some(r=>r.role==='venue-reception'));assert.ok(catalog.some(r=>r.role==='venue-desk-clerk'));
 assert.ok(catalog.every(r=>Object.keys(r).sort().join()==='label,requiresSchool,role'));
 const s=start(),p=s.people[0],now=clockUnits(s);assert.throws(()=>act(s,'askduty 2 venue-reception'),/introduced|unavailable/);assert.equal(clockUnits(s),now);assert.equal(p.dutyRecords,undefined);const child=s.people.find(q=>q.age<18&&!q.dead&&!q.departed);assert.ok(child);assert.throws(()=>actAssignment(s,child,'askduty 2 venue-reception'),/unavailable/);assert.equal(clockUnits(s),now);assert.equal(child.dutyRecords,undefined);
});
test('both new actual ordinary reception/desk role paths work through normal terminal and resume exact at dawn',()=>{
 const d=mkdtempSync(tmpdir()+'/reception-');try{for(const r of rps.cases){const s=start();run(s,r.prerequisites);const file=d+'/'+r.name;save(s,file);assert.deepEqual(load(file),s);run(s,r.day);const cli=spawnSync(process.execPath,['play.mjs',file],{cwd:process.cwd(),input:['dutyroles','assignments',...r.day,'assignments','quit',''].join('\n'),encoding:'utf8',maxBuffer:12*1024*1024});assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.deepEqual(load(file),s);}}finally{rmSync(d,{recursive:true,force:true});}
});
