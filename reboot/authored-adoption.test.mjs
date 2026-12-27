import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';import {child,death} from './lives.mjs';
import {enableOpeningOccupancy,openingOccupancyView,verifyOpeningOccupancy} from './opening-occupancy.mjs';
import {recordedLodgingAudit} from './opening-housing.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
for(const seed of [1851,1853])test('actual authored child adoption retires prior occupancy, '+seed,()=>{
 const s=start(seed),money=census(s).money;
 enableOpeningOccupancy(s,[{id:'opening-unit:family',ward:0,capacity:3,anchor:68,include:['partner','minor-children']}]);
 act(s,'idle 1u');const k=s.people[333],previous=structuredClone(s.openingOccupancy),name=k.name;assert.deepEqual(openingOccupancyView(s,k).members,[68,69,333]);
 // The original three eligible wards are actually adopted with own money.
 for(const [parent,kid] of [[1,330],[2,331],[3,332]]){const p=s.people[parent],cash=p.cash;child(s,p,null,true);assert.ok(p.children.includes(kid));assert.equal(p.cash,cash-30)}
 // Control mortality only. Existing links and title transfers remain real.
 death(s,s.people[68],'controlled mortality boundary');death(s,s.people[69],'controlled mortality boundary');
 assert.ok(!k.rep&&k.parents.every(id=>s.people[id].dead));assert.equal(k.residence.kind,'authored-unit');
 if(seed===1851){const same=structuredClone(s),local=same.people[5],minor=same.people[333];assert.equal(local.homeWard,minor.homeWard);child(same,local,null,true);assert.deepEqual(minor.parents,[5]);assert.deepEqual(minor.residence,{kind:'unrecorded'});assert.equal(openingOccupancyView(same,minor),null);assert.ok(verifyOpeningOccupancy(same));assert.deepEqual(same.openingOccupancy,previous);assert.equal(census(same).money,money);}
 const adopter=s.people[15],before=adopter.cash,town=s.town.cash;assert.notEqual(adopter.homeWard,k.homeWard);
 child(s,adopter,null,true);assert.deepEqual(k.parents,[15]);assert.equal(k.homeWard,adopter.homeWard);assert.equal(k.locationWard,adopter.homeWard);
 assert.equal(adopter.cash,before-30);assert.equal(s.town.cash,town+30);assert.deepEqual(k.residence,{kind:'unrecorded'});assert.equal(openingOccupancyView(s,k),null);
 assert.deepEqual(s.openingOccupancy,previous);assert.ok(recordedLodgingAudit(s).unknown.includes(k.id));assert.ok(verifyOpeningOccupancy(s));
 const e=s.events.findLast(x=>x[2].kind==='adoption');assert.equal(e[2].openingOccupancyEnded,'opening-unit:family');assert.equal(e[2].newHomeWard,adopter.homeWard);assert.equal(e[2].currentRoom,null);
 assert.equal(census(s).money,money);const dir=mkdtempSync(tmpdir()+'/authored-adoption-');
 try{save(s,dir+'/world');assert.deepEqual(load(dir+'/world'),s)}finally{rmSync(dir,{recursive:true,force:true})}
 console.log('AUTHORED_ADOPTION',JSON.stringify({seed,child:{id:k.id,original:name,current:k.name},adopter:{id:adopter.id,name:adopter.name},wardBefore:0,wardAfter:k.homeWard,cashBefore:before,cashAfter:adopter.cash,money}));
});
