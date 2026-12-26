import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from '../reboot/campaign-start.mjs';import {act,census} from '../reboot/game.mjs';import {dispatchCases,score,bestPlan} from './dispatch.mjs';import {buildDispatchArchive,makeDispatch} from './server.mjs';
import {wardRoundTripUnits,homeWard,workWard} from '../reboot/mobility.mjs';
const s=startCampaign(1851),money=census(s).money;act(s,'idle 72h');const before=structuredClone(s),c=dispatchCases(s).find(x=>x.routeId===1);
test('actual recorded 15 remaining boardings and 23 workers are projected without mutating state',()=>{
 assert.ok(c);assert.equal(c.seats,15);assert.equal(c.people.length,23);assert.equal(c.people.filter(p=>!p.canWalk&&p.canRide).length,5);
 const route=s.transport.routes[c.routeId];assert.equal(c.seats,route.capacity-route.weekly);assert.equal(c.fare,route.fare);
 for(const p of c.people){const real=s.people[p.id];assert.equal(p.walkUnits,wardRoundTripUnits(homeWard(s,real),workWard(s,real)));assert.equal(p.canRide,real.cash>=route.fare);}
 assert.deepEqual(s,before);assert.equal(census(s).money,money);
});
test('actual finite day budget rejects impossible walks, oversold round trips, and incomplete manifest',()=>{
 const baseline=Object.fromEntries(c.people.map(p=>[p.id,p.canWalk?'walk':'miss']));
 const needsRide=c.people.find(p=>!p.canWalk&&p.canRide);assert.throws(()=>score(c,{...baseline,[needsRide.id]:'walk'}),/cannot fit/);
 const over=Object.fromEntries(c.people.map(p=>[p.id,p.canRide?'ride':p.canWalk?'walk':'miss']));assert.throws(()=>score(c,over),/Too many/);assert.throws(()=>score(c,{}),/Assign each/);
 const optimal=bestPlan(c);assert.equal(optimal.worked,23);assert.equal(optimal.used,14);assert.equal(optimal.remaining,1);assert.ok(optimal.score>score(c,baseline).score);assert.deepEqual(s,before);
});
test('two actual four-week archives replay deterministically and HTTP grader uses true cases',async()=>{
 for(const seed of [1851,1853]){const a=buildDispatchArchive(seed,28),b=buildDispatchArchive(seed,28);assert.deepEqual(a,b);assert.ok(a.length>0);for(const x of a){const best=bestPlan(x);assert.ok(best.used<=x.seats&&best.worked<=x.people.length);}}
 const app=makeDispatch([c]);await new Promise(r=>app.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+app.address().port;
 try{assert.match(await(await fetch(url)).text(),/The Last Train/);const v=await(await fetch(url+'/api/round?id='+encodeURIComponent(c.id))).json();assert.deepEqual(v,c);const body={id:c.id,choices:Object.fromEntries(bestPlan(c).rows.map(r=>[r.id,r.mode]))};const r=await(await fetch(url+'/api/grade',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();assert.equal(r.optimal,true);assert.equal(r.result.worked,23);}
 finally{await new Promise(r=>app.close(r));}
});
test('actual submitted and benchmark allocations expose only recorded constraints and comparative rows after valid grading',async()=>{
 const {dispatchAudit}=await import('./dispatch.mjs');
 const walkOnly=Object.fromEntries(c.people.map(p=>[p.id,p.canWalk?'walk':'miss'])),result=score(c,walkOnly),best=bestPlan(c),audit=dispatchAudit(c,result,best);
 assert.equal(audit.submitted.worked,18);assert.equal(audit.benchmark.worked,23);assert.equal(audit.comparison.additionalShifts,5);
 assert.equal(audit.submitted.spareReturnTrips,7);assert.equal(audit.benchmark.unpairedBoardings,1);
 for(const w of audit.workers){
  const actual=c.people.find(x=>x.id===w.id),real=s.people[w.id];assert.ok(actual);
  assert.equal(w.constraints.fareAffordable,real.cash>=c.fare);assert.equal(w.constraints.rideTimeFits,c.ordinaryUnits+actual.rideUnits<=c.dayUnits);
  assert.equal(w.constraints.canRide,actual.canRide);assert.equal(w.submitted.mode,walkOnly[w.id]);
  assert.equal(w.benchmark.mode,best.rows.find(x=>x.id===w.id).mode);
  assert.equal(w.benchmark.boardings,w.benchmark.mode==='ride'?2:0);
  assert.equal(w.submitted.remainingMinutes,w.submitted.completes?(c.dayUnits-c.ordinaryUnits-result.rows.find(x=>x.id===w.id).units)*15:null);
  assert.equal(w.constraints.cash,undefined);assert.equal(w.benchmark.departureTime,undefined);
 }
 assert.ok(audit.workers.filter(w=>!w.submitted.completes).every(w=>w.submitted.constraint.includes('two boardings remain')&&w.benchmark.completes));
 assert.equal(audit.submitted.boardings,audit.workers.reduce((n,w)=>n+w.submitted.boardings,0));
 assert.equal(audit.benchmark.fares,audit.workers.reduce((n,w)=>n+w.benchmark.paid,0));
 // Different actual seed has an unavoidable shortfall, not a guaranteed optimum for all workers.
 const tight=buildDispatchArchive(1853,28).find(x=>x.people.length===18&&x.seats===4);assert.ok(tight);
 const optimal=bestPlan(tight),tightAudit=dispatchAudit(tight,optimal,optimal);
 assert.equal(tightAudit.benchmark.worked,16);assert.equal(tightAudit.benchmark.missed,2);
 assert.ok(tightAudit.workers.some(w=>!w.benchmark.completes&&w.benchmark.constraint.includes('fewer than two')));
 // API only reveals comparison after a real valid assignment.
 const app=makeDispatch([c]);await new Promise(r=>app.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+app.address().port;
 const grade=async choices=>{const r=await fetch(root+'/api/grade',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:c.id,choices})});return {status:r.status,body:await r.json()};};
 try{
  const initial=await(await fetch(root+'/api/round?id='+encodeURIComponent(c.id))).json();assert.equal(initial.audit,undefined);assert.equal(initial.best,undefined);
  const invalid=await grade({});assert.equal(invalid.status,400);assert.equal(invalid.body.audit,undefined);assert.equal(invalid.body.best,undefined);
  const actual=await grade(walkOnly);assert.equal(actual.status,200);assert.deepEqual(actual.body.audit,audit);assert.equal(actual.body.optimal,false);
  const after=await(await fetch(root+'/api/round?id='+encodeURIComponent(c.id))).json();assert.deepEqual(after,initial);
 }finally{await new Promise(r=>app.close(r));}
 assert.deepEqual(s,before);
});
