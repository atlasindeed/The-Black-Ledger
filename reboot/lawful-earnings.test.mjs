import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census,advanceWorld} from './game.mjs';
import {pay,reconcileLawfulEarnings} from './market.mjs';

test('late lawful customer receipts are retained rather than unrecorded or immediately distributed',()=>{
 const s=start(),b=s.firms.find(f=>f.market==='bread'&&!f.illicit&&!f.house),owner=s.people[b.owner],customer=s.people.find(p=>p.id!==owner.id&&p.cash>=20),total=census(s).money;
 b.pending=undefined;b.weeklyRetainedOpening=10;b.retainedEarnings=10;
 pay(s.town,b,100,'capital');pay(customer,b,20,'household bread');pay(b,s.town,5,'rent');
 const before=owner.cash;
 const earned=reconcileLawfulEarnings(b);
 assert.equal(earned,15);assert.equal(owner.cash,before);assert.equal(b.retainedEarnings,25);
 assert.equal(census(s).money,total);assert.equal(b.weeklyRetainedOpening,undefined);
});

test('lawful end-of-statement recognition does not turn civic subsidy, share capital or unclassified receipt into retained earnings',()=>{
 const s=start(),b=s.firms.find(f=>f.market==='bread'&&!f.illicit&&!f.house),total=census(s).money;
 b.pending=undefined;b.weeklyRetainedOpening=0;b.retainedEarnings=0;
 pay(s.government,b,60,'civic subsidy');pay(s.town,b,100,'capital');pay(s.town,b,10,'other');
 assert.equal(reconcileLawfulEarnings(b),0);assert.equal(b.retainedEarnings,0);assert.equal(census(s).money,total);
});

test('ordinary game closing books reconcile all tagged lawful earnings and already-paid dividends',()=>{
 const s=start(),money=census(s).money;
 const earned=new Set(['sales','goods','freight','household bread','tuition','professional tuition','meal']);
 for(let i=0;i<26;i++){
  const opening=new Map(s.firms.filter(f=>!f.illicit&&!f.house&&!f.corporate).map(b=>[b.id,b.retainedEarnings||0]));
  advanceWorld(s,1);
  for(const b of s.firms.filter(f=>!f.illicit&&!f.house&&!f.corporate)){
   const r=Object.entries(b.statement.received).filter(([k])=>earned.has(k)).reduce((n,[,v])=>n+v,0);
   const o=Object.entries(b.statement.spent).filter(([k])=>k!=='dividend').reduce((n,[,v])=>n+v,0);
   assert.equal(b.statement.earnedNet,r-o);
   assert.equal(b.retainedEarnings,Math.max(0,(opening.get(b.id)||0)+r-o-(b.statement.spent.dividend||0)));
  }
  assert.equal(census(s).money,money);
 }
});
