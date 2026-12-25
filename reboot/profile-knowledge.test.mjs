import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {calendar,clockUnits} from './clock.mjs';
import {familyView,known,profileContacts,profileProjection,shortProfile,socialView,visiblePeople} from './social.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

function meetActual(){
 const s=start(),p=s.people[s.playerId],money=census(s).money;
 act(s,'go garden');let pace=0,q;
 for(let i=0;i<300&&!q;i++){
  if(calendar(s).dayUnit>=24&&calendar(s).dayUnit<88&&p.schedule.awake<5){
   q=visiblePeople(s,p).find(q=>!known(p,q)&&shortProfile(s,p,q).includes('young adult woman, well dressed'));
   if(q)break;
  }
  if(p.schedule.awake>=5||calendar(s).dayUnit<24||calendar(s).dayUnit>=88)act(s,'sleep 4h');
  else if(pace++%2===0)act(s,'idle 1h');else act(s,'go '+['market','garden','reading-room'][Math.floor(pace/2)%3]);
 }
 assert.ok(q);const before=clockUnits(s),anonymous=profileProjection(s,p,q);assert.equal(anonymous.identified,false);assert.ok(!anonymous.name&&!anonymous.work);
 const beforeRead=structuredClone(s);shortProfile(s,p,q);socialView(s,p);assert.deepEqual(s,beforeRead);
 act(s,'meet '+q.id);assert.equal(clockUnits(s)-before,4);assert.ok(known(p,q));assert.ok(p.knownProfiles[q.id]&&q.knownProfiles[p.id]);
 assert.equal(p.knownProfiles[q.id].observedUnit,before);assert.equal(census(s).money,money);
 return {s,p,q,money};
}
test('ordinary reciprocal contact records historical appearance, not hidden employment or finances',()=>{
 const {s,p,q,money}=meetActual(),record=p.knownProfiles[q.id];
 assert.equal(record.name,q.name);assert.equal(record.source,'meet');
 assert.ok(record.appearance.dress==='well dressed');assert.doesNotMatch(JSON.stringify(record),/"cash"|"holdings"|"wealth"|"job"|"partner"|"health"/);
 assert.match(shortProfile(s,p,q),/appears wealthy/);assert.match(shortProfile(s,p,q),/occupation not recorded/);
 assert.ok(q.knownProfiles[p.id].source==='meet');const before=structuredClone(s);
 profileProjection(s,p,q);profileProjection(s,q,p);familyView(s,p,q);socialView(s,p);
 assert.deepEqual(s,before);assert.equal(census(s).money,money);
});
test('absent profile and family view are invariant to unobserved current changes, including disappearance',()=>{
 const {s,p,q}=meetActual();
 for(let i=0;i<8&&p.locationWard===q.locationWard;i++)act(s,'walk '+((p.locationWard+1)%s.wards.length));
 assert.notEqual(p.locationWard,q.locationWard);
 const historical=profileProjection(s,p,q),family=familyView(s,p,q),card=shortProfile(s,p,q);assert.equal(historical.present,false);
 assert.equal(historical.name,q.name);assert.match(card,/last known from meet/);
 // Explicit fixture mutation is not a player act and grants no knowledge.
 q.name='Unobserved New Surname';q.job=10;q.cash=999999;q.partner=97;q.parents=[];q.age=91;q.dead=true;
 assert.deepEqual(profileProjection(s,p,q),historical);assert.equal(shortProfile(s,p,q),card);assert.equal(familyView(s,p,q),family);
 assert.ok(profileContacts(s,p).some(a=>a.id===q.id));assert.doesNotMatch(socialView(s,p),/Unobserved New Surname/);
});
test('same observer-specific gate applies to NPC snapshot, unrelated observer, and legacy trust',()=>{
 const {s,p,q}=meetActual();
 const reciprocal=profileProjection(s,q,p);assert.equal(reciprocal.name,p.name);assert.ok(reciprocal.lastKnown);
 const oldPlayer=s.playerId;s.playerId=q.id;assert.deepEqual(profileProjection(s,q,p),reciprocal);s.playerId=oldPlayer;
 const stranger=s.people.find(a=>a.rep&&!a.dead&&a.id!==p.id&&a.id!==q.id&&!known(a,q)&&a.locationWard!==q.locationWard);
 assert.ok(stranger);assert.equal(profileProjection(s,stranger,q),null);
 assert.equal(profileProjection(s,{...q},p),null);
 // Trust is an older contact gate, not evidence of name or current work.
 stranger.trust[q.id]=1;const legacy=profileProjection(s,stranger,q);
 assert.equal(legacy.name,'Known contact #'+q.id);assert.equal(legacy.work,'occupation not recorded');assert.equal(legacy.lastKnown,undefined);
 q.name='Changed Offscreen';q.job=11;assert.deepEqual(profileProjection(s,stranger,q),legacy);
});
test('actual acquired work offer is historical only; no live owner or payroll fields',()=>{
 const {s,p,q}=meetActual();
 // Explicit fixture for the already existing acquired assignment record schema.
 p.dutyRecords=[{employer:q.id,employerName:q.name,firmName:'Old Work Record',offeredUnit:clockUnits(s),disclosed:true}];
 assert.match(shortProfile(s,p,q),/work discussed at Old Work Record/);
 q.job=10;s.firms[10].owner=q.id;assert.doesNotMatch(shortProfile(s,p,q),/Fen Railway|owns|works at/);
});
test('profile snapshots survive real save/reload and ordinary continuation with no passive refresh',()=>{
 const {s,p,q}=meetActual(),rec=structuredClone(p.knownProfiles[q.id]);
 const d=mkdtempSync(tmpdir()+'/profiles-');
 try{save(s,d+'/s');const t=load(d+'/s');assert.deepEqual(s,t);
  for(const c of ['idle 1h','sleep 4h']){act(s,c);act(t,c);}assert.deepEqual(s,t);
  assert.deepEqual(s.people[p.id].knownProfiles[q.id],rec);
 }finally{rmSync(d,{recursive:true,force:true});}
});

test('actual terminal profile and familyof do not reveal changed offscreen name or job and consume no time',async()=>{
 const {execFileSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url');
 const {s,p,q}=meetActual();
 for(let i=0;i<8&&p.locationWard===q.locationWard;i++)act(s,'walk '+((p.locationWard+1)%s.wards.length));
 assert.notEqual(p.locationWard,q.locationWard);
 const expected=shortProfile(s,p,q),family=familyView(s,p,q);
 q.name='HiddenOffscreenName';q.job=10;q.cash=99999;
 const d=mkdtempSync(tmpdir()+'/terminal-profiles-');
 try{
  save(s,d+'/s');const out=execFileSync(process.execPath,[fileURLToPath(new URL('play.mjs',import.meta.url)),d+'/s'],{input:'profile '+q.id+'\nfamilyof '+q.id+'\nquit\n',encoding:'utf8'});
  assert.ok(out.includes(expected));assert.ok(out.includes(family));assert.doesNotMatch(out,/HiddenOffscreenName/);
  assert.deepEqual(load(d+'/s'),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
