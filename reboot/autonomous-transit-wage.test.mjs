import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {load,save} from './save.mjs';import {clockUnits,UNITS_PER_WEEK} from './action-time.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('autonomous paid worker uses actual local Saturday hour, survives partial reservation reload, does not become detailed',()=>{
 const s=startCampaign(1853,{transitWageAutonomy:true});advanceWorld(s,16);const p=s.people[121],money=census(s).money,r=s.transport.routes[p.transitJob];
 assert.equal(s.week,17);assert.equal(p.rep,undefined);assert.equal(p.hungry,true);assert.equal(p.schedule,undefined);const own=p.cash,opening=r.cash;
 advanceWorld(s,513/UNITS_PER_WEEK);assert.equal(clockUnits(s)%UNITS_PER_WEEK,513);assert.ok(s.clock.temporaryTransitActors.includes(p.id));assert.equal(p.schedule.current.action,'transitwagerequest');assert.equal(p.schedule.current.until-p.schedule.current.start,4);assert.equal(p.cash,own);assert.equal(r.wageRequests?.[p.id],undefined);
 const d=mkdtempSync(join(tmpdir(),'actual-autonomous-transit-'));try{save(s,join(d,'s'));const restored=load(join(d,'s'));assert.deepEqual(restored,s);advanceWorld(s,3/UNITS_PER_WEEK);advanceWorld(restored,3/UNITS_PER_WEEK);assert.deepEqual(restored,s);assert.equal(p.rep,undefined);assert.equal(p.schedule,undefined);assert.equal(s.clock.temporaryTransitActors,undefined);assert.equal(r.wageRequests[p.id].status,'requested');assert.equal(r.wageRequests[p.id].rate,4);assert.equal(r.wageRequests[p.id].lastPay.paid,2);assert.equal(p.cash,own);assert.equal(census(s).money,money);}finally{rmSync(d,{recursive:true,force:true});}
});
// Real unassisted owner decisions depend on actual worker hardship, which
// changes as payroll and provision timing improve. Verify the independently
// generated causal chain, not a formerly hungry actor on an old exact date.
function actualOwnerDecision(s,status,weeks){
 for(let i=0;i<weeks;i++){
  advanceWorld(s,1);
  const decision=s.events.find(e=>e[2].kind==='omnibus wage decision'&&e[2].autonomous&&e[2].status===status&&e[2].budget?.affordable===true);
  if(decision)return decision;
 }
 return null;
}
function verifyOwnerAcquisition(s,d){
 assert.ok(d,'actual funded autonomous owner decision within the scoped horizon');
 const q=s.events.find(e=>e[2].kind==='omnibus wage request'&&e[2].worker===d[2].worker&&e[0]===d[0]);
 assert.ok(q,'actual same-period worker proposal');assert.equal(q[2].autonomous.ownPay.paid,2);assert.equal(d[2].autonomous.acquired.ward,q[2].ward);assert.equal(d[2].autonomous.acquired.week,q[0]);assert.ok(d[2].autonomous.unit-q[2].unit>=2);assert.equal(d[2].unit-d[2].autonomous.unit,4);assert.equal(d[2].budget.affordable,true);assert.equal(d[2].rate,4);assert.equal(s.playerId,0);
 return q;
}
test('actual ordinary controlling owner observes independently in same local ward then funds revised native terms',()=>{
 const s=startCampaign(1853,{transitWageAutonomy:true}),money=census(s).money;
 const d=actualOwnerDecision(s,'approved',40);verifyOwnerAcquisition(s,d);
 assert.equal(d[2].autonomous.willing,true);assert.equal(d[2].terms.effectiveSettlementWeek,d[0]+2);assert.equal(census(s).money,money);
});
test('full-world startup explicitly records shared ordinary bargaining policy; legacy and explicit no-policy worlds remain unchanged',()=>{
 const normal=startCampaign(1853);assert.equal(normal.transitWageAutonomy,true);const s=startCampaign(1853,{transitWageAutonomy:false});assert.equal(s.transitWageAutonomy,undefined);assert.equal(startCampaign(1853,{fullWorld:false}).transitWageAutonomy,undefined);const money=census(s).money;advanceWorld(s,31);assert.equal(s.events.some(e=>e[2].autonomous&&['omnibus wage request','omnibus wage decision'].includes(e[2].kind)),false);assert.equal(census(s).money,money);
});
test('actual independently greedy owner can refuse even a funded offer, without invented terms',()=>{
 // Revised ordinary product accounting changes the natural hardship path;
 // seed 1852 still supplies the same independent funded refusal contract.
 const s=startCampaign(1852,{transitWageAutonomy:true}),money=census(s).money;
 const q=actualOwnerDecision(s,'refused',40);verifyOwnerAcquisition(s,q);
 assert.equal(q[2].status,'refused');assert.equal(q[2].terms,null);assert.equal(q[2].autonomous.willing,false);assert.ok(q[2].autonomous.greed>=.55&&q[2].autonomous.virtue!=='diligence');assert.equal(s.transport.routes[q[2].route].wageContracts?.[q[2].worker],undefined);assert.equal(census(s).money,money);
});
