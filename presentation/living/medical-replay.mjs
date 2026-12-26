// Actual opening-to-clinic replay. Run with node from the repository root.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {load} from '../../reboot/save.mjs';
import {census} from '../../reboot/game.mjs';
const dir=mkdtempSync(join(tmpdir(),'blackwater-medical-'));
const prepare=process.argv[2]==='--prepare';
const file=prepare?resolve(process.argv[3]):join(dir,'medical.json'),here=fileURLToPath(new URL('.',import.meta.url));
const call=(script,args,extra={})=>{const r=spawnSync(process.execPath,[script,...args],{encoding:'utf8',maxBuffer:16*1024*1024,...extra});assert.equal(r.status,0,r.stderr);return r.stdout;};
const pre=['work 0','work 0','sleep 8h','work 0','idle 40h','work 0','sleep 8h','walk 0','sleep 8h'];
try{
 if(prepare&&existsSync(file))throw Error('Refusing to overwrite an existing life');
 const log=call(join(here,'../../reboot/play.mjs'),['--full-world',file],{input:[...pre,'clinic','quit',''].join('\n')});assert.doesNotMatch(log,/Rejected:/);assert.match(log,/Available now/);
 const before=load(file),p=before.people[before.playerId],money=census(before).money;
 const command=(name)=>JSON.parse(call(join(here,'bridge.mjs'),['life',name,file,'','existing']));
 const ready=command('resume');assert.equal(ready.player.medical.available,true);assert.equal(ready.player.cash,45);
 if(prepare){console.log('Prepared actual ordinary clinic appointment: '+file);process.exitCode=0;}else{
 const receipt=command('day-consultclinic');assert.match(receipt.receipt,/Consulted Forest Todd for 4d/);assert.equal(receipt.player.cash,41);
 assert.equal(receipt.player.clock.unit,ready.player.clock.unit+4);assert.equal(receipt.player.medical.lastReceipt.restAfter,1);
 const saved=load(file);assert.equal(census(saved).money,money);assert.deepEqual(command('resume').player,receipt.player);
 const rejected=command('day-consultclinic');assert.ok(rejected.error);assert.deepEqual(load(file),saved);
 console.log('PASS terminal → real staffed local consultation → actual Godot bridge → exact reload; 45d→41d, one hour');}
}finally{rmSync(dir,{recursive:true,force:true});}
