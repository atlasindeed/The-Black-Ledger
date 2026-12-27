// Reopen a real scheduled shift midway through the sixpence opening.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {load,save} from '../../reboot/save.mjs';
import {act,census} from '../../reboot/game.mjs';
import {startPrototype} from '../../reboot/prototype-profile.mjs';
import {step} from './bridge.mjs';
import {observeVenueFrontage} from './venue-work.mjs';
import {currentBooking} from './scene-time.mjs';
import {nativeSegment,digest} from './route-proof.mjs';
const [output,mode]=process.argv.slice(2);
assert(output&&(!mode||mode==='--graphic'),'Provide a new directory and optionally --graphic');
const dir=resolve(output),source=join(dir,'on-duty.json');
mkdirSync(dir);
const s=startPrototype(1851),money=census(s).money,actor=s.people[s.playerId];
act(s,'walk 1');
for(const line of ['work 0','work 0','join 1','apply 0']){
 observeVenueFrontage(s,'site:1:00');
 act(s,line);
}
for(const line of ['rentroom','sleep 8h','idle 4h','idle 4h','idle 4h'])act(s,line);
step(s);
assert.equal(s.clock.units,153);
assert.equal(actor.schedule.current.action,'work');
save(s,source);
const booking=currentBooking(s);
for(let i=0;i<11;i++)step(s);
assert.equal(s.clock.units,164);
assert.equal(census(s).money,money);
const sha256=digest(JSON.stringify(s));
const trace=[{order:booking.line,preview:'working',receipt:'Finished the shift',unit:s.clock.units,cash:actor.cash,sha256}];
const file=nativeSegment({directory:join(dir,'native'),source,trace,frames:[0],graphic:!!mode});
assert.deepEqual(load(file),s);
console.log('PASS',booking.label,'in one activation compared with eleven ticks',sha256);
