import test from'node:test';import assert from'node:assert/strict';import{startPrototype}from'./prototype-profile.mjs';import{advanceWorld,act,census}from'./game.mjs';import{affordableCommutePlan}from'./commute-choice.mjs';import{travelPlan,workWard}from'./mobility.mjs';import{save,load}from'./save.mjs';import{mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';
const start=(enabled=false)=>{const s=startPrototype(1851);s.chronologicalCommutes=true;if(enabled)s.affordableCommutes=true;return s;};
test('actual Roger Taylor chooses feasible zero-fare walk to same full shift, same actor player/tier label, no forced ride prohibition',()=>{
 const s=start(true),money=census(s).money;act(s,'idle 6h');const p=s.people[92],job=workWard(s,p),before=structuredClone(s);assert.equal(p.name,'Roger Taylor');const plan=affordableCommutePlan(s,p,job,'work');assert.equal(plan.route,null);assert.equal(plan.commuteChoice.quotedFare,1);assert.equal(plan.commuteChoice.walkWork,32);assert.equal(plan.commuteChoice.rideWork,32);assert.equal(plan.commuteChoice.expectedExtraPay,0);assert.deepEqual(s,before);
 const labels=structuredClone(s);labels.playerId=p.id;labels.people[p.id].rep=structuredClone(s.people[1].rep);assert.deepEqual(affordableCommutePlan(labels,labels.people[p.id],job,'work'),plan);
 const voluntaryRide=travelPlan(s,p,job,0);assert.equal(voluntaryRide.route,0);assert.equal(census(s).money,money);
 act(s,'idle 30m');assert.equal(p.schedule.current.action,'travel');assert.equal(p.schedule.current.route,null);assert.ok(p.lastCommuteChoice);
 const d=mkdtempSync(join(tmpdir(),'commute-choice-'));try{const f=join(d,'save');save(s,f);const q=load(f);assert.deepEqual(q,s);act(s,'idle 6h');act(q,'idle 6h');assert.deepEqual(q,s);assert.equal(census(s).money,money);}finally{rmSync(d,{recursive:true,force:true});}
});
test('actual paired first week saves a real fare while preserving recorded wages and attendance',()=>{
 const base=start(),s=start(true),money=census(s).money;advanceWorld(base,1);advanceWorld(s,1);
 for(const id of[71,92,93]){const p=s.people[id],q=base.people[id];assert.equal(p.lastCommute.workUnits,q.lastCommute.workUnits);assert.equal(p.lastCommute.workUnits,160);assert.equal(p.namedWageEvidence.find(x=>x.week===s.week).paid,q.namedWageEvidence.find(x=>x.week===base.week).paid);assert.ok(p.lastCommute.paid<q.lastCommute.paid);assert.ok(p.cash>q.cash);}
 assert.equal(census(s).money,money);assert.equal(census(base).money,money);assert.ok(s.people.some(p=>p.commuteChoiceSummary?.workDecisions>0));
});
