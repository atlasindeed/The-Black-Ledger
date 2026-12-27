import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startPrototype} from '../../reboot/prototype-profile.mjs';
import {act,census} from '../../reboot/game.mjs';
import {calendar} from '../../reboot/clock.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {step} from './bridge.mjs';
import {street,streetOrder} from './ledger.mjs';
import {currentBooking,followBooking} from './scene-time.mjs';

const hud=s=>projectPlayer(s,calendar);
const opening=startPrototype(1851);
test('The current activity shortcut stops at the same instant and full save as eleven steps',()=>{
 const s=structuredClone(opening),total=census(s).money;
 for(const cmd of ['walk 1','work 0','work 0','join 1','apply 0','rentroom','sleep 8h','idle 4h','idle 4h','idle 4h'])act(s,cmd);
 step(s);
 const ref=structuredClone(s),abandoned=structuredClone(s),booking=street(s,hud(s)).booking;
 assert.equal(booking.label,'Shift until 17:00');
 assert.equal(booking.button,'Finish shift · 2h 45 min');
 assert.deepEqual(s,ref);
 const result=streetOrder(s,hud(s),booking.line,step);
 for(let i=0;i<11;i++)step(ref);
 assert.deepEqual(s,ref);
 assert.equal(s.clock.units,164);
 assert.equal(census(s).money,total);
 assert.match(result,/Finished the shift/);
 assert(!currentBooking(s));
 assert.throws(()=>streetOrder(s,hud(s),booking.line,step),/no longer/);
 assert.deepEqual(s,ref);
 // The original interruptible wait is a different choice.
 streetOrder(abandoned,hud(abandoned),'idle 5h',step);
 assert.deepEqual(abandoned.people[0].schedule.lastInterrupted,{action:'work',unit:153});
});

test('No shortcut goes past a newly changed condition, another actor, or a weekly settlement',()=>{
 const state=structuredClone(opening);
 step(state);
 const row=currentBooking(state);
 assert(row);
 const stale=structuredClone(state);
 step(stale);
 assert.throws(()=>followBooking(stale,row.line,step),/changed/);
 for(const change of [s=>s.people[0].sick=1,s=>s.people[0].hungry=!s.people[0].hungry,s=>s.playerId=13]){
  const s=structuredClone(state);
  followBooking(s,row.line,world=>{step(world);change(world)});
  assert.equal(s.clock.units,2);
 }
 const copy=structuredClone(state);
 // A synthetic boundary isolates the stop condition. Campaign tests use
 // untouched ordinary lives and compare actual settlement through game.act.
 copy.clock.units=671;
 Object.assign(copy.people[0].schedule.current,{start:663,until:680,action:'sleep'});
 const end=currentBooking(copy);
 assert.equal(end.button,'Follow until settlement · 15 min');
 followBooking(copy,end.line,s=>{s.clock.units++});
 assert.equal(copy.clock.units,672);
});

test('Travel, lodging, food and meetings display actual time and money before committing',()=>{
 const s=structuredClone(opening);
 const choose=cmd=>{
  const row=street(s,hud(s)).options.find(x=>x.line===cmd);
  assert(row,cmd);
  return row.label;
 };
 const total=census(s).money;
 assert.match(choose('go market'),/1h$/);
 assert.match(choose('rentroom'),/8d now, 4d weekly · 1h$/);
 act(s,'go market');
 assert.equal(s.clock.units,4);
 assert.match(choose('buybread'),/3d · 30 min/);
 act(s,'buybread');
 assert.equal(s.clock.units,6);
 assert.equal(s.people[0].cash,3);
 assert.match(choose('eat'),/30 min/);
 assert.match(choose('walk 2'),/1h$/);
 assert.equal(census(s).money,total);
});
