// Continue the actual sixpence opening. Reopen the same last-market choice in
// two independent native processes. No profile edits, grants, or synthetic stock.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {load,save} from '../../reboot/save.mjs';
import {act,census} from '../../reboot/game.mjs';
import {calendar} from '../../reboot/clock.mjs';
import {known} from '../../reboot/social.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {step} from './bridge.mjs';
import {street} from './ledger.mjs';
import {nativeSegment,checksum,digest} from './route-proof.mjs';

const [opening,out,...flags]=process.argv.slice(2);
assert(opening&&out&&flags.every(x=>['--native','--graphic','--compact','--bookings'].includes(x)),
 'Pass the real unit-216 save and a new output directory, optionally --native or --graphic, --compact and --bookings');
const root=resolve(out), source=resolve(opening), inputHash=checksum(source);
const bookings=flags.includes('--bookings'), choiceUnit=bookings?600:598;
const compact=flags.includes('--compact'),graphic=flags.includes('--graphic');
mkdirSync(root);
copyFileSync(source,join(root,'life.json'));
let s=load(source),p=s.people[s.playerId];
const money=census(s).money;
assert.equal(s.clock.units,216);
assert.equal(p.cash,20);
assert(!known(p,s.people[16]));
const trace=[];
let alternate=false;
function play(...orders){
 for(const order of orders){
  const before=s.clock.units;
  const menu=street(s,projectPlayer(s,calendar));
  const booking=bookings&&menu.booking?.line===order;
  assert(booking||menu.options.some(o=>o.line===order),order+' unavailable at '+before);
  // Independent oracle always uses individual ticks, including settlement.
  if(booking){
   const end=Number(order.split(' ')[2]);
   while(s.clock.units<end)step(s);
  }else if(order==='step')step(s);else act(s,order);
  assert.equal(census(s).money,money);
  const unit=s.clock.units;
  const file=(alternate?'extra-':'state-')+trace.length+'.json';
  const keep=!compact||[230,choiceUnit,672].includes(unit);
  if(keep)save(s,join(root,file));
  trace.push({order,before,unit,cash:p.cash,food:projectPlayer(s,calendar).food_portions,
   sha256:digest(JSON.stringify(s)),...(keep?{file}:{})});
 }
}
function follow(n){
 const until=s.clock.units+n;
 while(s.clock.units<until){
  const reservation=bookings&&street(s,projectPlayer(s,calendar)).booking;
  play(reservation&&Number(reservation.line.split(' ')[2])<=until?reservation.line:'step');
 }
 if(bookings&&until<672)assert(!p.schedule.current,'Do not interrupt a reservation');
}
play('go market','buybread','meet 16','buybread','walk 2','walk 1','eat');
assert(known(p,s.people[16]));
follow(18);
play('idle 5h','sleep 8h','idle 5h','eat');
follow(bookings?16:14);
play('idle 5h','sleep 8h','go market','buybread','buybread','walk 2','walk 1','eat');
follow(bookings?28:24);
play(bookings?'idle 4h':'idle 5h','sleep 8h','idle 5h','eat','idle 4h','idle 5h','sleep 8h','go market','buybread');
assert.equal(s.clock.units,choiceUnit);
const fork=join(root,trace.at(-1).file),prefix=trace.slice(),forkHash=checksum(fork);
function finish(extra){
 alternate=extra;
 trace.length=prefix.length;
 s=load(fork);
 p=s.people[s.playerId];
 assert.equal(digest(JSON.stringify(s)),forkHash);
 if(extra)play('buybread');
 else if(bookings)play('eat');
 else follow(2);
 play('walk 2','walk 1');
 if(extra||!bookings)play('eat');
 play('idle 5h','idle 2h','sleep 8h');
 if(!extra||!bookings)follow(2);
 const h=projectPlayer(s,calendar);
 assert.equal(s.clock.units,672);
 assert.equal(h.home.kind,'rented');
 assert.equal(p.locationWard,h.home.id);
 assert.equal(p.job,0);
 assert.equal(h.hungry,false);
 assert(s.events.some(([, ,e])=>e?.kind==="lodging rent"&&e.unit===672&&e.cost===4&&e.actors.includes(p.id)));
 assert.equal(h.cash,extra?10:13);
 assert.equal(h.food_portions,extra?1:0);
 assert(known(p,s.people[16]));
 assert(p.namedWageEvidence.some(w=>w.sources.some(x=>x.channel==='standing firm'&&x.employer===0&&x.paid===12)));
 assert.deepEqual(load(join(root,trace.at(-1).file)),s);
 console.log('PASS',s.clock.units,h.cash,h.food_portions,h.home,trace.length,trace.at(-1).sha256);
 writeFileSync(join(root,extra?'extra.json':'route.json'),JSON.stringify(trace,null,2));
 return trace.slice(prefix.length);
}
const normal=finish(false),extra=finish(true);
assert.notEqual(normal.at(-1).sha256,extra.at(-1).sha256);
if(graphic||flags.includes('--native')){
 const atMarket=nativeSegment({directory:join(root,'week'),source,trace:prefix,graphic,frames:[2,7,bookings?prefix.length-2:46,prefix.length-1]});
 assert.equal(checksum(atMarket),forkHash);
 for(const [name,tail] of [['keep',normal],['buy',extra]]){
  const end=nativeSegment({directory:join(root,name),source:atMarket,trace:tail,graphic,frames:[0,tail.length-1]});
  assert.deepEqual(load(end),load(join(root,tail.at(-1).file)));
 }
}
assert.equal(checksum(source),inputHash);
assert.equal(checksum(fork),forkHash);
console.log('opening',inputHash,'choice',forkHash);
