import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
import {start,advanceWorld,census,actMunicipalTenancy} from './game.mjs';import {enableOpeningOccupancy,openingOccupancyView,verifyOpeningOccupancy} from './opening-occupancy.mjs';import {recordedLodgingAudit} from './opening-housing.mjs';import {save,load} from './save.mjs';
const defs=JSON.parse(readFileSync(new URL('./opening-occupancy-example.json',import.meta.url),'utf8'));
for(const seed of [1851,1853])test('authored real household opening '+seed,()=>{
 const s=start(seed),money=census(s).money,physical=structuredClone(s.openingHousing),old16=structuredClone(s.people[16].residence),old18=structuredClone(s.people[18].residence),oldStreet=structuredClone(s.people[0].residence);
 const before=JSON.stringify(s);
 assert.throws(()=>enableOpeningOccupancy(s,[...defs,{...defs[0],id:'opening-unit:duplicate'}]),/Duplicate/);assert.equal(JSON.stringify(s),before);
 assert.throws(()=>enableOpeningOccupancy(s,[{...defs[0],physicalSiteId:'opening-dwelling:3:05'}]),/Invalid authored/);assert.equal(JSON.stringify(s),before);
 assert.throws(()=>enableOpeningOccupancy(s,[{...defs[0],capacity:2}]),/capacity/);assert.equal(JSON.stringify(s),before);
 assert.throws(()=>enableOpeningOccupancy(s,[{...defs[0],include:['partner']}]),/Existing family lodgers/);assert.equal(JSON.stringify(s),before);
 assert.throws(()=>enableOpeningOccupancy(s,[{id:'opening-unit:street',ward:2,capacity:1,anchor:0,include:[]}]),/without assigned lodging/);assert.equal(JSON.stringify(s),before);
 enableOpeningOccupancy(s,defs);
 assert.deepEqual(openingOccupancyView(s,s.people[13]).members,[13,14,16]);assert.deepEqual(openingOccupancyView(s,s.people[16]).members,[13,14,16]);assert.deepEqual(openingOccupancyView(s,s.people[68]).members,[68,69,333]);
 assert.equal(s.people[13].partner,14);assert.equal(s.people[14].partner,13);assert.ok(s.people[68].children.includes(333)&&s.people[333].parents.includes(68));
 assert.deepEqual(s.people[16].residence,old16);assert.deepEqual(s.people[18].residence,old18);assert.deepEqual(s.people[0].residence,oldStreet);
 assert.equal(openingOccupancyView(s,s.people[72]),null);assert.equal(openingOccupancyView(s,s.people[18]),null);
 assert.deepEqual(s.openingHousing,physical);assert.equal(census(s).money,money);assert.ok(verifyOpeningOccupancy(s));
 const a=recordedLodgingAudit(s);assert.ok(a.groups.some(g=>g.id===defs[0].id&&g.members.length===3));assert.equal(a.groups.flatMap(g=>g.members).filter(id=>id===16).length,1);
 const d=mkdtempSync(tmpdir()+'/opening-occupancy-');
 try{save(s,d+'/save');const r=load(d+'/save');assert.deepEqual(r,s);for(const w of [s,r]){advanceWorld(w,3);assert.ok(verifyOpeningOccupancy(w));assert.equal(census(w).money,money)}assert.deepEqual(r,s);assert.deepEqual(openingOccupancyView(s,s.people[13]).members,[13,14,16]);
 console.log('AUTHORED_OCCUPANTS',JSON.stringify({seed,week:s.week,units:s.openingOccupancy.units.map(u=>({unit:u.id,members:u.openingMembers.map(r=>({id:r.person,name:s.people[r.person].name,relation:r.relation}))})),money}));
 }finally{rmSync(d,{recursive:true,force:true})}
});
test('actual voluntary departure from authored occupancy for funded municipal room',()=>{
 const s=start(),q=s.people[1],money=census(s).money;
 enableOpeningOccupancy(s,[{id:'opening-unit:independent',ward:1,capacity:1,anchor:q.id,include:[]}]);
 // This explicit single-adult baseline is separate from the existing real paid municipal service.
 const unit=openingOccupancyView(s,q);assert.deepEqual(unit.members,[q.id]);
 return import('./municipal-tenure.mjs').then(({enableMunicipalTenure})=>{
  enableMunicipalTenure(s,[{id:'municipal-room:independent',ward:1,capacity:1}]);
  const cash=q.cash,town=s.town.cash,room=actMunicipalTenancy(s,q,'rentroom');
  assert.equal(q.cash,cash-8);assert.equal(s.town.cash,town+8);assert.equal(room.roomId,'municipal-room:independent');assert.equal(openingOccupancyView(s,q),null);
  assert.deepEqual(s.openingOccupancy.units[0].openingMembers.map(x=>x.person),[q.id]);assert.equal(census(s).money,money);assert.ok(verifyOpeningOccupancy(s));
  const d=mkdtempSync(tmpdir()+'/opening-occupancy-transition-');try{save(s,d+'/save');assert.deepEqual(load(d+'/save'),s)}finally{rmSync(d,{recursive:true,force:true})}
 });
});
