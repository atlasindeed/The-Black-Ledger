import test from 'node:test';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
import {startCampaign} from './campaign-start.mjs';import {load,save} from './save.mjs';import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';
test('optional coherent new-simulation teacher flags, exact CLI/start parity, no retroactive mutation',()=>{
 const dir=mkdtempSync(tmpdir()+'/teacher-start-');
 try{
  const f=dir+'/new.json',old=dir+'/old.json',legacy=dir+'/legacy.json';
  const cli=(args)=>spawnSync(process.execPath,['play.mjs',...args],{input:'quit\n',encoding:'utf8',maxBuffer:8*1024*1024});
  let r=cli([legacy,'--teacher-development']);assert.notEqual(r.status,0);assert.match(r.stderr,/requires --full-world/);
  const base=startCampaign(1851),option=startCampaign(1851,{teacherDevelopment:true});
  assert.deepEqual(startCampaign(1851,{fullWorld:false,teacherDevelopment:true}),startCampaign(1851,{fullWorld:false}));
  const expectation={...base,teacherTrainingPolicy:true,teacherJobApplicationPolicy:true};assert.deepEqual(option,expectation);
  r=cli([f,'--full-world','--teacher-development']);assert.equal(r.status,0,r.stderr);assert.deepEqual(load(f),option);
  save(base,old);const before=readFileSync(old);r=cli([old,'--full-world','--teacher-development']);assert.notEqual(r.status,0);assert.match(r.stderr,/only at new campaign creation/);assert.deepEqual(readFileSync(old),before);
  r=cli([f]);assert.equal(r.status,0,r.stderr);assert.deepEqual(load(f),option);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
