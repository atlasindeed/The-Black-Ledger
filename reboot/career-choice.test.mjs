import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,actAssignment,census} from './game.mjs';
import {assignmentProjection,assignmentView} from './assignments.mjs';
import {calendar,clockUnits} from './clock.mjs';
import {known,venueFor} from './social.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const fixture=JSON.parse(readFileSync(new URL('career-choice-replay.json',import.meta.url),'utf8'));
const prior=JSON.parse(readFileSync(new URL(fixture.prefix,import.meta.url),'utf8'));
const run=(s,commands)=>commands.forEach(c=>act(s,c));
function prefix(){
 const s=start(fixture.seed);run(s,[...prior.prerequisites,...prior.day.slice(0,fixture.prefixDaySteps)]);return s;
}
function activeOffer(){
 const s=prefix();run(s,fixture.continuation.slice(0,2));return s;
}
test('fresh six-penny worker declines an earned further role with real employer response then takes actual lawful work',()=>{
 const s=prefix(),p=s.people[s.playerId],x=fixture.expected,money=census(s).money;
 assert.equal(clockUnits(s),x.prefixUnit);
 const earlier=structuredClone(p.dutyRecords.slice(0,3));assert.deepEqual(earlier.filter(r=>r.status==='completed').map(r=>r.wage),x.priorPaidWages);
 run(s,fixture.continuation.slice(0,2));const q=s.people[1],rec=p.dutyRecords.find(r=>r.id===x.declinedOffer),firm=s.firms[rec.firm];
 assert.equal(rec.status,'offered');assert.ok(known(p,q)&&known(q,p)&&venueFor(s,q)&&p.locationWard===q.locationWard);
 const n=clockUnits(s),workerCash=p.cash,employerCash=q.cash,firmCash=firm.cash,heat=p.heat,record=p.record;
 act(s,fixture.continuation[2]);assert.equal(clockUnits(s),n+4);assert.equal(clockUnits(s),x.decisionUnit);
 assert.equal(rec.status,'worker declined');assert.equal(rec.wage,0);assert.equal(rec.workerDecision.mode,'employer conversation');assert.equal(rec.workerDecision.employerResponse,x.employerResponse);assert.equal(rec.workerDecision.offerState,'recorded offer still available');
 assert.equal(p.cash,workerCash);assert.equal(p.cash,x.decisionCash);assert.equal(q.cash,employerCash);assert.equal(firm.cash,firmCash);assert.equal(p.heat,heat);assert.equal(p.record,record);assert.deepEqual(p.dutyRecords.slice(0,3),earlier);
 const after=structuredClone(s);assert.throws(()=>act(s,'declineduty 4'),/No acquired/);assert.throws(()=>act(s,'dutyshift 4'),/No current offered/);assert.throws(()=>act(s,'declineduty 3'),/No acquired/);assert.deepEqual(s,after);
 run(s,fixture.continuation.slice(3));
 const lawful=p.dutyRecords.find(r=>r.id===x.lawfulOffer);
 assert.equal(lawful.role,'shop-clerk');assert.equal(lawful.status,'completed');assert.equal(lawful.wage,x.lawfulWage);assert.equal(lawful.startUnit,x.lawfulShiftStart);assert.equal(lawful.endUnit,x.lawfulShiftEnd);
 assert.equal(s.firms[lawful.firm].market,'bread');assert.equal(p.cash,x.endCash);assert.equal(p.residence.kind,'rented');assert.equal(p.locationWard,x.homeWard);assert.equal(clockUnits(s),x.homeDawnUnit);assert.equal(calendar(s).hour,6);assert.deepEqual(p.dutyRecords.slice(0,3),earlier);assert.equal(census(s).money,money);
 assert.match(assignmentView(s,p),/worker declined.*employer acknowledged/);assert.match(assignmentView(s,p),/Shop clerk.*14d paid/);
});
test('private withdrawal never reveals remote closure, change in title or funding and incurs no wage',()=>{
 const base=activeOffer();act(base,'walk 2');const p=base.people[0],rec=p.dutyRecords[3];assert.notEqual(p.locationWard,base.people[rec.employer].locationWard);
 const outcomes=[];
 for(const kind of ['normal','closed','changed','unfunded']){
  const s=structuredClone(base),p=s.people[0],b=s.firms[p.dutyRecords[3].firm],money=census(s).money;
  if(kind==='closed')b.closed=1;if(kind==='changed')b.owner=17;if(kind==='unfunded')pay(b,s.town,b.cash);
  const before=p.cash,n=clockUnits(s);const d=act(s,'declineduty 4');
  assert.equal(clockUnits(s),n+2);assert.equal(p.cash,before);assert.equal(d.wage,0);assert.equal(d.status,'worker declined');assert.equal(census(s).money,money);
  assert.deepEqual(d.workerDecision,{kind:'declined',unit:n+2,priorStatus:'offered',mode:'private withdrawal'});
  assert.deepEqual(s.events.at(-1)[2].actors,[p.id]);
  outcomes.push(assignmentProjection(s,p).at(-1));
 }
 assert.ok(outcomes.every(x=>JSON.stringify(x)===JSON.stringify(outcomes[0])));
});
test('expired acquired offers and previously observed withdrawn offers can be voluntarily declined without retroactive wages',()=>{
 const s=activeOffer(),p=s.people[0],r=p.dutyRecords[3];act(s,'sleep 8h');assert.ok(clockUnits(s)>=r.expiresUnit);
 const cash=p.cash,n=clockUnits(s);const declined=act(s,'declineduty 4');assert.equal(declined.workerDecision.priorStatus,'expired');assert.equal(p.cash,cash);assert.equal(declined.wage,0);assert.equal(declined.status,'worker declined');assert.equal(clockUnits(s),n+2);
 const t=start();run(t,prior.prerequisites);const a=t.people[0],old=a.dutyRecords[2];t.firms[old.firm].closed=1;run(t,['idle 1h','walk 1']);
 const before=act(t,'dutyshift 3');assert.equal(before.status,'withdrawn');assert.equal(before.wage,0);const arrival=structuredClone(before.arrivalCheck);
 const after=act(t,'declineduty 3');assert.equal(after.status,'withdrawn');assert.equal(after.workerDecision.priorStatus,'withdrawn');assert.deepEqual(after.arrivalCheck,arrival);assert.equal(after.wage,0);
});
test('actual local discussion with an offer issuer can acknowledge decline of a now unfunded offer without exposing accounts',()=>{
 const s=activeOffer(),p=s.people[0],rec=p.dutyRecords[3],b=s.firms[rec.firm],money=census(s).money;
 pay(b,s.town,b.cash);const before=p.cash,n=clockUnits(s);
 const d=act(s,'declineduty 4');assert.equal(clockUnits(s),n+4);assert.equal(d.workerDecision.mode,'employer conversation');assert.equal(d.workerDecision.offerState,'recorded offer unavailable');
 assert.equal(p.cash,before);assert.equal(b.cash,0);assert.equal(census(s).money,money);assert.doesNotMatch(JSON.stringify(d.workerDecision),/cash|owner|treasury|funding/);
});
test('independent detailed NPC can decline its own actual offer using same clock and never the player record',()=>{
 const s=start(),money=census(s).money;
 run(s,['sleep 8h','idle 8h','go garden','meet 13','walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden']);
 const p=s.people[16],player=s.people[0];
 assert.equal(actAssignment(s,p,'askduty 13 shop-clerk').status,'offered');
 const n=clockUnits(s),cash=p.cash;const before=structuredClone(s);
 assert.throws(()=>actAssignment(s,{...p},'declineduty 1'),/unavailable/);assert.throws(()=>act(s,'declineduty 1'),/No assignment/);assert.deepEqual(s,before);
 const d=actAssignment(s,p,'declineduty 1');assert.equal(clockUnits(s),n+2);assert.equal(d.workerDecision.mode,'private withdrawal');assert.equal(p.cash,cash);assert.equal(s.playerId,player.id);assert.deepEqual(assignmentProjection(s,player),[]);assert.equal(census(s).money,money);
});
test('actual terminal and disk reload faithfully preserve voluntary transition and later lawful shift',()=>{
 const s=activeOffer(),dir=mkdtempSync(tmpdir()+'/career-choice-');
 try{
  const file=dir+'/s';save(s,file);assert.deepEqual(load(file),s);const remaining=fixture.continuation.slice(2);run(s,remaining);
  const cli=spawnSync(process.execPath,['play.mjs',file],{cwd:process.cwd(),input:[...remaining,'assignments','quit',''].join('\n'),encoding:'utf8',maxBuffer:16*1024*1024});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/worker declined.*employer acknowledged/);assert.match(cli.stdout,/Shop clerk.*14d paid/);assert.deepEqual(load(file),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
