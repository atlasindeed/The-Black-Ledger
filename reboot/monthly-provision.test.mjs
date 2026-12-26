import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,act,census} from './game.mjs';import {clockUnits} from './action-time.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
function initial(){const s=startCampaign(1851,{fullWorld:true});s.monthlyProvisionPolicy=true;advanceWorld(s,3);const p=s.people[s.playerId];assert.equal(s.week,4);assert.equal(p.name,'Kit Finch');assert.equal(p.cash,6);assert.equal(p.locationWard,2);assert.ok(!p.hungry);assert.equal(p.foodStock||0,0);assert.deepEqual(p.monthlyProvision,{week:4,dueUnit:2016,deadline:2112,status:'pending'});return s;}
test('full-world monthly adult provision is due at week4 but no remote debit, actual player pays local stock in shared timed action and eats; exact save',()=>{
 const s=initial(),p=s.people[s.playerId],money=census(s).money,dir=mkdtempSync(join(tmpdir(),'monthly-provisions-'));
 try{
  const path=join(dir,'save');save(s,path);const replay=load(path);assert.deepEqual(replay,s);
  const run=t=>{const q=t.people[t.playerId];act(t,'sleep 6h');const before=JSON.stringify(t),at=clockUnits(t);assert.throws(()=>act(t,'buybread'),/nearby bakery/);assert.equal(JSON.stringify(t),before);assert.equal(clockUnits(t),at);
   while(q.locationWard!==3)act(t,'walk 3');assert.ok(clockUnits(t)>at);const b=t.firms[12],cash=q.cash,stock=b.loaves,shop=b.cash,unit=clockUnits(t);assert.ok(stock>0);act(t,'buybread');assert.equal(clockUnits(t),unit+2);assert.equal(q.cash,cash-3);assert.equal(b.cash,shop+3);assert.ok(b.loaves<=stock-1);assert.equal(q.foodStock,1);assert.equal(q.monthlyProvision.status,'pending');
   const end=clockUnits(t);act(t,'eat');assert.equal(clockUnits(t),end+2);assert.equal(q.foodStock,0);assert.equal(q.monthlyProvision.status,'fulfilled');assert.equal(q.monthlyProvision.fulfilledAt,end+2);assert.ok(!q.hungry);assert.equal(census(t).money,money);
  };run(s);run(replay);assert.deepEqual(replay,s);save(s,path);assert.deepEqual(load(path),s);console.log(JSON.stringify({physicalPlayer:p.name,month:p.monthlyProvision,cash:p.cash,money}));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('a player may decline to spend; pending alone does not damage hunger, actual missed deadline does; no money transfer',()=>{
 const s=initial(),p=s.people[s.playerId],money=census(s).money,at=clockUnits(s),cash=p.cash;act(s,'idle 95u');assert.equal(clockUnits(s),at+95);assert.equal(p.monthlyProvision.status,'pending');assert.ok(!p.hungry);
 act(s,'idle 1u');assert.equal(p.monthlyProvision.status,'missed');assert.equal(p.monthlyProvision.missedAt,at+96);assert.equal(p.hungry,true);assert.equal(p.cash,cash);assert.equal(census(s).money,money);
});
test('unattended named NPC and same ordinary player schedule use actual timed local food and recover from recorded deadline',()=>{
 const s=initial(),money=census(s).money,p=s.people[0],q=s.people[1],cash=p.cash;advanceWorld(s,1);
 assert.equal(p.monthlyProvision.status,'fulfilled');assert.equal(p.monthlyProvision.fulfilledAt,2092);assert.equal(p.cash,cash-3);assert.equal(q.monthlyProvision.status,'fulfilled');assert.equal(q.monthlyProvision.missedAt,2112);assert.equal(q.monthlyProvision.fulfilledAt,2288);
 const meal=s.events.find(e=>e[2]?.kind==='provision journey meal'&&e[2].actors.includes(p.id)&&e[2].ward===3&&e[2].paid===3&&e[2].day===22);assert.ok(meal,'actual local journey and meal receipt');assert.equal(census(s).money,money);console.log(JSON.stringify({unattended:p.monthlyProvision,npc:q.monthlyProvision,actualJourney:meal,money}));
});
test('legacy non-full-world remains existing monthly accounting; no new provision due marker',()=>{
 const s=startCampaign(1851,{fullWorld:false});advanceWorld(s,3);assert.equal(s.week,4);assert.ok(!s.people.some(p=>p.monthlyProvision));
});
