// A second, independent life. The ordinary terminal commands form the oracle.
// The Godot verification drives real controls and cannot edit or seed the save.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {act,census} from '../../reboot/game.mjs';
import {startPrototype} from '../../reboot/prototype-profile.mjs';
import {load,save} from '../../reboot/save.mjs';
import {known} from '../../reboot/social.mjs';
import {observeVenueFrontage} from './venue-work.mjs';
import {checksum,digest,nativeSegment} from './route-proof.mjs';

const [out,...flags]=process.argv.slice(2);
assert(out&&flags.every(x=>['--graphic','--native'].includes(x)),'Provide a new directory and optionally --native or --graphic');
const root=resolve(out),graphic=flags.includes('--graphic'),native=graphic||flags.includes('--native');
mkdirSync(root);
const initial=join(root,'start.json'),site='site:1:00';
let s=startPrototype(1851),trace=[];
const total=census(s).money;
assert.equal(s.people[s.playerId].cash,6);
save(s,initial);
function order(command,opts={}){
 const before=s.clock.units;
 if(command==='venue-observe '+site)observeVenueFrontage(s,site);
 else act(s,command==='venue-shift '+site?'work 0':command);
 const p=s.people[s.playerId];
 assert.equal(census(s).money,total);
 trace.push({order:command,before,unit:s.clock.units,cash:p.cash,food:p.foodStock||0,sha256:digest(JSON.stringify(s)),...opts});
}
function doAll(...lines){for(const line of lines)order(line)}
function write(name){
 const file=join(root,name+'.json');
 save(s,file);
 assert.equal(checksum(file),trace.at(-1).sha256);
 assert.deepEqual(load(file),s);
 writeFileSync(join(root,name+'-trace.json'),JSON.stringify(trace,null,2));
 return file;
}
doAll('go market','sleep 8h','inspectcounter 12');
assert.equal(s.clock.units,37);
const fork=write('market'),forkHash=checksum(fork);
let from=fork;
if(native)from=nativeSegment({directory:join(root,'opening'),source:initial,trace,graphic,frames:[2]});
assert.equal(checksum(from),forkHash);

function branch(name,took){
 s=load(fork);
 trace=[];
 const p=s.people[s.playerId],shop=s.firms[12],quantity=shop.stock.grain;
 const atShop=['Street book','review-shoplifting 12','Cancel'];
 if(took)order('shoplifting 12',{clicks:[...atShop,'review-shoplifting 12','shoplifting 12'],preview:'decision',receipt:'1 sack of grain'});
 else order('idle 45m',{clicks:[...atShop,'Back','Time','idle 45m']});
 assert.equal(s.clock.units,40);
 assert.equal(shop.stock.grain,quantity-Number(took));
 assert.equal(p.stock?.grain??0,Number(took));
 if(took){
  const lot=s.stolenLots.find(x=>x.holder===p.id&&x.type==='person');
  assert.equal(lot.origin,shop.id);
  assert.equal(lot.owner,shop.owner);
  assert.equal(lot.item,'grain');
  assert.equal(lot.history[0].unit,40);
  const impact=shop.incidentImpacts.find(x=>x.id===lot.id);
  assert.equal(impact.subject,shop.owner);
  assert.equal(impact.stockLoss.quantity,1);
 }
 doAll('buybread','meet 21');
 assert(known(p,s.people[21]));
 assert.equal(p.knownProfiles[21].name,'Nell Morgan');
 function shift(third=false){
  doAll('walk 2','walk 1','venue-observe '+site);
  const court=s.court.cash;
  order('venue-shift '+site,third&&took?{receipt:'18d fine, 18d paid'}:{});
  assert.equal(s.court.cash-court,third&&took?18:0);
 }
 shift();
 doAll('eat','walk 2','rentroom','sleep 8h');
 assert.equal(p.residence.kind,'rented');
 assert.equal(p.homeWard,2);
 for(let day=2;day<=3;day++){
  doAll('idle 5h','go market','buybread');
  shift(day===3);
  doAll('walk 2','eat','idle 2h','sleep 8h');
 }
 assert.equal(s.clock.units,304);
 if(took){
  assert.equal(p.justiceCases[0].charge,'bootleg liquor');
  assert.equal(p.justiceCases[0].paidAtEntry,18);
  assert(p.barred>0);
 }
 for(let day=4;day<=7;day++){
  doAll('idle 4h','go market','buybread','walk 2','idle 5h','eat');
  if(day<7)order('idle 4h');
  order('sleep 8h',day===7?{receipt:took?'lost its room':'renewed the room'}:{});
 }
 assert.equal(s.clock.units,672);
 const earned=p.namedWageEvidence[0].sources.find(x=>x.channel==='casual firm'&&x.employer===0);
 assert.equal(earned.transfers,3);
 assert.equal(earned.paid,took?42:39);
 assert.equal(p.cash,took?1:12);
 assert.equal(p.record,Number(took));
 assert.equal(p.job,null);
 assert.equal(p.residence.kind,took?'street':'rented');
 assert.equal(p.foodStock,0);
 assert.equal(p.stock?.grain??0,Number(took));
 const file=write(name);
 console.log('PASS',name,trace.length,'after fork, wages',earned.paid,'cash',p.cash,'lodging',p.residence.kind,checksum(file));
 if(native){
  const end=nativeSegment({directory:join(root,name+'-native'),source:from,trace,graphic,
   frames:trace.flatMap((x,i)=>[40,46,258,672].includes(x.unit)?[i]:[])});
  assert.deepEqual(load(end),load(file));
 }
}
branch('taken',true);
branch('declined',false);
assert.equal(checksum(fork),forkHash);
assert.equal(checksum(from),forkHash);
console.log('PASS shared market',forkHash,'city money',total);
