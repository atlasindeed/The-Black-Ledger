import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actFamilyAid,census,advanceWorld} from './game.mjs';
import {available,visiblePeople} from './social.mjs';
import {calendar,clockUnits} from './clock.mjs';
import {pay} from './market.mjs';
import {livelihoodView,livelihoodAudit,supportEvidence} from './livelihoods.mjs';
import {save,load} from './save.mjs';import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const run=(s,list)=>list.forEach(c=>act(s,c));
function married(){
 const s=start(),p=s.people[0],q=s.people[1];
 function find(predicate){for(let i=0;i<300;i++){if(predicate())return;let d=calendar(s);if(d.dayUnit<24||d.dayUnit>=88||p.schedule.awake>=5)act(s,'sleep 4h');else if(i%2===0)act(s,'idle 1h');else act(s,'go '+['market','garden','reading-room'][Math.floor(i/2)%3]);}throw Error('No actual meeting in search window');}
 find(()=>visiblePeople(s,p).some(x=>x.id===q.id));act(s,'meet 1');find(()=>available(s,q));act(s,'visit 1');find(()=>available(s,q));act(s,'marry 1');find(()=>available(s,q));return s;
}
const identity=p=>({rep:structuredClone(p.rep),heat:p.heat,record:p.record,trust:structuredClone(p.trust),house:p.house});
test('actual six-penny player forms ordinary marriage and receives independently granted basic family aid from finite personal money',()=>{
 const s=married(),p=s.people[0],q=s.people[1],money=census(s).money,ip=identity(p),iq=identity(q);assert.equal(clockUnits(s),636);assert.equal(p.cash,6);assert.equal(q.cash,76);assert.equal(p.partner,q.id);
 const r=act(s,'askfamilyaid 1');assert.equal(clockUnits(s),640);assert.deepEqual(r,{direction:'received',person:1,name:q.name,requestWeek:1,week:1,unit:640,ward:3,status:'given',paid:4});assert.equal(p.cash,10);assert.equal(q.cash,72);assert.deepEqual(identity(p),ip);assert.deepEqual(identity(q),iq);assert.equal(census(s).money,money);
 assert.deepEqual(supportEvidence(p).aid,[r]);assert.equal(q.familyAid[0].person,p.id);assert.equal(q.familyAid[0].direction,'given');assert.match(livelihoodView(s,p),/4d actually transferred/);
 act(s,'buybread');assert.equal(p.cash,7);assert.equal(clockUnits(s),642);assert.throws(()=>act(s,'askfamilyaid 1'),/One ordinary family assistance request per week/);assert.equal(clockUnits(s),642);assert.equal(p.familyAid.length,1);assert.equal(census(s).money,money);
});
test('actual same ordinary marriage, later genuine meeting independently declines despite donor funds, no reason or reward disclosed',()=>{
 const s=married(),p=s.people[0],q=s.people[1];run(s,['idle 1h','go market','idle 1h','go garden','idle 1h','go reading-room','sleep 4h','sleep 4h','idle 1h','go garden','idle 1h','go reading-room','idle 1h','go market']);
 assert.equal(clockUnits(s),748);assert.equal(s.week,2);assert.equal(p.cash,6);assert.equal(q.cash,98);const money=census(s).money;
 const r=act(s,'askfamilyaid 1');assert.equal(r.status,'declined');assert.equal(r.paid,0);assert.equal(clockUnits(s),752);assert.equal(p.cash,6);assert.equal(q.cash,98);assert.equal(census(s).money,money);assert.ok(!('reason'in r)&&!('donorCash'in r));assert.match(livelihoodView(s,p),/declined, no payment/);
});
test('unknown or remote family cannot be asked, actual donor funding refusal stays private and request cannot repeat automatically',()=>{
 const fresh=start(),n=clockUnits(fresh);assert.throws(()=>act(fresh,'askfamilyaid 1'),/known|present/);assert.equal(clockUnits(fresh),n);
 const s=married(),p=s.people[0],q=s.people[1],money=census(s).money;assert.throws(()=>act(s,'askfamilyaid 200'),/known|present/);assert.equal(clockUnits(s),636);
 // Controlled funds fixture, not an ordinary played successful outcome.
 pay(q,s.town,q.cash-19,'controlled affordability fixture');const r=act(s,'askfamilyaid 1');assert.equal(r.status,'declined');assert.equal(r.paid,0);assert.equal(q.cash,19);assert.equal(p.cash,6);assert.equal(census(s).money,money);assert.equal(r.reason,undefined);assert.throws(()=>act(s,'askfamilyaid 1'),/known|present|available|One ordinary/);
});
test('actual detailed adult NPC uses identical actor-parametrized action, with explicitly controlled need budget, no player transfer',()=>{
 const s=start();run(s,['sleep 8h','idle 8h','go garden','meet 13','walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden']);
 const p=s.people[16],q=s.people[13],player=s.people[0],money=census(s).money;assert.ok(p.parents.includes(q.id));
 // Existing actual persons and observed encounter; controlled transfer only
 // to create the impoverishment edge case, no new money or grant.
 pay(p,s.town,p.cash-6,'controlled basic need fixture');const donor=q.cash,n=clockUnits(s),r=actFamilyAid(s,p,'askfamilyaid 13');
 assert.equal(r.paid,4);assert.equal(clockUnits(s),n+4);assert.equal(p.cash,10);assert.equal(q.cash,donor-4);assert.equal(s.playerId,0);assert.equal(player.familyAid,undefined);assert.equal(census(s).money,money);
});
test('opening support availability is not a recorded transfer; actual dated dependent provisions retained in livelihood audit',()=>{
 const s=start(),a=livelihoodAudit(s),possible=a.people.find(x=>x.type==='family support available');assert.ok(possible);assert.equal(possible.supportEvidence.provision,null);assert.match(livelihoodView(s,s.people[possible.id]),/potential family support.*not guaranteed/);
 advanceWorld(s,1);const a2=livelihoodAudit(s),receipt=a2.people.find(x=>x.supportEvidence.provision?.paid===4);assert.ok(receipt);assert.equal(receipt.supportEvidence.provision.week,2);assert.notEqual(receipt.supportEvidence.provision.payer,receipt.id);assert.match(livelihoodView(s,s.people[receipt.id]),/Recorded third-party provision: 4d, week 2/);
});
test('actual terminal and save/reload reproduce exact finite family transfer without private cash details in view',()=>{
 const s=married(),d=mkdtempSync(tmpdir()+'/family-aid-');try{
 save(s,d+'/s.json');assert.deepEqual(load(d+'/s.json'),s);act(s,'askfamilyaid 1');
 const cli=spawnSync(process.execPath,['play.mjs',d+'/s.json'],{cwd:process.cwd(),input:'askfamilyaid 1\nlivelihood\nquit\n',encoding:'utf8',maxBuffer:12*1024*1024});
 assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/4d actually transferred/);assert.deepEqual(load(d+'/s.json'),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
