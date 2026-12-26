import test from 'node:test';import assert from 'node:assert/strict';
import {load,save} from '../../reboot/save.mjs';import {act,census} from '../../reboot/game.mjs';import {startPrototype} from '../../reboot/prototype-profile.mjs';
import {venueWorkView,venueWorkAction} from './venue-work.mjs';
import {fileURLToPath} from 'node:url';import {join} from 'node:path';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const root=process.env.VENUE_REPLAY_DIR||fileURLToPath(new URL('../../prototype-life-output',import.meta.url)),site='site:1:00';
const commands={
 '00-opening-sixpence':[], '01-walk-to-docks':['walk 1'], '02-first-venue-shift':['walk 1','work 0'],
 '03-second-venue-shift':['walk 1','work 0','work 0'], '04-recorded-membership':['walk 1','work 0','work 0','join 1'],
 '05-recorded-appointment':['walk 1','work 0','work 0','join 1','apply 0']
};
const read=name=>{if(process.env.VENUE_REPLAY_DIR)return load(join(root,name+'.save.json'));const s=startPrototype(1851);for(const cmd of commands[name])act(s,cmd);return s;};

const norm=s=>{const c=structuredClone(s);delete c.people[c.playerId].knownVenueFrontages;return c;};
test('actual local fictional public identity and earned venue work action use current observation and exact engine',()=>{
 const initial=read('00-opening-sixpence');assert.deepEqual(venueWorkView(initial),{nearby:[],observed:[]});
 const remote=structuredClone(initial);assert.throws(()=>venueWorkAction(initial,'observe',site),/Visit/);assert.deepEqual(initial,remote);
 const s=read('01-walk-to-docks');const cash=s.people[s.playerId].cash,unit=s.clock.units,money=census(s).money;
 assert.equal(venueWorkView(s).observed.length,0);assert.equal(venueWorkView(s).nearby[0].siteId,site);
 const before=structuredClone(s);assert.throws(()=>venueWorkAction(s,'shift',site),/current locally/);assert.throws(()=>venueWorkAction(s,'observe','site:1:01'),/Visit/);assert.deepEqual(s,before);
 const r=venueWorkAction(s,'observe',site);assert.deepEqual(r.observation,{siteId:site,name:'Night Jar',kind:'tavern',ward:1,week:s.week,unit});
 assert.equal(s.clock.units,unit);assert.equal(s.people[s.playerId].cash,cash);assert.deepEqual(norm(s),before);
 const snapshot=structuredClone(s);const row=venueWorkView(s).observed[0];assert.deepEqual(s,snapshot);assert.deepEqual(row.actions,{shift:true,affiliation:false,appointment:false});assert.ok(!/market|owner|inventory|house|trust|stock|private|\bfirm\b/.test(JSON.stringify(row)));
 for(const [action,command,expected,paid] of [['shift','work 0','02-first-venue-shift',12],['shift','work 0','03-second-venue-shift',13],['affiliation','join 1','04-recorded-membership',0],['appointment','apply 0','05-recorded-appointment',0]]){
  if(!venueWorkView(s).observed.length)venueWorkAction(s,'observe',site);
  const before=structuredClone(s);assert.throws(()=>venueWorkAction(s,'unrestricted',site),/not currently/);assert.deepEqual(s,before);
  assert.equal(venueWorkView(s).observed[0].actions[action],true);
  const expectedTerminal=norm(s);act(expectedTerminal,command);
  const out=venueWorkAction(s,action,site);assert.equal(out.actualWage,paid);assert.deepEqual(norm(s),expectedTerminal);assert.deepEqual(norm(s),read(expected));assert.equal(census(s).money,money);
  const stale=structuredClone(s);assert.throws(()=>venueWorkAction(s,action,site),/current locally/);assert.deepEqual(s,stale);
 }
 assert.ok(s.people[s.playerId].job===0);venueWorkAction(s,'observe',site);assert.equal(venueWorkView(s).observed[0].appointed,true);
 const dir=mkdtempSync(join(tmpdir(),'venue-work-proof-'));try{const path=join(dir,'save');save(s,path);assert.deepEqual(load(path),s);assert.deepEqual(venueWorkView(load(path)),venueWorkView(s));}finally{rmSync(dir,{recursive:true,force:true});}
 const alien=structuredClone(s);alien.playerId=2;assert.equal(venueWorkView(alien).observed.length,0);
 const displaced=structuredClone(s);displaced.propertySites.sites.find(x=>x.id===site).occupant=2;const prev=structuredClone(displaced);assert.equal(venueWorkView(displaced).observed.length,0);assert.throws(()=>venueWorkAction(displaced,'observe',site),/Visit/);assert.deepEqual(displaced,prev);
});
