import test from 'node:test';
import assert from 'node:assert/strict';
import {start,advanceWorld,act,actTransitWage,actTransitExit,census} from './game.mjs';
import {clockUnits,isOccupied,forced} from './action-time.mjs';
import {expansionOpportunity} from './transit-expansion.mjs';
import {employmentConflicts} from './employment.mjs';
import {assessOrdinaryOpportunity} from './ordinary-opportunity.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import{join}from'node:path';
function opening(seed=1851){const s=start(seed);s.chronologicalCommutes=true;s.transitExpansion=true;advanceWorld(s,1);return s;}
const available=(s,p)=>p&&!p.sick&&!isOccupied(p,clockUnits(s))&&(!p.schedule||!forced(p));
function reviewTime(s,p){for(let i=0;i<40&&!available(s,p);i++)act(s,'idle 15m');assert.ok(available(s,p));}
test('actual private owner review/authorization shares player/NPC action boundary and does not create seats',()=>{
 const s=opening(),r=s.transport.routes[1],p=s.people[r.owner],money=census(s).money;
 assert.ok(expansionOpportunity(s,p,r));reviewTime(s,p);
 assert.throws(()=>actTransitWage(s,p,'transitexpand 1'),/Review the current/);assert.throws(()=>actTransitWage(s,p,'transitcapacity 0'),/No funded/);
 const player=structuredClone(s);player.playerId=p.id;
 const npcResult=actTransitWage(s,p,'transitcapacity 1'),playerResult=act(player,'transitcapacity 1');
 assert.equal(npcResult.status,'capacity reviewed');assert.deepEqual(npcResult,playerResult);
 const npcApproval=actTransitWage(s,p,'transitexpand 1'),playerApproval=act(player,'transitexpand 1');assert.deepEqual(npcApproval,playerApproval);
 assert.equal(r.capacity,90);assert.equal(r.workers.length,3);assert.equal(census(s).money,money);assert.equal(census(player).money,money);
});
test('new local applicant actually accepts a posted vacancy; no additional seats before paid work; exact reload',()=>{
 const s=opening(),r=s.transport.routes[1],owner=s.people[r.owner],money=census(s).money;reviewTime(s,owner);actTransitWage(s,owner,'transitcapacity 1');actTransitWage(s,owner,'transitexpand 1');
 const applicant=s.people.find(p=>p.rep&&r.wards.includes(p.locationWard)&&available(s,p)&&assessOrdinaryOpportunity(s,p,{owner:owner.id,allowWard:false}).eligible);assert.ok(applicant);
 actTransitExit(s,applicant,'transitjobs');assert.ok(applicant.knownTransitJobs[r.id]);actTransitExit(s,applicant,'transitapply 1');assert.equal(applicant.transitJob,1);assert.ok(r.workers.includes(applicant.id));assert.equal(r.capacity,90);assert.equal(r.capacityExpansion.activatedWeek,undefined);assert.deepEqual(employmentConflicts(s),[]);
 const d=mkdtempSync(join(tmpdir(),'transit-growth-'));try{let f=join(d,'save.json');save(s,f);const copy=load(f);assert.deepEqual(copy,s);const coarse=structuredClone(s);delete coarse.people[applicant.id].rep;advanceWorld(coarse,1);assert.equal(coarse.people[applicant.id].physicalCommute?.scheduleKey,'transit:1');assert.ok((coarse.people[applicant.id].schedule?.lastWeekWork?.['transit:1']||0)>0);assert.equal(coarse.transport.routes[1].capacity,120);assert.equal(census(coarse).money,money);advanceWorld(s,1);advanceWorld(copy,1);assert.deepEqual(copy,s);assert.equal(census(s).money,money);assert.equal(r.capacity,120);assert.ok(r.capacityExpansion.activatedWeek);assert.ok(applicant.namedWageEvidence.some(w=>w.sources.some(x=>x.channel==='omnibus'&&x.employer===r.id&&x.paid>0)));}finally{rmSync(d,{recursive:true,force:true});}
});
test('autonomous owners and applicants respond to recorded demand in two genuine starts; public route is not privately expanded',()=>{
 for(const seed of[1851,1853]){const s=opening(seed),money=census(s).money;advanceWorld(s,5);const [publicRoute,r]=s.transport.routes;assert.equal(publicRoute.capacity,90);assert.equal(r.capacity,120);assert.equal(r.lastWeekRides,120);assert.equal(r.workers.length,4);assert.equal(r.capacityExpansion.by,r.owner);assert.ok(r.workers.includes(r.capacityExpansion.worker));assert.deepEqual(employmentConflicts(s),[]);assert.ok(r.lastRevenue>r.lastWages);assert.equal(census(s).money,money);}
});
