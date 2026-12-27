import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,census,advanceWorld} from './game.mjs';
import {enableMunicipalTenure,availableMunicipalRoom,verifyMunicipalTenure} from './municipal-tenure.mjs';
import {recordedLodgingAudit} from './opening-housing.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const units=[{id:'municipal-room:north-1',ward:6,capacity:1}];
const move=(s,ward)=>{const p=s.people[s.playerId];for(let i=0;i<16&&p.locationWard!==ward;i++)act(s,'walk '+ward);assert.equal(p.locationWard,ward)};
for(const seed of [1851,1853])test('actual individual funded tenancy '+seed,()=>{
 const s=start(seed),p=s.people[0],money=census(s).money,opening=structuredClone(s.openingHousing);
 const before=JSON.stringify(s);assert.throws(()=>enableMunicipalTenure(s,[...units,...units]),/unique/);assert.equal(JSON.stringify(s),before);
 enableMunicipalTenure(s,units);assert.equal(Object.keys(s.social.rooms).length,0);
 act(s,'work 12');const invalid=JSON.stringify(s);assert.throws(()=>act(s,'rentroom'),/No vacant municipal room/);assert.equal(JSON.stringify(s),invalid);
 move(s,6);const cash=p.cash,town=s.town.cash;act(s,'rentroom');
 const room=s.social.rooms[p.id];assert.equal(room.roomId,units[0].id);assert.deepEqual(room.members,[0]);assert.equal(p.cash,cash-8);assert.equal(s.town.cash,town+8);
 assert.equal(room.payments[0].amount,8);assert.ok(verifyMunicipalTenure(s));assert.ok(recordedLodgingAudit(s).groups.some(g=>g.id==='room:0'));
 // Existing actual spouse with no separate consent must not be assigned to this one-person room.
 const married=s.people.find(q=>q.partner!=null&&!q.dead&&!q.departed&&!s.people[q.partner]?.dead&&!s.people[q.partner]?.departed);
 const old=JSON.stringify(s);assert.throws(()=>availableMunicipalRoom(s,married),/individual tenants/);const local=s.people.find(q=>q.id!==p.id&&!q.dead&&!q.departed&&q.age>=18&&q.locationWard===6&&q.partner==null);assert.ok(local);assert.throws(()=>availableMunicipalRoom(s,local),/No vacant municipal room/);assert.equal(JSON.stringify(s),old);
 const d=mkdtempSync(tmpdir()+'/municipal-room-');
 try{save(s,d+'/save');const r=load(d+'/save');assert.deepEqual(r,s);
   for(const w of [s,r]){advanceWorld(w,3);assert.equal(census(w).money,money);}
   assert.deepEqual(r,s);assert.ok(verifyMunicipalTenure(s));
   const corrupt=structuredClone(s);corrupt.municipalTenure.closed[0].payments[0].cashAfter++;assert.throws(()=>verifyMunicipalTenure(corrupt),/rent history/);
   assert.equal(s.social.rooms[0],undefined);assert.equal(s.people[0].residence.kind,'street');const result=s.municipalTenure.closed[0];assert.equal(result.released.reason,'rent unpaid');assert.deepEqual(result.payments.map(e=>e.amount),[8,4,4]);assert.equal(availableMunicipalRoom(s,s.people[0]).id,units[0].id);for(const e of result.payments){assert.equal(e.cashBefore-e.cashAfter,e.amount);assert.equal(e.townAfter-e.townBefore,e.amount);}
   assert.deepEqual(s.openingHousing,opening);
 }finally{rmSync(d,{recursive:true,force:true})}
});
test('legacy room unchanged and fresh restriction prevents historical retroactive allocation',()=>{
 const s=start();act(s,'work 12');move(s,6);act(s,'rentroom');const r=s.social.rooms[0];assert.deepEqual(r,{members:[0],paidUntil:2,ward:6});const before=JSON.stringify(s);assert.throws(()=>enableMunicipalTenure(s,units),/fresh campaign/);assert.equal(JSON.stringify(s),before);
});
