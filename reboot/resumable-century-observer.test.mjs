import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const cli=fileURLToPath(new URL('./resumable-century-observer.mjs',import.meta.url));
const run=(args,timeout=180000)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout,maxBuffer:32*1024*1024});
const records=r=>r.stdout.split('\n').filter(x=>x.startsWith('{')).map(JSON.parse);
test('observer rejects malformed policy/seed/horizon, partial resumes and an existing checkpoint without overwriting files',()=>{
 const d=mkdtempSync(join(tmpdir(),'ledger-observer-'));try{
  for(const [policy,years,seed,extra] of [['wrong','1','1851',[]],['full','0','1851',[]],['full','1','-1',[]],['full','1','1851',['missing-save']]]){
   const out=join(d,'events');const r=run([policy,years,seed,out,...extra]);assert.notEqual(r.status,0);assert.equal(existsSync(out),false);
  }
  const cp=join(d,'cp');mkdirSync(cp);const marker=join(cp,'prototype-1851-year-000.save');writeFileSync(marker,'original');
  const out=join(d,'events');let r=run(['prototype','1','1851',out,'--checkpoint-dir',cp]);assert.notEqual(r.status,0);assert.equal(existsSync(out),false);assert.equal(readFileSync(marker,'utf8'),'original');
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('experimental observer exact annual checkpoints, resume, events and next-week replay', {skip:process.env.LEDGER_LONG!=='1',timeout:1200000},()=>{
 const d=mkdtempSync(join(tmpdir(),'ledger-observer-'));try{
  const main=join(d,'main'),split=join(d,'split'),mainEvents=join(d,'main.events'),firstEvents=join(d,'first.events'),nextEvents=join(d,'next.events'),firstLog=join(d,'first.log');
  let first=run(['experimental','1','1851',firstEvents,'--checkpoint-dir',split],300000);assert.equal(first.status,0,first.stderr);writeFileSync(firstLog,first.stdout);
  const initial=records(first);assert.equal(initial.length,2);const checkpoint=join(split,'experimental-1851-year-001.save');
  assert.equal(initial[1].week,53);assert.equal(initial[1].money,6033006);assert.match(initial[1].stateHash,/^[a-f0-9]{64}$/);assert.match(initial[1].nextHash,/^[a-f0-9]{64}$/);
  const bad=join(d,'bad.log');writeFileSync(bad,initial.map(x=>JSON.stringify({...x,stateHash:'0'.repeat(64)})).join('\n'));
  const badOutput=join(d,'bad.events');const invalid=run(['experimental','2','1851',badOutput,checkpoint,bad,firstEvents]);assert.notEqual(invalid.status,0);assert.equal(existsSync(badOutput),false);
  const resumed=run(['experimental','2','1851',nextEvents,checkpoint,firstLog,firstEvents,'--checkpoint-dir',split],300000);assert.equal(resumed.status,0,resumed.stderr);
  const uninterrupted=run(['experimental','2','1851',mainEvents,'--checkpoint-dir',main],600000);assert.equal(uninterrupted.status,0,uninterrupted.stderr);
  assert.deepEqual(records(resumed),records(uninterrupted));assert.deepEqual(readFileSync(nextEvents),readFileSync(mainEvents));
  assert.deepEqual(readFileSync(join(split,'experimental-1851-year-002.save')),readFileSync(join(main,'experimental-1851-year-002.save')));
 }finally{rmSync(d,{recursive:true,force:true});}
});
