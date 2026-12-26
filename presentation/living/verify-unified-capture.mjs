// Compare actual input-driven native client playback to independently
// executed bridge route, including zero-time observer actions.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {join} from 'node:path';import {load} from '../../reboot/save.mjs';import {census} from '../../reboot/game.mjs';
const [proof,capture]=process.argv.slice(2);const json=f=>JSON.parse(readFileSync(f,'utf8'));
const trace=json(join(proof,'trace.json')),clicks=readFileSync(join(capture,'buttons.jsonl'),'utf8').trim().split('\n').map(x=>JSON.parse(x));
assert.equal(clicks.length,trace.length);
for(let i=0;i<trace.length;i++){
 const t=trace[i],c=clicks[i],stem=String(i).padStart(2,'0')+'-'+String(t.unit).padStart(3,'0')+'.json';
 assert.equal(c.unit,t.unit);assert.equal(c.cash,t.cash);assert.deepEqual(c.order,t.order);assert.equal(c.receipt,t.receipt);
 const a=load(join(proof,stem)),b=load(join(capture,stem));assert.deepEqual(a,b,'actual native state '+stem);assert.equal(census(b).money,6033006);
}
assert.deepEqual(load(join(proof,'life.json')),load(join(capture,'life.json')));
console.log('PASS',trace.length,'actual native input states exactly match independent unified ledger bridge, including current local observation, money and final save.');
