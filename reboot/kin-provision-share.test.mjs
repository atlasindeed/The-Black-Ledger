import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {act,actShareProvision,census} from './game.mjs';import {clockUnits} from './action-time.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
function route(s,p,target){let guard=0;while(p.locationWard!==target&&guard++<16)act(s,'walk '+target);assert.equal(p.locationWard,target);}
test('actual known grandparent buys and carries a serving, spends shared time, and local child consumes it without new cash or stock',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[74],child=s.people[335],money=census(s).money,ward=child.homeWard;
 s.playerId=p.id;p.rep={};p.residence??={kind:'unrecorded'};assert.equal(p.locationWard,ward);assert.ok(s.people[76].parents.includes(p.id));
 route(s,p,3);
 const stockBefore=p.foodStock||0;act(s,'buybread');assert.equal(p.foodStock,stockBefore+1);
 child.hungry=true;const remote=structuredClone(s);assert.throws(()=>act(s,'shareprovision '+child.id),/present available hungry dependent/);assert.deepEqual(s,remote);
 route(s,p,ward);assert.equal(child.locationWard,ward);const before=clockUnits(s),cash=p.cash,stock=p.foodStock,oldNeed=structuredClone(child.wardProvision);const r=act(s,'shareprovision '+child.id);
 assert.equal(clockUnits(s),before+2);assert.equal(r.relation,'grandparent');assert.equal(r.item,'provision');assert.equal(r.paid,0);assert.equal(r.donor,p.id);assert.equal(p.foodStock,stock-1);assert.equal(child.hungry,false);assert.deepEqual(child.wardProvision,oldNeed);assert.equal(p.cash,cash);assert.equal(census(s).money,money);
 const d=mkdtempSync(join(tmpdir(),'share-prov-'));try{save(s,join(d,'save'));assert.deepEqual(load(join(d,'save')),s);}finally{rmSync(d,{recursive:true,force:true});}
 const settled=structuredClone(s);assert.throws(()=>act(s,'shareprovision '+child.id),/present available hungry dependent/);assert.deepEqual(s,settled);
});
test('ordinary NPC shared actor entry point uses identical held food and time',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[74],child=s.people[335];s.playerId=p.id;p.rep={};p.residence??={kind:'unrecorded'};route(s,p,3);act(s,'buybread');route(s,p,child.homeWard);child.hungry=true;s.playerId=0;const now=clockUnits(s),cash=census(s).money;const r=actShareProvision(s,p,'shareprovision '+child.id);assert.equal(r.recipient,child.id);assert.equal(clockUnits(s),now+2);assert.equal(census(s).money,cash);assert.equal(s.playerId,0);
});
