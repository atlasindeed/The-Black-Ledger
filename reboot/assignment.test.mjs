import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actAssignment,census} from './game.mjs';
import {assignmentView,assignmentProjection,ASSIGNMENT_ROLES} from './assignments.mjs';
import {clockUnits,calendar} from './clock.mjs';
import {known,venueFor} from './social.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const introduction=['sleep 8h','idle 8h','go garden','meet 13'];
const beforeOffer=[...introduction,'walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden'];
const toShift=['walk 4','walk 3','walk 2','sleep 8h','walk 3'];
const toReview=['walk 2','rentroom','idle 2h','go reading-room','idle 1h','reviewduty 1','walk 1','walk 2'];
const run=(s,commands)=>commands.forEach(c=>act(s,c));
const offered=()=>{const s=start();run(s,beforeOffer);assert.equal(act(s,'askduty 13 watch').status,'offered');return s;};
test('normal six-penny player: actual contact, funded shared clock shift, independently reviewed issue, earned lodging and physical return home',()=>{
 const s=start(),p=s.people[0],q=s.people[13],money=census(s).money;assert.equal(p.cash,6);
 assert.equal(assignmentView(s,p).includes(q.name),false);run(s,beforeOffer);
 assert.ok(known(p,q)&&known(q,p)&&venueFor(s,q)==='garden'&&p.locationWard===q.locationWard);
 const startOffer=clockUnits(s),r=act(s,'askduty 13 watch');
 assert.equal(r.status,'offered');assert.equal(clockUnits(s),startOffer+4);assert.equal(p.cash,6);
 assert.equal(r.employer,q.id);assert.equal(r.ward,3);assert.equal(r.quotedWage,12);
 assert.ok(assignmentView(s,p).includes(q.name));run(s,toShift);
 const b=s.firms[r.firm],w=s.events.filter(x=>x[2].kind==='shift').length,shiftStart=clockUnits(s),open=b.cash;
 assert.equal(p.locationWard,3);assert.equal(act(s,'dutyshift 1'),r);
 assert.equal(r.status,'completed');assert.equal(clockUnits(s),shiftStart+16);assert.equal(r.wage,12);assert.equal(b.cash,open-12);assert.equal(p.cash,18);
 assert.equal(s.events.filter(x=>x[2].kind==='shift').length,w+1);assert.equal(b.lastShift.worker,p.id);
 assert.equal(r.incident.status,'awaiting review');assert.ok(s.events.some(x=>x[2].kind==='workplace incident'&&x[2].actors.includes(p.id)&&x[2].actors.includes(q.id)));
 const after=clockUnits(s),cash=p.cash;assert.throws(()=>act(s,'dutyshift 1'),/already used|stale/);assert.equal(clockUnits(s),after);assert.equal(p.cash,cash);
 run(s,toReview);assert.equal(r.incident.status,'acknowledged');assert.equal(p.residence.kind,'rented');assert.equal(p.homeWard,2);assert.equal(p.locationWard,2);assert.equal(p.cash,10);
 assert.equal(p.heat,0);assert.equal(census(s).money,money);
});
test('no hidden contact, no remote introduction, no interrupting occupied contact, and no off-location shift',()=>{
 const s=start(),p=s.people[0],q=s.people[13],t=clockUnits(s);assert.throws(()=>act(s,'askduty 13 watch'),/introduced|unavailable/);assert.equal(clockUnits(s),t);assert.equal(p.dutyRecords,undefined);
 run(s,['sleep 8h','idle 8h','go garden']);assert.ok(venueFor(s,q)==='garden');assert.throws(()=>act(s,'askduty 13 watch'),/introduced/);
 act(s,'meet 13');assert.ok(known(p,q));assert.throws(()=>act(s,'askduty 13 watch'),/introduced|available/);
 const a=offered(),aP=a.people[0],time=clockUnits(a);assert.throws(()=>act(a,'dutyshift 1'),/Travel/);assert.equal(clockUnits(a),time);assert.equal(aP.cash,6);
});
test('independent real NPC refusal and actual different role performed through same actor-parameterized path, without moving or reserving player',()=>{
 const s=start(),p=s.people[0],money=census(s).money;run(s,beforeOffer);const q=s.people[13];
 const declined=structuredClone(s),caleb=declined.people[14],n=clockUnits(declined);
 assert.ok(known(caleb,declined.people[13]));assert.equal(caleb.locationWard,declined.people[13].locationWard);
 const refusal=actAssignment(declined,caleb,'askduty 13 shop-clerk');
 assert.equal(refusal.status,'declined');assert.equal(clockUnits(declined),n+4);assert.equal(declined.playerId,0);assert.equal(declined.people[0].dutyRecords,undefined);assert.equal(census(declined).money,money);
 const olive=s.people[16];assert.ok(known(olive,q)&&olive.locationWard===q.locationWard);const r=actAssignment(s,olive,'askduty 13 shop-clerk');assert.equal(r.status,'offered');assert.equal(r.label,ASSIGNMENT_ROLES['shop-clerk'].label);assert.equal(p.dutyRecords,undefined);
 act(s,'sleep 12h');assert.equal(olive.locationWard,r.ward);const before=olive.cash,time=clockUnits(s),b=s.firms[r.firm],open=b.cash;
 actAssignment(s,olive,'dutyshift 1');
 assert.equal(r.status,'completed');assert.equal(clockUnits(s),time+16);assert.equal(s.playerId,p.id);assert.equal(olive.cash,before+r.wage);assert.equal(b.cash,open-r.wage);assert.equal(b.lastShift.worker,olive.id);
 assert.equal(p.dutyRecords,undefined);assert.equal(census(s).money,money);
});
test('real employer refuses unfunded offer and an already offered but unfunded shift rejects without time or pay',()=>{
 const s=start(),p=s.people[0],money=census(s).money;run(s,beforeOffer);const b=s.firms[12];pay(b,s.town,b.cash,'test unfunded employer');
 const r=act(s,'askduty 13 watch');assert.equal(r.status,'unfunded');assert.equal(p.cash,6);assert.equal(census(s).money,money);
 const a=offered(),w=a.people[0],fund=a.firms[12],total=census(a).money;run(a,toShift);pay(fund,a.town,fund.cash,'test unfilled payroll');
 const now=clockUnits(a);assert.throws(()=>act(a,'dutyshift 1'),/fund/);assert.equal(clockUnits(a),now);assert.equal(w.cash,6);assert.equal(census(a).money,total);
});
test('expired offers never produce phantom pay and cannot be revived by the old ID',()=>{
 const s=offered(),p=s.people[0],money=census(s).money;run(s,['sleep 96u','sleep 96u']);assert.equal(clockUnits(s),p.dutyRecords[0].expiresUnit);
 assert.ok(assignmentView(s,p).includes('expired'));const time=clockUnits(s);assert.throws(()=>act(s,'dutyshift 1'),/stale/);assert.equal(clockUnits(s),time);assert.equal(p.cash,6);assert.equal(census(s).money,money);
});
test('save/reload preserves acquired offer and exact timed shift/review; ordinary replay stays deterministic',()=>{
 const s=offered(),d=mkdtempSync(tmpdir()+'/assignment-');try{
 save(s,d+'/s');const t=load(d+'/s');assert.deepEqual(t,s);run(s,[...toShift,'dutyshift 1',...toReview]);run(t,[...toShift,'dutyshift 1',...toReview]);assert.deepEqual(t,s);save(t,d+'/s');assert.deepEqual(load(d+'/s'),t);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('general ordinary assignment role cannot be used to reach an unsupported or unlearned employer',()=>{
 const s=start();run(s,beforeOffer);const time=clockUnits(s);assert.throws(()=>act(s,'askduty 13 school-assistant'),/does not have/);assert.throws(()=>act(s,'askduty 13 unknown'),/introduced/);assert.equal(clockUnits(s),time);assert.equal(s.people[0].dutyRecords,undefined);
});
test('a copied or fabricated actor cannot acquire a wage or reserve real actor time',()=>{
 const s=start();run(s,beforeOffer);const actor={...s.people[0]},money=census(s).money,now=clockUnits(s);
 assert.throws(()=>actAssignment(s,actor,'askduty 13 watch'),/unavailable/);
 assert.equal(clockUnits(s),now);assert.equal(census(s).money,money);assert.equal(s.people[0].dutyRecords,undefined);
});
test('an unoffered or unfunded request does not disclose venue name, ID, ward, quote or hidden account data to UI or new public event metadata',()=>{
 const s=start();run(s,beforeOffer);
 const declined=structuredClone(s),actor=declined.people[14];
 const response=actAssignment(declined,actor,'askduty 13 shop-clerk');assert.equal(response.status,'declined');
 const beforeView=assignmentView(declined,actor);assert.match(beforeView,/Flora North/);assert.match(beforeView,/venue undisclosed/);assert.doesNotMatch(beforeView,/Cobb Bakery|Market Ward|quoted/);
 const projected=assignmentProjection(declined,actor)[0];assert.equal(projected.employerName,'Flora North');
 for(const key of ['firm','firmName','ward','quotedWage','employerOpening','employerClosing','wage','endWard'])assert.ok(!(key in projected),key);
 const dEvent=declined.events.at(-1)[2];assert.equal(dEvent.kind,'assignment declined');assert.ok(!('firm'in dEvent)&&!('ward'in dEvent)&&!('wage'in dEvent));
 const p=s.people[0],b=s.firms[12];pay(b,s.town,b.cash,'test employer unavailable');
 assert.equal(act(s,'askduty 13 watch').status,'unfunded');const unfunded=assignmentProjection(s,p)[0];
 assert.doesNotMatch(assignmentView(s,p),/Cobb Bakery|Market Ward|quoted/);
 for(const key of ['firm','firmName','ward','quotedWage','employerOpening','employerClosing','wage'])assert.ok(!(key in unfunded),key);
 assert.ok(!('firm'in s.events.at(-1)[2]));
 const t=offered(),yes=assignmentProjection(t,t.people[0])[0];assert.equal(yes.firm,12);assert.equal(yes.firmName,'Cobb Bakery');assert.equal(yes.ward,3);assert.equal(yes.quotedWage,12);assert.ok(!('employerOpening'in yes));
});
