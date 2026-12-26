import test from 'node:test';import assert from 'node:assert/strict';import {reliefRounds,reliefView,resolveRelief} from './relief.mjs';import {makePoorhouse} from './server.mjs';import {settleTargetedRelief} from '../reboot/household-relief.mjs';import {census} from '../reboot/game.mjs';import {save,load} from '../reboot/save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const rounds=reliefRounds(1851,25),r=rounds[0],v=reliefView(r),allocation=[{recipient:v.households[0].recipient,amount:Math.min(v.budget,v.households[0].max)}];
test('actual hardship records are dated, omit private world and future, conserve the source',()=>{assert.ok(rounds.length>=3);assert.ok(v.households.length>=3);assert.equal(v.state,undefined);assert.ok(v.households.every(h=>h.document.asOf.week===r.week));const empty=resolveRelief(r,[]);assert.equal(empty.spent,0);for(const x of empty.history)assert.deepEqual(x.with,x.without);});
test('actual bounded allocation and subsequent history survive save/load; invalid instructions are atomic',()=>{const s=structuredClone(r.state),before=structuredClone(s),total=census(s).money;assert.throws(()=>settleTargetedRelief(s,r.budget,[{recipient:-1,amount:1}]));assert.deepEqual(s,before);assert.throws(()=>settleTargetedRelief(s,r.budget,[...allocation,...allocation]));assert.deepEqual(s,before);assert.throws(()=>settleTargetedRelief(s,0,allocation));assert.deepEqual(s,before);const out=resolveRelief(r,allocation),paid=settleTargetedRelief(s,r.budget,allocation);assert.equal(out.spent,allocation[0].amount);assert.equal(s.government.cash,before.government.cash-out.spent);assert.equal(census(s).money,total);assert.equal(paid.receipts.length,1);const d=mkdtempSync(tmpdir()+'/poorhouse-');try{save(s,d+'/s');assert.deepEqual(load(d+'/s'),s);assert.deepEqual(out,resolveRelief({...r,state:structuredClone(r.state)},allocation));assert.deepEqual(r.state,before);}finally{rmSync(d,{recursive:true,force:true});}});
test('actual HTTP review and award returns deterministic counterfactual',async()=>{const server=makePoorhouse(rounds);await new Promise(f=>server.listen(0,'127.0.0.1',f));const url='http://127.0.0.1:'+server.address().port;try{assert.match(await(await fetch(url)).text(),/The Poorhouse/);const rv=await(await fetch(url+'/api/round?id='+r.id)).json();assert.deepEqual(rv,v);const post=await fetch(url+'/api/allocate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,allocations:allocation})});assert.equal(post.status,200);assert.deepEqual(await post.json(),resolveRelief(r,allocation));}finally{await new Promise(f=>server.close(f));}});
test('three actual consecutive review periods carry intervention state, treasury and applicant eligibility; no-extra-award baseline never resets',async()=>{
 const {beginAdministration,administrationView,advanceAdministration}=await import('./administration.mjs');
 const {reliefSnapshot}=await import('./relief.mjs'),{advanceWorld}=await import('../reboot/game.mjs');
 const original=structuredClone(r.state),admin=beginAdministration(r),manual=structuredClone(r.state),control=structuredClone(r.state),money=census(manual).money;
 let spent=0;
 const first=administrationView(admin);assert.equal(first.period,1);assert.equal(first.review.week,r.week);assert.equal(first.periods.length,0);assert.equal(first.baseline,undefined);
 for(let period=1;period<=3;period++){
  const snapshot=reliefSnapshot(manual,r.seed),current=administrationView(admin);
  assert.deepEqual(current.review,reliefView(snapshot));assert.equal(current.period,period);assert.equal(current.treasury,manual.government.cash);
  const grants=[];let left=snapshot.budget;for(const c of snapshot.claims){const amount=Math.min(left,c.max);if(amount>0){grants.push({recipient:c.recipient,amount});left-=amount;}}
  const before=structuredClone(admin);
  assert.throws(()=>advanceAdministration(admin,period,[{recipient:-1,amount:1}]));assert.deepEqual(admin,before);
  assert.throws(()=>advanceAdministration(admin,period+1,grants));assert.deepEqual(admin,before);
  const treasuryBefore=manual.government.cash,paid=settleTargetedRelief(manual,snapshot.budget,grants);spent+=snapshot.budget-paid.remaining;
  advanceWorld(manual,2);advanceWorld(control,2);
  const next=advanceAdministration(admin,period,grants),p=next.periods.at(-1);
  assert.deepEqual(admin.choice,manual);assert.deepEqual(admin.baseline,control);
  assert.equal(p.treasuryBefore,treasuryBefore);assert.equal(p.treasuryAfterAward,treasuryBefore-p.spent);assert.equal(p.treasuryAfterPeriod,manual.government.cash);assert.equal(p.baselineTreasuryAfterPeriod,control.government.cash);
  assert.equal(p.week,r.week+2*(period-1));assert.equal(p.throughWeek,r.week+2*period);assert.equal(p.history.length,2);assert.equal(p.money,money);assert.deepEqual(p.requested,grants);assert.equal(next.cumulativeSpent,spent);
  assert.equal(p.grants.reduce((sum,g)=>sum+g.amount,0),p.spent);
  assert.equal(next.periods.length,period);assert.equal(next.finished,period===3);
 }
 assert.equal(admin.choice.week,r.week+6);assert.equal(admin.baseline.week,r.week+6);assert.equal(administrationView(admin).review,null);assert.ok(spent>0);assert.deepEqual(r.state,original);
 const final=structuredClone(admin);assert.throws(()=>advanceAdministration(admin,4,[]));assert.deepEqual(admin,final);
 console.log(JSON.stringify(admin.periods.map(p=>({period:p.period,week:p.week,throughWeek:p.throughWeek,budget:p.budget,spent:p.spent,grants:p.grants.length,treasury:p.treasuryAfterPeriod,comparisonTreasury:p.baselineTreasuryAfterPeriod}))));
});
test('actual administration HTTP carries only disclosed committed periods and enforces stale/unknown session; no awards matches baseline',async()=>{
 const {beginAdministration,advanceAdministration}=await import('./administration.mjs'),server=makePoorhouse(rounds),manual=beginAdministration(r);
 await new Promise(f=>server.listen(0,'127.0.0.1',f));const root='http://127.0.0.1:'+server.address().port;
 const post=async(path,body)=>{const resp=await fetch(root+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:resp.status,body:await resp.json()};};
 try{
  const first=await post('administration/start',{id:r.id});assert.equal(first.status,200);const session=first.body.session;
  assert.equal(first.body.period,1);assert.equal(first.body.periods.length,0);assert.equal(first.body.state,undefined);assert.equal(first.body.baseline,undefined);
  assert.equal((await post('administration/advance',{session:'not-an-actual-session',period:1,allocations:[]})).status,404);
  const invalid=await post('administration/advance',{session,period:1,allocations:[{recipient:-1,amount:1}]});assert.equal(invalid.status,400);assert.equal(invalid.body.periods,undefined);
  for(let period=1;period<=3;period++){
   const next=await post('administration/advance',{session,period,allocations:[]}),expected=advanceAdministration(manual,period,[]);
   assert.equal(next.status,200);assert.deepEqual(next.body,{session,...expected});assert.equal(next.body.periods.length,period);assert.equal(next.body.finished,period===3);
   assert.deepEqual(manual.choice,manual.baseline);for(const h of next.body.periods.at(-1).history)assert.deepEqual(h.with,h.without);
   assert.equal(next.body.choice,undefined);assert.equal(next.body.baseline,undefined);
   assert.equal((await post('administration/advance',{session,period,allocations:[]})).status,400);
  }
  const legacy=await post('allocate',{id:r.id,allocations:allocation});assert.deepEqual(legacy.body,resolveRelief(r,allocation));
 }finally{await new Promise(f=>server.close(f));}
});
