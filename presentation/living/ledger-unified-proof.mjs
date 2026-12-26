import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';import {mkdirSync,existsSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';import {join} from 'node:path';
import {load,save} from '../../reboot/save.mjs';import {census} from '../../reboot/game.mjs';
const [dir,reference]=process.argv.slice(2);assert(dir&&reference&&!existsSync(dir),'Choose a new evidence directory and actual prototype replay path');
mkdirSync(dir,{recursive:true});const file=join(dir,'life.json'),trace=[];
const original=JSON.parse(readFileSync(join(reference,'trace.json'),'utf8'));
const normalize=s=>{const x=structuredClone(s);delete x.people[x.playerId].knownVenueFrontages;return x;};
function invoke(cmd,line='-'){
 const r=spawnSync(process.execPath,[fileURLToPath(new URL('bridge.mjs',import.meta.url)),'life',cmd,file,line,'ledger'],{encoding:'utf8',maxBuffer:12e6});
 assert.equal(r.status,0,r.stderr);const f=JSON.parse(r.stdout);assert(!f.error,f.error);return f;
}
let frame=invoke('resume'),recorded=0,money=census(load(file)).money;
assert.equal(frame.street.profile,'unified');assert.equal(frame.player.cash,6);
for(let i=0;i<40;i++){
 const current=load(file),unit=frame.player.clock.unit;
 assert.equal(census(current).money,money);
 const same=original.filter(x=>x.clock.unit===unit);
 if(same.length){
  const x=same[0];assert.deepEqual(normalize(current),load(join(reference,x.save)),x.tag);recorded++;
 }
 const order=frame.street.suggestion;
 trace.push({unit,cash:frame.player.cash,order,receipt:frame.receipt,profile:frame.street.profile,plate:frame.plate??null});
 copyFileSync(file,join(dir,String(i).padStart(2,'0')+'-'+String(unit).padStart(3,'0')+'.json'));
 if(unit===153){assert.equal(frame.plate,'tavern');assert.equal(frame.site,'site:1:00');assert(frame.actors.some(a=>a.actorId===0));}
 if(unit===216)break;
 assert(order?.line,'Guide unavailable at '+unit);
 const prior=readFileSync(file,'utf8');
 if(i===0){const r=spawnSync(process.execPath,[fileURLToPath(new URL('bridge.mjs',import.meta.url)),'life','street',file,'venue-shift site:1:00','ledger'],{encoding:'utf8'});assert(JSON.parse(r.stdout).error);assert.equal(readFileSync(file,'utf8'),prior);}
 frame=invoke('street',order.line);
 if(order.line.startsWith('venue-observe'))assert.equal(frame.player.clock.unit,unit);
 else assert(frame.player.clock.unit>unit);
}
assert.equal(frame.player.clock.unit,216);assert.equal(frame.player.cash,20);assert.equal(frame.player.home.kind,'rented');assert.equal(frame.player.location.id,frame.player.home.id);
assert.equal(frame.player.own_wage_evidence[0].paid,25);assert.equal(frame.player.food_portions,0);
const settled=load(file);assert.equal(census(settled).money,money);assert.deepEqual(invoke('resume').street,frame.street);assert.deepEqual(load(file),settled);
writeFileSync(join(dir,'trace.json'),JSON.stringify(trace,null,2));console.log('PASS integrated unified guide',trace.length,'actual snapshots',recorded,'reference checkpoint comparisons',money,frame.player.clock);
