import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actDistrictConversation,census} from './game.mjs';
import {districtContext,districtContextView} from './district-context.mjs';
import {clockUnits} from './clock.mjs';
import {observeSiteSigns} from './information.mjs';
import {save,load} from './save.mjs';import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const route=['sleep 8h','idle 8h','go garden','meet 13','walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden'];
function observed(){const s=start();route.forEach(c=>act(s,c));return s;}
const fields=p=>({cash:p.cash,heat:p.heat,record:p.record,trust:structuredClone(p.trust),rep:structuredClone(p.rep),house:p.house});
test('actual named adult receives one independent school-service opinion from a known present adult on an acquired sign',()=>{
 const s=observed(),p=s.people[0],q=s.people[13],before=fields(p),other=fields(q),money=census(s).money,n=clockUnits(s),events=s.events.length;
 assert.equal(n,364);assert.equal(p.knownSigns[13].observedUnit,364);
 const r=act(s,'discussdistrict 13 13');
 assert.equal(clockUnits(s),368);assert.deepEqual(r,{speaker:13,speakerName:q.name,ward:5,unit:368,sign:{site:13,name:'Union Hall',type:'school',ward:5,open:true,observedWeek:1,observedUnit:364},response:'interest',words:'I welcome this ordinary local service.'});
 assert.deepEqual(fields(p),before);assert.deepEqual(fields(q),other);assert.equal(census(s).money,money);assert.equal(s.events.length,events);
 const view=districtContext(s,p,5);assert.deepEqual(view.individualConversations,[r]);assert.equal(view.affiliation.district,'unknown');assert.equal(view.community.response,'unknown');assert.equal(districtContext(s,q,5).individualConversations,undefined);
 assert.match(districtContextView(s,p,5),/Flora North said at unit 368.*Individual opinion, not district consensus/);
});
test('unintroduced or unavailable adult, unknown or other-ward sign and copied actor cannot get a response or spend time',()=>{
 const s=observed(),p=s.people[0],n=clockUnits(s),money=census(s).money;
 for(const cmd of ['discussdistrict 200 13','discussdistrict 13 12','discussdistrict 13 999','discussdistrict 13','discussdistrict 13 13 excess']){
  assert.throws(()=>act(s,cmd),/Choose|introduced|present|available/);assert.equal(clockUnits(s),n);
 }
 assert.throws(()=>actDistrictConversation(s,{...p},'discussdistrict 13 13'),/unavailable/);
 assert.equal(p.localServiceConversations,undefined);assert.equal(census(s).money,money);
 act(s,'discussdistrict 13 13');const t=clockUnits(s);
 assert.throws(()=>act(s,'discussdistrict 13 13'),/available|already discussed/);assert.equal(clockUnits(s),t);
});
test('unobserved new closure and affiliation never retroactively alter received statement; actual updated sign still preserves old conversation',()=>{
 const s=observed(),p=s.people[0];act(s,'discussdistrict 13 13');
 const old=districtContext(s,p,5);s.firms[13].closed=1;s.firms[13].org=2;
 assert.deepEqual(districtContext(s,p,5),old);
 observeSiteSigns(s,p,5);const updated=districtContext(s,p,5);
 assert.deepEqual(updated.individualConversations,old.individualConversations);assert.equal(updated.signs.counts.school.observedClosed,1);assert.equal(updated.affiliation.district,'unknown');
 assert.doesNotMatch(JSON.stringify(updated.individualConversations),/org|owner|Sable Union|Bell Street Club/);
});
test('actual detailed NPC speaks to actual known present adult through same clock and receives independently different individual response',()=>{
 const s=observed(),p=s.people[16],q=s.people[13],money=census(s).money,n=clockUnits(s),before=fields(p),other=fields(q);
 assert.equal(p.knownSigns[13].observedUnit,324);const r=actDistrictConversation(s,p,'discussdistrict 13 13');
 assert.equal(clockUnits(s),n+4);assert.equal(r.response,'neutral');assert.equal(r.sign.observedUnit,324);assert.deepEqual(fields(p),before);assert.deepEqual(fields(q),other);assert.equal(census(s).money,money);
 assert.equal(s.playerId,0);assert.equal(s.people[0].localServiceConversations,undefined);assert.deepEqual(districtContext(s,p,5).individualConversations,[r]);
});
test('ordinary terminal and exact save/reload replay received historical opinion without global news leak',()=>{
 const s=observed(),d=mkdtempSync(tmpdir()+'/district-service-');try{
 save(s,d+'/state.json');assert.deepEqual(load(d+'/state.json'),s);act(s,'discussdistrict 13 13');
 const cli=spawnSync(process.execPath,['play.mjs',d+'/state.json'],{cwd:process.cwd(),input:'discussdistrict 13 13\ndistrict 5\nquit\n',encoding:'utf8',maxBuffer:12*1024*1024});
 assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/I welcome this ordinary local service/);assert.deepEqual(load(d+'/state.json'),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
