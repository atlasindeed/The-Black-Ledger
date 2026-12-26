// Native pointer replay. Private working copies and captures live outside git.
import {strict as assert} from 'node:assert';
import {spawnSync} from 'node:child_process';
import {mkdirSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {load,save} from '../../reboot/save.mjs';
import {act,census} from '../../reboot/game.mjs';
import {startPrototype} from '../../reboot/prototype-profile.mjs';

const dir=resolve(process.argv[2]);
mkdirSync(dir);
const cwd=fileURLToPath(new URL('.',import.meta.url));
const path=join(dir,'life.json');
const state=startPrototype(1851),money=census(state).money;
save(state,path);
function run(extra=[]){
 const args=[...(process.argv.includes('--headless')?['--headless']:[]),
  '--audio-driver','Dummy','--resolution','1280x720','--script','verify-browser.gd',
  '--','--ledger','--relief','--life-save',path,...(process.argv.includes('--reduced-motion')?['--reduced-motion']:[]),...extra];
 const result=spawnSync(process.env.GODOT||'godot',args,{cwd,encoding:'utf8',timeout:300000,
  env:{...process.env,LEDGER_TEST_DIR:dir}});
 console.log(result.stdout,result.stderr);
 assert.equal(result.status,0,String(result.error||'Native browser failed'));
 assert.doesNotMatch(result.stderr,/SCRIPT ERROR|SHADER ERROR|^ERROR:/m);
}
function compare(label,...commands){
 for(const command of commands)act(state,command);
 const observed=load(join(dir,label+'.json'));
 assert.deepEqual(observed,state,label);
 assert.equal(census(observed).money,money);
 console.log('MATCH',label,state.clock.units,state.people[state.playerId].cash);
}
if (process.argv.includes('--opening')){
 const ref=join(dir,'terminal'),bridge=join(dir,'reference');
 for(const argv of [['../../tools/replay-prototype-day.mjs',ref],['ledger-unified-proof.mjs',bridge,ref]]){
  const result=spawnSync(process.execPath,argv,{cwd,encoding:'utf8',timeout:180000});
  assert.equal(result.status,0,result.stderr);
 }
 run(['--opening']);
 const saves=readdirSync(bridge).filter(f=>/^\d\d-\d{3}\.json$/.test(f));
 assert.equal(saves.length,34);
 for (const file of saves)assert.deepEqual(load(join(dir,file)),load(join(bridge,file)),file);
 console.log('MATCH all 34 context-led saves with independent verified opening');
} else {
 run();
 compare('square','go market','sleep 8h');
 compare('terms','inspectcounter 12');
 if(!process.argv.includes('--reduced-motion')&&!process.argv.includes('--headless')) compare('turn');
 compare('portrait');
 compare('purchase','localbuy 12 1');
 run(['--continue']);
 compare('resale','localsell 12 1');
}
