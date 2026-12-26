import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {projectPlayer} from './player_projection.mjs';
const repo=path.resolve(process.argv[2]),output=path.resolve(process.argv[3]),engine=f=>pathToFileURL(path.join(repo,'reboot',f+'.mjs')).href;
const {start,census}=await import(engine('game'));
const {calendar}=await import(engine('clock'));
const {load}=await import(engine('save'));
const {observeSiteSigns}=await import(engine('information'));
const actual=JSON.parse(fs.readFileSync(new URL('./verified-player-replay.json',import.meta.url)));
const s=start(1851),p=s.people[s.playerId];observeSiteSigns(s,p);
const before=JSON.stringify(s),opening=projectPlayer(s,calendar);assert.equal(JSON.stringify(s),before);
assert.deepEqual(opening,actual[0]);assert.equal(opening.signs.length,0);
const allowed=['schema','person','cash','food_portions','hungry','home','location','clock','ended','districts','signs'].sort();
for(const row of actual){
 assert.deepEqual(Object.keys(row).sort(),allowed);
 for(const site of row.signs)assert.deepEqual(Object.keys(site).sort(),['id','name','type','ward','open','seen_unit','seen_week','nearby'].sort());
 assert.deepEqual(Object.keys(row.person).sort(),['age','name']);
}
fs.mkdirSync(output,{recursive:true});
const file=path.join(output,'independent-terminal.json');assert.ok(!fs.existsSync(file));
const steps=['walk 3','work 12','buybread 1','eat','rentroom','sleep 8h'];
for(let i=0;i<actual.length;i++){
 const input=(i?steps[i-1]+'\n':'')+'places\nquit\n';
 const r=spawnSync(process.execPath,[path.join(repo,'reboot','play.mjs'),file,'--seed','1851'],{input,encoding:'utf8',maxBuffer:5e6});assert.equal(r.status,0);
 const state=load(file);assert.deepEqual(projectPlayer(state,calendar),actual[i]);assert.equal(census(state).money,census(s).money);
}
const changed=structuredClone(s);
changed.people[1].name='PRIVATE OTHER PERSON DO NOT RETURN';
changed.firms[12].cash+=100000;changed.firms[12].stock={secret:999};changed.firms[12].owner=1;
assert.deepEqual(projectPlayer(changed,calendar),opening);
assert.equal(JSON.stringify(actual).includes('owner'),false);
console.log('PASS strict own status/public sign schema, no private account/owner/stock/other-name leak; actual terminal save equal all seven Godot snapshots; money conserved.');
