// Exercise the actual native map over a fresh unified save, rather than a
// fabricated district list or direct pressed signal.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {load,save} from '../../reboot/save.mjs';
import {startPrototype} from '../../reboot/prototype-profile.mjs';
import {act,census} from '../../reboot/game.mjs';
assert(process.argv[2],'Choose a fresh evidence directory');
const dir=resolve(process.argv[2]);mkdirSync(dir);
const file=join(dir,'life.json'),cwd=fileURLToPath(new URL('.',import.meta.url));
const reference=startPrototype(1851),money=census(reference).money;
save(reference,file);
const r=spawnSync(process.env.GODOT||'godot',['--headless','--audio-driver','Dummy','--path',cwd,'--script','verify-map-keyboard.gd','--','--ledger','--life-save',file],{
 cwd,encoding:'utf8',timeout:120000,env:{...process.env,...(process.platform==='linux'?{XDG_DATA_HOME:join(dir,'data'),XDG_CONFIG_HOME:join(dir,'config')}:{})}
});
console.log(r.stdout,r.stderr);
assert.equal(r.status,0,String(r.error||'Native map keyboard check failed'));
assert.doesNotMatch(r.stderr,/SCRIPT ERROR|^ERROR:/m);
const m=/WALKED WARD (\d+)/.exec(r.stdout);assert(m);
act(reference,'walk '+m[1]);
const observed=load(file);
assert.deepEqual(observed,reference,'keyboard Walk must match independent ordinary walk');
assert.equal(census(observed).money,money);
console.log('PASS actual map keyboard walk equals independent native world state and money');
