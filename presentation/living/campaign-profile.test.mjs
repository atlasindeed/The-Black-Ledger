import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {load} from '../../reboot/save.mjs';
import {campaignProfiles,campaignOptions,campaignSummary,campaignDetails} from './bridge.mjs';
const here=dirname(fileURLToPath(import.meta.url)), terminal=join(here,'../../reboot/play.mjs'), bridge=join(here,'bridge.mjs');
function runTerminal(file,flags,input='quit\n'){
 const r=spawnSync(process.execPath,[terminal,file,...flags],{input,encoding:'utf8',timeout:90_000});
 assert.equal(r.status,0,r.stderr);return load(file);
}
function runBridge(file,cmd='resume',arg='',mode='',profile=''){
 const r=spawnSync(process.execPath,[bridge,'life',cmd,file,arg,mode,profile],{encoding:'utf8',timeout:90_000});
 assert.equal(r.status,0,r.stderr);
 return JSON.parse(r.stdout);
}
test('seven new campaign selections match the actual full-world terminal, persist and replay a real walk',()=>{
 const dir=mkdtempSync(join(tmpdir(),'profile-ui-'));try{
 const combos=[[],[campaignProfiles[0]],[campaignProfiles[1]],campaignProfiles.slice(0,2),[campaignProfiles[2]],[campaignProfiles[3]],campaignProfiles];
 for(let i=0;i<combos.length;i++){
  const specs=combos[i],profile=specs.map(p=>p.id).join('+'),flags=specs.map(p=>p.flag);
  const native=join(dir,'native-'+i+'.json'),term=join(dir,'terminal-'+i+'.json');
  const terminalOpening=runTerminal(term,['--full-world',...flags]);
  const packet=runBridge(native,'resume','','profile',profile);
  assert.ok(!packet.error,packet.error);
  assert.deepEqual(packet.campaign,campaignSummary(terminalOpening));
  assert.deepEqual(packet.campaignDetails,campaignDetails(terminalOpening));
  assert.deepEqual(load(native),terminalOpening);
  // Loading a real terminal-created save (never recreating or modifying its policies).
  const terminalBytes=readFileSync(term);
  assert.deepEqual(runBridge(term,'resume','','existing'),packet);
  assert.deepEqual(readFileSync(term),terminalBytes);
  const nativeWalk=runBridge(native,'day-walk','3','profile',profile);
  const terminalWalk=runTerminal(term,[],'walk 3\nquit\n');
  assert.ok(!nativeWalk.error,nativeWalk.error);
  assert.deepEqual(load(native),terminalWalk);
  const nativeBytes=readFileSync(native);
  assert.deepEqual(runBridge(native,'resume','','profile',profile).campaign,packet.campaign);
  assert.deepEqual(readFileSync(native),nativeBytes);
  // Explicit flags passed again cannot overwrite an existing campaign's policies.
  const other=campaignProfiles.filter(p=>!specs.includes(p)).map(p=>p.id).join('+');
  assert.deepEqual(runBridge(native,'resume','','profile',other).campaign,packet.campaign);
  assert.deepEqual(readFileSync(native),nativeBytes);
 }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('unsupported selection, existing-path violation, and profile recreation reject without writes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'profile-deny-'));try{
 const existing=join(dir,'existing'),missing=join(dir,'missing');
 runTerminal(existing,['--full-world']);
 const bytes=readFileSync(existing);
 assert.ok(runBridge(existing,'new','','profile','physical-provisions').error);
 assert.ok(runBridge(existing,'new','','profile','').error);
 assert.ok(runBridge(existing,'resume','','existing','physical-provisions').error);
 assert.ok(runBridge(missing,'resume','','existing').error);
 assert.ok(runBridge(missing,'resume','','profile','unknown').error);
 assert.ok(runBridge(missing,'resume','','profile','physical-provisions+physical-provisions').error);
 assert.deepEqual(readFileSync(existing),bytes);
 assert.ok(!existsSync(missing));
 assert.throws(()=>campaignOptions('unknown'));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('partial legacy teacher policy is not misrepresented as the combined explicit flag',()=>{
 const partial={teacherTrainingPolicy:true};assert.equal(campaignSummary(partial)['teacher-development'],false);
 assert.deepEqual(campaignDetails(partial)['teacher-development'],[{label:'training',enabled:true},{label:'job application',enabled:false}]);
});
