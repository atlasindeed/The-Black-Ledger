// Actual unified save/bridge projections, then native keyboard traversal.
// Fixtures are disposable; no player save is opened or changed by the UI proof.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=resolve(process.argv[2]);
mkdirSync(dir); // refuse an existing evidence directory
const cwd=fileURLToPath(new URL('.',import.meta.url));
const save=join(dir,'life.json');
function packet(label,command,arg='-'){
 const r=spawnSync(process.execPath,[join(cwd,'bridge.mjs'),'life',command,save,arg,'ledger'],{cwd,encoding:'utf8',timeout:30000,maxBuffer:16e6});
 assert.equal(r.status,0,r.stderr);
 const p=JSON.parse(r.stdout);
 assert(!p.error,p.error);
 writeFileSync(join(dir,label+'.json'),JSON.stringify(p));
 return p;
}
const fresh=packet('fresh','resume');
assert.equal(fresh.player.clock.unit,0);
assert.equal(fresh.player.cash,6);
packet('arrival','street','go market');
const market=packet('market','street','sleep 8h');
assert.equal(market.player.clock.unit,36);
assert(market.player.local_market.counters.some(row=>row.firm===12&&!row.offer));
const quote=packet('quote','day-inspectcounter','12');
assert.equal(quote.player.clock.unit,37);
assert(quote.player.local_market.counters.some(row=>row.firm===12&&row.offer.maxBuy>0&&row.offer.maxSell===0));
const before=readFileSync(save);
const result=spawnSync(process.env.GODOT||'godot',['--headless','--audio-driver','Dummy','--path',cwd,'--script','verify-keyboard.gd'],{
 cwd,encoding:'utf8',timeout:120000,
 env:{...process.env,LEDGER_KEYBOARD_DIR:dir,...(process.platform==='linux'?{XDG_DATA_HOME:join(dir,'data'),XDG_CONFIG_HOME:join(dir,'config')}:{})}
});
console.log(result.stdout,result.stderr);
assert.equal(result.status,0,String(result.error||'Native keyboard proof failed'));
assert.doesNotMatch(result.stderr,/SCRIPT ERROR|^ERROR:/m);
assert.deepEqual(readFileSync(save),before,'Observation and keyboard traversal must not change the save');
console.log('PASS exact save bytes; actual unified projections at 0, 36 and 37 units');
