import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {travelPlan,boardTransitRide,travelStep} from './mobility.mjs';
import {reserveActor,actionUnits,clockUnits} from './action-time.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

test('two actual named riders compete for one seat at the same departure boundary; no charge for a failed booking, no second payment at arrival',()=>{
 const s=start(),p=s.people[0],q=s.people.find(x=>x.id!==p.id&&x.rep&&!x.dead&&!x.departed&&x.locationWard===p.locationWard&&x.cash>=1),r=s.transport.routes[0];
 assert.ok(q);const money=census(s).money; r.weekly=r.capacity-1;
 const a=travelPlan(s,p,0,0),b=travelPlan(s,q,0,0);
 const t=clockUnits(s),ap=reserveActor(p,a,t),aq=reserveActor(q,b,t),pCash=p.cash,qCash=q.cash,rCash=r.cash,from=p.locationWard;
 assert.equal(boardTransitRide(s,p,ap),true);
 assert.equal(boardTransitRide(s,p,ap),true);
 assert.equal(boardTransitRide(s,q,aq),false);
 assert.equal(p.cash,pCash-r.fare);assert.equal(q.cash,qCash);assert.equal(r.cash,rCash+r.fare);assert.equal(r.weekly,r.capacity);
 assert.equal(p.locationWard,from);assert.equal(q.locationWard,from);
 assert.equal(r.riders.at(-1).source,'timed boarding');assert.equal(r.riders.at(-1).person,p.id);
 assert.equal(travelStep(s,p,ap),false,'no arrival until the actual reservation finishes');
 assert.throws(()=>travelPlan(s,q,0,0),/No available/);
 s.clock.units=ap.until;
 assert.equal(travelStep(s,p,ap),true);assert.equal(p.locationWard,0);
 assert.equal(travelStep(s,q,aq),false);assert.equal(q.locationWard,from);
 assert.equal(p.cash,pCash-r.fare);assert.equal(r.weekly,r.capacity);assert.equal(census(s).money,money);
});
test('ordinary player boards and returns on the same daily ticket but consumes two named journeys',()=>{
 const s=start(),p=s.people[0],r=s.transport.routes[0],money=census(s).money,pCash=p.cash,from=p.locationWard;
 act(s,'ride 0 0');assert.equal(p.locationWard,0);
 act(s,'ride 0 '+from);assert.equal(p.locationWard,from);
 const rows=r.riders.filter(x=>x.person===p.id&&x.source==='timed boarding');
 assert.equal(rows.length,2);assert.deepEqual(rows.map(x=>x.paid),[1,0]);assert.equal(rows.reduce((a,b)=>a+b.journeys,0),2);
 assert.equal(p.cash,pCash-r.fare);assert.equal(census(s).money,money);
});
test('ordinary NPC in flight is actually boarded, persists through mid-trip reload and arrives once',()=>{
 const s=start(),money=census(s).money;let p;
 for(let i=0;i<500&&!p;i++){
  act(s,'idle 15m');
  p=s.people.find(x=>x.id!==s.playerId&&x.schedule?.current?.boarding?.status==='boarded');
 }
 assert.ok(p,'actual ordinary scheduled omnibus passenger');
 const b=p.schedule.current.boarding,r=s.transport.routes[b.route],end=p.schedule.current.until;
 assert.equal(p.locationWard,b.from);assert.equal(b.person,p.id);assert.ok(end>clockUnits(s));
 const f=mkdtempSync(tmpdir()+'/board-reload-');
 try{
  save(s,f+'/mid.json');const t=load(f+'/mid.json');
  assert.deepEqual(t,s);
  const duration=end-clockUnits(s);act(t,'idle '+duration+'u');act(s,'idle '+duration+'u');
  assert.deepEqual(t,s);assert.equal(p.locationWard,b.to);assert.equal(census(s).money,money);
  assert.equal(r.riders.filter(x=>x.person===p.id&&x.boardedUnit===b.unit).length,1);
 }finally{rmSync(f,{recursive:true,force:true});}
});
