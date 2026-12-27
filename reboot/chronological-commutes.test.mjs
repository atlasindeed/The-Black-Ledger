import test from 'node:test';
import assert from 'node:assert/strict';
import {start,advanceWorld,census} from './game.mjs';
import {advanceUnits} from './clock.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const actor=128;
const physical=()=>{const s=start();s.chronologicalCommutes=true;return s;};
const noSettlement=()=>{throw Error('unexpected week settlement');};
const actorRides=(s,id)=>s.transport.routes.flatMap(r=>r.riders.filter(x=>x.person===id).map(x=>({...x,route:r.id}))).sort((a,b)=>a.boardedUnit-b.boardedUnit);
test('opening named commuters board real scarce service during the week and receive only recorded attendance',()=>{
 const base=start(),s=physical(),money=census(s).money;
 advanceWorld(base,1);advanceWorld(s,1);
 assert.equal(census(s).money,money);
 assert.ok(base.transport.routes.every(r=>r.lastWeekRides===r.capacity&&r.lastRiders.every(x=>x.source==='timed boarding')));
 for(const route of s.transport.routes){
  assert.equal(route.lastWeekRides,route.capacity);
  assert.ok(route.lastRiders.some(x=>!s.people[x.person].rep&&x.source==='timed boarding'));
  assert.ok(route.lastRiders.every(x=>x.source==='timed boarding'));
  assert.equal(route.lastRevenue,route.lastRiders.reduce((n,x)=>n+x.paid,0));
  assert.ok(route.lastDisplacedJourneys.length>0);
 }
 for(const id of [128,193,254,256,257]){
  assert.equal(base.people[id].lastCommute.days,0);
  const p=s.people[id],c=p.lastCommute;assert.equal(c.mode,'timed');assert.ok(c.workUnits>0&&c.workUnits<160);assert.equal(c.attendance,c.workUnits/160);
  assert.ok(p.namedWageEvidence.at(-1).paid>0);
  assert.equal(c.paid,s.transport.routes.flatMap(r=>r.lastRiders).filter(x=>x.person===id).reduce((n,x)=>n+x.paid,0));
 }
});
test('actual same cross-ward worker has identical first day when detailed or coarse, and a save resumes while on the bus',()=>{
 const s=physical(),q=physical(),player=physical(),p=s.people[actor];player.playerId=actor;q.people[actor].rep=structuredClone(q.people[1].rep);
 const money=census(s).money;
 advanceUnits(s,noSettlement,26,null,true);advanceUnits(q,noSettlement,26,null,true);advanceUnits(player,noSettlement,26,null,true);
 assert.equal(p.locationWard,7);assert.equal(p.schedule.current.action,'travel');assert.equal(p.schedule.current.boarding.status,'boarded');
 assert.deepEqual(p.physicalCommute,q.people[actor].physicalCommute);assert.deepEqual(actorRides(s,actor),actorRides(q,actor));
 assert.deepEqual(p.physicalCommute,player.people[actor].physicalCommute);assert.deepEqual(actorRides(s,actor),actorRides(player,actor));
 const dir=mkdtempSync(join(tmpdir(),'chronological-commutes-'));try{
  const path=join(dir,'save.json');save(s,path);const copy=load(path);
  advanceUnits(s,noSettlement,70,null,true);advanceUnits(copy,noSettlement,70,null,true);advanceUnits(q,noSettlement,70,null,true);
  assert.deepEqual(s,copy);assert.equal(census(s).money,money);
  assert.equal(p.locationWard,7);assert.equal(p.physicalCommute.workByDay[1],32);assert.deepEqual(p.physicalCommute,q.people[actor].physicalCommute);
  assert.deepEqual(actorRides(s,actor),actorRides(q,actor));
  advanceWorld(s,1);advanceWorld(copy,1);assert.deepEqual(s,copy);assert.equal(census(s).money,money);assert.equal(p.lastCommute.mode,'timed');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
