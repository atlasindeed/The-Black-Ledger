import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actReliefClaim,census} from './game.mjs';
import {observeHouseholdNeed,targetedReliefClaims,settleTargetedRelief} from './household-relief.mjs';
import {civicWeek} from './civic.mjs';
import {pay} from './market.mjs';
import {load,save} from './save.mjs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
const total=6033006;
function impoverish(s,p){pay(p,s.town,p.cash,'controlled household funds');p.hungry=true;}
function miss(s,p){p.hungry=true;p.wardProvision={week:s.week,ward:p.homeWard,fulfilled:false,source:null,payer:p.id,paid:0};}
function eligibleAdult(s){return s.people.find(p=>!p.dead&&!p.departed&&!p.rep&&p.age>=65&&p.partner==null);}
function measure(s,p,weeks){for(let i=0;i<weeks;i++){s.week++;miss(s,p);observeHouseholdNeed(s);}}
test('only persistent current genuinely unfunded need gets limited actual appropriation, no automatic food or duplicate receipt',()=>{
 const s=startCampaign(),p=eligibleAdult(s);assert.ok(p);impoverish(s,p);
 measure(s,p,1);assert.equal(targetedReliefClaims(s).length,0);
 measure(s,p,2);const c=targetedReliefClaims(s).find(q=>q.recipient===p.id);assert.equal(c.misses,3);
 const cash=p.cash,gov=s.government.cash;const r=settleTargetedRelief(s,5);
 assert.equal(r.receipts[0].amount,5);assert.equal(p.cash,cash+5);assert.equal(s.government.cash,gov-5);assert.equal(p.hungry,true);assert.equal(p.wardProvision.fulfilled,false);
 assert.equal(settleTargetedRelief(s,5).receipts.length,0);assert.equal(census(s).money,total);
});
test('wealthy, liquid savings, held food, departed or nonlocal records cannot receive targeted relief',()=>{
 const s=startCampaign(),p=eligibleAdult(s);impoverish(s,p);measure(s,p,3);
 const row=structuredClone(p.householdNeed);
 pay(s.town,p,4,'actual available funds');assert.equal(targetedReliefClaims(s).some(q=>q.recipient===p.id),false);
 pay(p,s.town,4);p.foodStock=1;assert.equal(targetedReliefClaims(s).some(q=>q.recipient===p.id),false);p.foodStock=0;
 s.bank.savings={cash:0,accounts:{[p.id]:{balance:4}},interestPercent:2};pay(s.town,s.bank.savings,4,'controlled backed savings');
 assert.equal(targetedReliefClaims(s).some(q=>q.recipient===p.id),false);pay(s.bank.savings,s.town,4);delete s.bank.savings;
 p.departed=true;assert.equal(targetedReliefClaims(s).some(q=>q.recipient===p.id),false);p.departed=false;
 p.householdNeed=row.map(x=>({...x,ward:(p.homeWard+1)%8}));assert.equal(targetedReliefClaims(s).some(q=>q.recipient===p.id),false);
 p.householdNeed=row;p.hungry=false;assert.equal(targetedReliefClaims(s).some(q=>q.recipient===p.id),false);
 assert.equal(census(s).money,total);
});
test('actual local parent receives one bounded grant for dependent need; no cash to minor, solvent or offsite guardian',()=>{
 const s=startCampaign();const child=s.people.find(p=>p.age<18&&!p.dead&&!p.departed&&p.parents?.some(id=>s.people[id]?.age>=18&&s.people[id].homeWard===p.homeWard));
 assert.ok(child);const kin=child.parents.map(id=>s.people[id]).filter(q=>q?.age>=18&&!q.dead&&!q.departed&&q.homeWard===child.homeWard);const parent=kin[0];
 for(const q of [child,...kin])impoverish(s,q);
 measure(s,child,3);const c=targetedReliefClaims(s).find(q=>q.people.includes(child.id));assert.ok(c);assert.ok(kin.some(q=>q.id===c.recipient));assert.notEqual(c.recipient,child.id);
 pay(s.town,parent,4);assert.ok(!targetedReliefClaims(s).some(q=>q.people.includes(child.id)));pay(parent,s.town,4);
 const old=kin.map(q=>q.homeWard);for(const q of kin)q.homeWard=(child.homeWard+1)%8;
 assert.ok(!targetedReliefClaims(s).some(q=>q.people.includes(child.id)));kin.forEach((q,i)=>q.homeWard=old[i]);
 const before=child.cash,r=settleTargetedRelief(s,12);assert.equal(r.receipts[0].amount,12);assert.equal(child.cash,before);assert.equal(census(s).money,total);
});
test('zero funds and insufficient observation history do not invent assistance; old saves do not backfill',()=>{
 const s=startCampaign(),p=eligibleAdult(s);impoverish(s,p);assert.equal(p.householdNeed,undefined);measure(s,p,3);
 pay(s.government,s.federal,s.government.cash,'bounded fixture');assert.equal(settleTargetedRelief(s,0).receipts.length,0);assert.equal(s.government.relief||0,0);assert.equal(census(s).money,total);
 const d=mkdtempSync(tmpdir()+'/relief-save-');try{save(s,d+'/s');assert.deepEqual(load(d+'/s'),s);}finally{rmSync(d,{recursive:true,force:true});}
});
test('fresh sixpence resident develops real documented need, actual staffed desk and shared actor claim without immediate grant; exact terminal replay',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[0],d=mkdtempSync(tmpdir()+'/ordinary-relief-');
 try{
  assert.equal(p.cash,6);save(s,d+'/s');
  const commands=[];for(let i=0;i<25&&!targetedReliefClaims(s).some(c=>c.recipient===p.id);i++){act(s,'next');commands.push('next');}
  assert.equal(p.cash,0);assert.equal(p.hungry,true);assert.ok(p.householdNeed.length>=3);
  assert.ok(targetedReliefClaims(s).some(q=>q.recipient===p.id));
  const before=structuredClone(s);assert.throws(()=>act(s,'reliefclaim'),/unavailable|No actual available/);assert.deepEqual(s,before);
  act(s,'sleep 8h');commands.push('sleep 8h');act(s,'go reading-room');commands.push('go reading-room');assert.equal(p.locationWard,0);
  const t=structuredClone(s);t.playerId=1;const q=t.people[0],unit=s.clock.units,cash=p.cash,gov=s.government.cash;
  const receipt=act(s,'reliefclaim'),other=actReliefClaim(t,q,'reliefclaim');commands.push('reliefclaim');
  assert.deepEqual(receipt,other);assert.equal(receipt.status,'submitted for quarterly review');assert.equal(s.clock.units,unit+4);assert.equal(t.clock.units,unit+4);assert.equal(p.cash,cash);assert.equal(q.cash,cash);assert.equal(s.government.cash,gov);assert.equal(t.government.cash,gov);
  assert.equal(p.hungry,true);assert.equal(p.lastHouseholdRelief,undefined);const claimed=structuredClone(s);assert.throws(()=>act(s,'reliefclaim'),/No documented/);assert.deepEqual(s,claimed);
  const cli=spawnSync(process.execPath,['play.mjs',d+'/s'],{input:commands.join('\n')+'\nquit\n',encoding:'utf8',maxBuffer:32e6});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.deepEqual(load(d+'/s'),s);
  const due=Math.ceil((s.week+1)/13)*13;while(s.week<due)act(s,'next');
  assert.equal(p.lastHouseholdReliefRequest.reviewedWeek,due);
  assert.ok(['reviewed and paid','reviewed without award'].includes(p.lastHouseholdReliefRequest.status));
  const actual=s.events.find(e=>e[0]===due&&e[2].kind==='household relief'&&e[2].actors[0]===p.id);
  assert.equal(p.lastHouseholdReliefRequest.paid,actual?.[2].amount??0);
 }finally{rmSync(d,{recursive:true,force:true});}
});
