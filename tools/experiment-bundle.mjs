// Additive replay tooling for the authoritative VCS runtime.
// Design inspired by Courtyard Block's MIT-licensed experiment pattern;
// independently implemented, no third-party code incorporated.
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, statSync, writeFileSync, mkdtempSync, rmSync} from 'node:fs';
import {join, relative, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {startCampaign} from '../reboot/campaign-start.mjs';
import {advanceWorld, act, census} from '../reboot/game.mjs';
import {save,load} from '../reboot/save.mjs';

const ROOT=dirname(dirname(fileURLToPath(import.meta.url)));
const LIMIT=256*1024*1024, MAX_WEEKS=10400, MAX_ACTIONS=4096;
// Use the exact current shipped profile catalog rather than maintaining a second list of flags.
const PROFILE_FILE='presentation/living/campaign-profiles.json';
const profiles=JSON.parse(readFileSync(join(ROOT,PROFILE_FILE),'utf8'));
function profileInput(policy,profile=''){
 assert(typeof profile==='string'&&profile.length<=256,'Invalid profile selection');
 const ids=profile?profile.split('+'):[];
 assert(new Set(ids).size===ids.length&&ids.every(id=>profiles.some(p=>p.id===id)),'Unknown or duplicate campaign profile');
 assert(policy==='full'||ids.length===0,'Ordinary campaign does not support optional full-world profiles');
 return {profile:profiles.filter(p=>ids.includes(p.id)).map(p=>p.id).join('+'),options:Object.fromEntries(profiles.map(p=>[p.property,ids.includes(p.id)])),ids};
}
function assertProfileState(raw,inputs){
 const selected=profileInput(inputs.policy,inputs.profile);assert.equal(selected.profile,inputs.profile,'Profile selection is not canonical');
 for(const p of profiles){const expected=selected.ids.includes(p.id);for(const prop of p.savedProperties??[{property:p.property}])assert.equal(raw[prop.property]===true,expected,'Saved campaign profile differs: '+prop.property);}
}
const hash=x=>createHash('sha256').update(x).digest('hex');
const digest=x=>hash(JSON.stringify(x));
function readBounded(path){assert(statSync(path).size<=LIMIT,'Input exceeds bundle safety limit');return readFileSync(path,'utf8');}
function readJson(path){return JSON.parse(readBounded(path));}

export function runtimeFingerprint(root=ROOT){
 const files=[];
 function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const f=join(dir,e.name);if(e.isDirectory())walk(f);else if(e.isFile()&&/\.(mjs|json)$/.test(e.name)&&!e.name.endsWith('.test.mjs'))files.push([relative(root,f).split('\\').join('/'),hash(readFileSync(f))]);}}
 walk(join(root,'reboot'));
 // Both the wrapper semantics and shared presentation profile catalog affect replay identity.
 for(const rel of [PROFILE_FILE,'tools/experiment-bundle.mjs']) files.push([rel,hash(readFileSync(join(root,rel)))]);
 files.sort(([a],[b])=>a<b?-1:a>b?1:0);
 return digest(files);
}
function gitHead(){
 const r=spawnSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'});
 return r.status===0?r.stdout.trim():null;
}
function assertRevision(revision){
 assert(/^[a-f0-9]{40}$/.test(revision),'Exact 40-character runtime revision required');
 const actual=gitHead();
 if(actual)assert.equal(actual,revision,'Checkout revision differs from bundle');
}
// Intentionally limited, lawful ordinary actions for portable experiments.
// No imported arbitrary commands, paths, script names or host operations.
function allowedAction(line){
 return /^(?:sleep|idle) (?:[1-9][0-9]{0,2})(?:[umh])?$|^next$|^wait [1-9][0-9]?$|^walk [0-9]{1,2}$|^go (?:market|garden|reading-room)$|^buybread(?: [1-9][0-9]?)?$|^buyprovision(?: [a-z-]{1,24})?$|^eat$|^work [0-9]{1,4}$|^bank(?:deposit|withdraw) [1-9][0-9]{0,7}$/.test(line);
}
function validateOperations(operations){
 assert(Array.isArray(operations)&&operations.length<=MAX_ACTIONS,'Invalid or excessive operation list');
 let weeks=0;
 for(const op of operations){
  assert(op&&typeof op==='object'&&!Array.isArray(op),'Invalid operation');
  if(op.kind==='week'){
    assert.deepEqual(Object.keys(op).sort(),['count','kind']);assert(Number.isSafeInteger(op.count)&&op.count>0,'Invalid week count');weeks+=op.count;
  }else if(op.kind==='action'){
    assert.deepEqual(Object.keys(op).sort(),['kind','line']);assert(typeof op.line==='string'&&op.line.trim()&&op.line.length<=512&&!/[\r\n\0]/.test(op.line),'Invalid action line');assert(allowedAction(op.line),'Action not allowlisted');
  }else throw Error('Unsupported operation kind');
 }
 assert(weeks<=MAX_WEEKS,'Experiment exceeds 200 explicit years');
 return operations;
}
function execute(s,operations){
 const initial=census(s).money;
 for(const op of operations){
  if(op.kind==='week'){for(let w=0;w<op.count;w++){advanceWorld(s,1);assert.equal(census(s).money,initial,'Currency changed during advance');}}
  else {
   if(op.line.startsWith('work ')){const firm=s.firms[Number(op.line.split(' ')[1])];assert(firm&&!firm.illicit&&!firm.house,'Only lawful work is allowed in portable experiments');}
   act(s,op.line);
  }
  assert.equal(census(s).money,initial,'Currency changed during action');
  assert(s.week<=MAX_WEEKS+1,'Experiment exceeded week limit');
 }
 return s;
}
function seal(s,inputs,operations){
 const dir=mkdtempSync(join(tmpdir(),'vcs-experiment-'));
 try{
  assertProfileState(s,inputs);const path=join(dir,'state.json');save(s,path);const snapshot=readBounded(path);assert.deepEqual(load(path),s,'Checkpoint save/reload changed state');
  const body={format:'blackwater.experiment-bundle',version:2,inputs,operations,checkpoint:{week:s.week,money:census(s).money,stateHash:hash(snapshot),eventCount:s.events.length,eventHash:digest(s.events)},snapshot};
  return {...body,bundleHash:digest(body)};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
export function createBundle({revision,seed,policy,profile=''},operations){
 assertRevision(revision);assert(Number.isSafeInteger(seed)&&seed>=0&&seed<=0x7fffffff,'Invalid seed');
 assert(['full','ordinary'].includes(policy),'Unknown policy');
 validateOperations(operations);
 const selected=profileInput(policy,profile);
 const inputs={revision,runtimeFingerprint:runtimeFingerprint(),seed,policy,profile:selected.profile};
 const s=startCampaign(seed,{fullWorld:policy==='full',...selected.options});assertProfileState(s,inputs);
 return seal(execute(s,operations),inputs,operations);
}
// Envelope checks only: the supplied snapshot is inert JSON here. In
// particular, never pass untrusted state into runtime upgrade/census.
function inspectBundle(bundle){
 assert(bundle&&typeof bundle==='object'&&!Array.isArray(bundle),'Invalid bundle');
 const {bundleHash,...body}=bundle;
 assert.equal(bundleHash,digest(body),'Bundle digest differs');
 assert.deepEqual(Object.keys(body).sort(),['checkpoint','format','inputs','operations','snapshot','version']);
 assert.equal(body.format,'blackwater.experiment-bundle');assert.equal(body.version,2);
 const {inputs,checkpoint,snapshot}=body;
 assert(inputs&&typeof inputs==='object'&&!Array.isArray(inputs),'Invalid inputs');
 assert(checkpoint&&typeof checkpoint==='object'&&!Array.isArray(checkpoint),'Invalid checkpoint');
 assert.deepEqual(Object.keys(checkpoint).sort(),['eventCount','eventHash','money','stateHash','week']);
 assert(Number.isSafeInteger(checkpoint.week)&&checkpoint.week>=1&&checkpoint.week<=MAX_WEEKS+1,'Invalid checkpoint week');
 assert(Number.isSafeInteger(checkpoint.money)&&checkpoint.money>=0,'Invalid checkpoint money');
 assert(Number.isSafeInteger(checkpoint.eventCount)&&checkpoint.eventCount>=0,'Invalid event count');
 assert.deepEqual(Object.keys(inputs).sort(),['policy','profile','revision','runtimeFingerprint','seed']);
 assertRevision(inputs.revision);
 assert.equal(inputs.runtimeFingerprint,runtimeFingerprint(),'Runtime files differ');
 assert(['full','ordinary'].includes(inputs.policy));assert(Number.isSafeInteger(inputs.seed)&&inputs.seed>=0&&inputs.seed<=0x7fffffff);
 validateOperations(body.operations);
 assert(typeof snapshot==='string'&&Buffer.byteLength(snapshot)<=LIMIT,'Invalid snapshot');
 assert.equal(checkpoint.stateHash,hash(snapshot),'Checkpoint digest differs');
 const raw=JSON.parse(snapshot);
 assert(raw&&typeof raw==='object'&&!Array.isArray(raw),'Invalid snapshot object');
 assert.equal(raw.week,checkpoint.week);assert.equal(!!raw.criminalMarkets,inputs.policy==='full');assertProfileState(raw,inputs);
 assert(Array.isArray(raw.events));assert.equal(raw.events.length,checkpoint.eventCount);assert.equal(digest(raw.events),checkpoint.eventHash,'Event log differs');
 return {raw,snapshot,checkpoint};
}
// Trusted-local checkpoint validation. Use replayBundle (not this
// function) to verify an external bundle, including ones with fresh hashes.
export function validateBundle(bundle){
 const {raw,snapshot,checkpoint}=inspectBundle(bundle);
 const dir=mkdtempSync(join(tmpdir(),'vcs-import-'));
 try{const p=join(dir,'save.json');writeFileSync(p,snapshot,{flag:'wx'});const s=load(p);assert.deepEqual(s,raw,'Checkpoint migration changes state');assert.equal(census(s).money,checkpoint.money);return s;}
 finally{rmSync(dir,{recursive:true,force:true});}
}
export function replayBundle(bundle){
 inspectBundle(bundle);
 const reproduced=createBundle(bundle.inputs,bundle.operations);
 assert.equal(reproduced.checkpoint.stateHash,bundle.checkpoint.stateHash,'Replay disagrees with checkpoint');
 assert.equal(reproduced.bundleHash,bundle.bundleHash,'Replay disagrees with bundle');
 return reproduced;
}
export function resumeBundle(bundle,additional){
 // Checkpoint resume is for trusted local bundles only. Use replayBundle
 // before resuming from an externally supplied bundle.
 const s=validateBundle(bundle);const operations=validateOperations([...bundle.operations,...validateOperations(additional)]);
 return seal(execute(s,additional),bundle.inputs,operations);
}
function output(path,bundle){const bytes=JSON.stringify(bundle);assert(Buffer.byteLength(bytes)<=LIMIT,'Output exceeds bundle safety limit');writeFileSync(path,bytes,{flag:'wx'});}
function cli(args){
 const [cmd,...a]=args;
 if(cmd==='create'&&(a.length===5||a.length===6)){const [revision,seed,policy,...rest]=a;const [profile,ops,out]=rest.length===3?rest:['',...rest];output(out,createBundle({revision,seed:Number(seed),policy,profile},readJson(ops)));}
 else if(cmd==='resume'&&a.length===3){const [prior,ops,out]=a;output(out,resumeBundle(readJson(prior),readJson(ops)));}
 else if(cmd==='verify'&&a.length===1){const b=replayBundle(readJson(a[0]));console.log(JSON.stringify(b.checkpoint));}
 else throw Error('Usage: create REV SEED POLICY [PROFILE] OPS.json OUT.json | resume PRIOR.json OPS.json OUT.json | verify BUNDLE.json');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{cli(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}}

