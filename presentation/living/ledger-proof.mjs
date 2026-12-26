import {itinerary,policies} from './ledger.mjs';
import {startCampaign} from '../../reboot/campaign-start.mjs';
import {act,census} from '../../reboot/game.mjs';
import {load} from '../../reboot/save.mjs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdirSync,copyFileSync,writeFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=process.argv[2];assert(dir&&!existsSync(dir),'Choose a new evidence directory');
mkdirSync(dir,{recursive:true});
const file=dir+'/life.json';
function invoke(cmd,line='-'){
 const r=spawnSync(process.execPath,[fileURLToPath(new URL('bridge.mjs',import.meta.url)),'life',cmd,file,line,'ledger-legacy'],{encoding:'utf8',maxBuffer:8e6});
 assert.equal(r.status,0,r.stderr);
 const f=JSON.parse(r.stdout);assert(!f.error,f.error);return f;
}
let frame=invoke('resume'), trace=[];
const s=startCampaign(1851,policies),money=census(s).money;
assert.equal(frame.player.cash,6);
for(const [unit,line] of itinerary){
 assert.equal(frame.player.clock.unit,unit);
 assert.equal(frame.street.suggestion?.line,line);
 if(unit===80){assert(!frame.street.people.find(q=>q.id===2).name);assert(!frame.street.duties.length);}
 if(unit===420)assert.equal(s.propertySites.sites.find(t=>t.occupant===s.people[0].dutyRecords[0].firm).id,'site:2:00');
 copyFileSync(file,dir+'/'+unit+'.json');
 act(s,line);
 frame=invoke('street',line);
 const record={unit,line,clock:frame.player.clock,cash:frame.player.cash,ward:frame.player.location.name,home:frame.player.home.kind,food:frame.player.food_portions,receipt:frame.receipt,duty:frame.street.duties.at(-1)};
 trace.push(record);console.log(unit,line,record.cash,record.receipt);
 assert.equal(census(load(file)).money,money);
 assert.equal(frame.player.cash,s.people[0].cash);
}
assert.equal(frame.player.cash,7);
assert.equal(frame.player.home.kind,'rented');
assert.equal(frame.player.location.id,frame.player.home.id);
assert.equal(frame.street.duties[0].wage,12);
assert.equal(frame.street.duties[0].incident.status,'awaiting review');
assert.deepEqual(invoke('resume').street,frame.street);
assert.equal(JSON.stringify(load(file))===JSON.stringify(s),true,"continuous and save-backed route must agree exactly");
writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));
console.log('PASS',money,frame.player.clock);
