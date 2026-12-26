import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actTransitExit,advanceWorld,census} from './game.mjs';
import {implicitRecruitmentAllowed,explicitAppointment,unappointed} from './employment.mjs';
import {prepareTransitExit} from './employment-exit.mjs';
import {clockUnits,forced,isOccupied} from './action-time.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';
test('actual NPC route resignation and timed public reapplication protect choice and do not create fares or cash',()=>{
 const s=startCampaign(1853,{appointmentExitAutonomy:true}),r=s.transport.routes[1],p=s.people[r.workers[0]],money=census(s).money;
 assert.equal(explicitAppointment(s,p),null);assert.ok(implicitRecruitmentAllowed(s,p));
 const e=actTransitExit(s,p,'transitresign');assert.equal(e.route,r.id);assert.ok(unappointed(s,p));
 const before=clockUnits(s);assert.throws(()=>actTransitExit(s,p,'transitapply 1'));const n=actTransitExit(s,p,'transitjobs');assert.equal(clockUnits(s),before+2);assert.ok(n.notices.some(n=>n.route===1));
 // Deliberately zero available reserve via a controlled removed-cash test; no modification of actual proof.
 const stale=structuredClone(s);stale.transport.routes[1].formerWageClaims=[{person:p.id,dueWeek:s.week,amount:r.cash,paid:0}];const raw=JSON.stringify(stale);assert.throws(()=>prepareTransitExit(stale,stale.people[p.id],'transitapply 1'));assert.equal(JSON.stringify(stale),raw);
 const a=actTransitExit(s,p,'transitapply 1');assert.equal(clockUnits(s),before+6);assert.equal(a.route,r.id);assert.equal(r.capacity,60);assert.equal(explicitAppointment(s,p).id,r.id);assert.ok(!implicitRecruitmentAllowed(s,p));
 const dir=mkdtempSync(join(tmpdir(),'protected-route-'));try{save(s,join(dir,'s'));const copy=load(join(dir,'s'));assert.deepEqual(copy,s);advanceWorld(s,1);advanceWorld(copy,1);assert.deepEqual(s,copy);assert.ok(!implicitRecruitmentAllowed(s,p));assert.equal(p.transitJob,r.id);assert.ok(r.workers.includes(p.id));assert.equal(census(s).money,money);for(let i=0;i<96&&(isOccupied(p,clockUnits(s))||forced(p)||!r.wards.includes(p.locationWard));i++)act(s,'idle 15m');const x=actTransitExit(s,p,'transitresign');assert.equal(x.route,r.id);assert.ok(unappointed(s,p));assert.ok(implicitRecruitmentAllowed(s,p));assert.equal(explicitAppointment(s,p),null);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('fresh sixpence actor voluntary-work profile earns actual route wage after protected appointment',()=>{
 const s=startCampaign(1853,{appointmentExitAutonomy:true}),r=s.transport.routes[1],former=s.people[r.workers[0]],p=s.people[s.playerId],money=census(s).money;
 act(s,'idle 15m');actTransitExit(s,former,'transitresign');act(s,'ride 0 3');act(s,'transitjobs');act(s,'transitapply 1');
 assert.equal(explicitAppointment(s,p).id,1);assert.ok(!implicitRecruitmentAllowed(s,p));advanceWorld(s,1);
 assert.ok(p.namedWageEvidence.at(-1).sources.some(x=>x.channel==='omnibus'&&x.employer===1&&x.paid===2));assert.equal(explicitAppointment(s,p).id,1);assert.equal(census(s).money,money);
});
