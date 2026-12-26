import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createBundle,resumeBundle,replayBundle,validateBundle,runtimeFingerprint} from './experiment-bundle.mjs';
const script=join(dirname(fileURLToPath(import.meta.url)),'experiment-bundle.mjs');
const git=spawnSync('git',['rev-parse','HEAD'],{cwd:dirname(script),encoding:'utf8'});
const revision=git.status===0?git.stdout.trim():'19ba8c35afc1da7bd87597dc930552809db56a8f';
const config={revision,seed:1851,policy:'full'};
const first=[{kind:'action',line:'sleep 8h'},{kind:'week',count:1}];
const second=[{kind:'week',count:1}];
const redigest=b=>{delete b.bundleHash;b.bundleHash=createHash('sha256').update(JSON.stringify(b)).digest('hex');return b;};
test('same seed, accepted timed action and resumed state are exactly reproducible',()=>{
 const base=createBundle(config,first),continued=resumeBundle(base,second),fresh=createBundle(config,[...first,...second]);
 assert.deepEqual(continued,fresh);assert.deepEqual(replayBundle(continued),fresh);
 assert.equal(fresh.checkpoint.money,6033006);assert.equal(fresh.checkpoint.week,3);
});
test('mixed checkpoint and operations, mismatched runtime, and tampering fail',()=>{
 assert.throws(()=>createBundle(config,[{kind:'action',line:'load /tmp/untrusted'}]),/not allowlisted/);
 const b=createBundle(config,first),other=createBundle({...config,seed:1852},first);
 const tampered=structuredClone(b);tampered.snapshot=other.snapshot;
 assert.throws(()=>validateBundle(tampered),/Bundle digest differs/);
 assert.throws(()=>validateBundle(redigest(tampered)),/Checkpoint digest differs/);
 const wrongRuntime=structuredClone(b);wrongRuntime.inputs.runtimeFingerprint='0'.repeat(64);
 assert.throws(()=>validateBundle(redigest(wrongRuntime)),/Runtime files differ/);
 const wrongOps=structuredClone(b);wrongOps.operations=[{kind:'week',count:2}];
 assert.throws(()=>replayBundle(redigest(wrongOps)),/Replay disagrees/);
});
test('externally supplied rehashed snapshot never enters runtime upgrade before replay',()=>{
 const poisoned=structuredClone(createBundle(config,first));
 // A shape that cannot be a runtime save; retain just envelope witnesses.
 // Previous verification attempted load/upgrade on this before replay.
 const raw=JSON.parse(poisoned.snapshot);
 poisoned.snapshot=JSON.stringify({week:raw.week,criminalMarkets:raw.criminalMarkets,events:raw.events});
 poisoned.checkpoint.stateHash=createHash('sha256').update(poisoned.snapshot).digest('hex');
 redigest(poisoned);
 assert.throws(()=>replayBundle(poisoned),/Replay disagrees with checkpoint/);
});
test('CLI creates, resumes, verifies and refuses overwrite or invalid output',()=>{
 const t=mkdtempSync(join(tmpdir(),'experiment-cli-'));try{
  const ops=join(t,'ops.json'),more=join(t,'more.json'),a=join(t,'a.json'),b=join(t,'b.json'),bad=join(t,'bad.json');
  writeFileSync(ops,JSON.stringify(first));writeFileSync(more,JSON.stringify(second));
  function run(...args){return spawnSync(process.execPath,[script,...args],{encoding:'utf8'});}
  let r=run('create',revision,'1851','ordinary',ops,a);assert.equal(r.status,0,r.stderr);
  r=run('resume',a,more,b);assert.equal(r.status,0,r.stderr);
  const raw=readFileSync(b,'utf8');r=run('verify',b);assert.equal(r.status,0,r.stderr);
  r=run('create',revision,'1851','full',ops,b);assert.notEqual(r.status,0);assert.equal(readFileSync(b,'utf8'),raw);
  const mixed=JSON.parse(raw);mixed.checkpoint.eventHash='invalid';writeFileSync(a,JSON.stringify(mixed));
  r=run('resume',a,more,bad);assert.notEqual(r.status,0);assert(!existsSync(bad));
 }finally{rmSync(t,{recursive:true,force:true});}
});


test('actual selected current campaign profiles persist, normalize, and replay exactly',()=>{
 const chosen='proprietor-choice+teacher-development+physical-provisions+voluntary-work';
 const b=createBundle({...config,profile:chosen},first);
 assert.equal(b.inputs.profile,'physical-provisions+voluntary-work+teacher-development+proprietor-choice');
 assert.equal(b.inputs.runtimeFingerprint,runtimeFingerprint());
 const raw=JSON.parse(b.snapshot);
 for(const flag of ['monthlyProvisionPolicy','appointmentExitAutonomy','teacherTrainingPolicy','teacherJobApplicationPolicy','ordinaryProprietorChoice'])assert.equal(raw[flag],true,flag);
 const c=resumeBundle(b,second);assert.deepEqual(replayBundle(c),c);
 assert.deepEqual(c.inputs,b.inputs);
 for(const profile of ['unknown','physical-provisions+physical-provisions'])assert.throws(()=>createBundle({...config,profile},[]),/profile/);
 assert.throws(()=>createBundle({...config,policy:'ordinary',profile:'physical-provisions'},[]),/Ordinary/);
 const wrong=structuredClone(b);wrong.inputs.profile='';
 assert.throws(()=>validateBundle(redigest(wrong)),/Saved campaign profile differs/);
});
