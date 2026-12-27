import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actMunicipalTenancy,census,advanceWorld} from './game.mjs';
import {enableMunicipalTenure,verifyMunicipalTenure,prepareMunicipalTenancy,finishMunicipalTenancy} from './municipal-tenure.mjs';
import {clockUnits,forced,isOccupied} from './action-time.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const alive=p=>p&&!p.dead&&!p.departed;
const adult=(s,p)=>alive(p)&&p.rep&&p.age>=18&&!p.sick&&!alive(s.people[p.partner])&&p.cash>=8&&!forced(p)&&!isOccupied(p,clockUnits(s));
for(const seed of [1851,1853])test('same paid timed admission for ordinary detailed player and NPC '+seed,()=>{
 const s=start(seed),p=s.people[0],q=s.people.find(q=>q.id!==p.id&&adult(s,q)&&q.locationWard!==6),money=census(s).money;
 assert.ok(q);const ward=q.locationWard;
 enableMunicipalTenure(s,[{id:'municipal-room:npc',ward,capacity:1},{id:'municipal-room:player',ward:6,capacity:1}]);
 const before=q.cash,town=s.town.cash,n=clockUnits(s),pid=s.playerId,pr=p.residence;
 const prepared=prepareMunicipalTenancy(s,q,'rentroom');assert.equal(prepared.units,4);
 assert.equal(finishMunicipalTenancy(s,q,prepared),null);assert.equal(q.cash,before);
 const room=actMunicipalTenancy(s,q,'rentroom');
 assert.equal(clockUnits(s),n+4);assert.equal(room.roomId,'municipal-room:npc');assert.equal(q.schedule.last.action,'rentroom');assert.equal(q.schedule.last.unit,n+4);assert.equal(room.admitted.unit,n+4);
 assert.deepEqual(room.members,[q.id]);assert.equal(q.cash,before-8);assert.equal(s.town.cash,town+8);assert.equal(s.playerId,pid);assert.deepEqual(p.residence,pr);
 const prior=JSON.stringify(s);assert.throws(()=>actMunicipalTenancy(s,q,'rentroom'),/available adult/);assert.equal(JSON.stringify(s),prior);
 // Player arrives by normal work and movement, then uses identical action.
 act(s,'work 12');for(let i=0;i<12&&p.locationWard!==6;i++)act(s,'walk 6');
 assert.equal(p.locationWard,6);
 const now=clockUnits(s),cash=p.cash,town2=s.town.cash,accepted=act(s,'rentroom');
 assert.equal(clockUnits(s),now+4);assert.equal(p.schedule.last.action,'rentroom');assert.equal(accepted.admitted.unit,now+4);assert.equal(accepted.roomId,'municipal-room:player');
 assert.equal(p.cash,cash-8);assert.equal(s.town.cash,town2+8);assert.deepEqual(accepted.members,[p.id]);assert.equal(verifyMunicipalTenure(s),true);
 const d=mkdtempSync(tmpdir()+'/municipal-actor-');
 try{save(s,d+'/save');const r=load(d+'/save');assert.deepEqual(r,s);
   for(const w of [s,r]){advanceWorld(w,3);assert.equal(census(w).money,money);assert.equal(verifyMunicipalTenure(w),true)}
   assert.deepEqual(r,s);
   const npc=s.social.rooms[q.id]??s.municipalTenure.closed.find(x=>x.tenant===q.id),player=s.social.rooms[p.id]??s.municipalTenure.closed.find(x=>x.tenant===p.id);
   assert.equal(npc.payments[0].payer,q.id);assert.equal(player.payments[0].payer,p.id);
   console.log('MUNICIPAL_ACTORS',JSON.stringify({seed,npc:{id:q.id,name:q.name,ward,admitted:npc.admitted,payments:npc.payments.map(x=>x.amount)},player:{id:p.id,name:p.name,ward:6,admitted:player.admitted,payments:player.payments.map(x=>x.amount)},money}));
 }finally{rmSync(d,{recursive:true,force:true})}
});
test('detailed actor restrictions, real insufficient initial funds, and absent capacity are read-only',()=>{
 const s=start(),p=s.people[0];enableMunicipalTenure(s,[{id:'municipal-room:limited',ward:6,capacity:1}]);
 let before=JSON.stringify(s);assert.throws(()=>act(s,'rentroom'),/8d/);assert.equal(JSON.stringify(s),before);
 const minor=s.people.find(p=>alive(p)&&p.age<18);assert.throws(()=>actMunicipalTenancy(s,minor,'rentroom'),/available adult/);
 const q=s.people.find(q=>q.id!==0&&adult(s,q)&&q.locationWard!==6);assert.ok(q);
 assert.throws(()=>actMunicipalTenancy(s,q,'rentroom'),/No vacant municipal/);assert.equal(JSON.stringify(s),before);
});
