import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census} from './game.mjs';
import {civicWeek} from './civic.mjs';
import {pay} from './market.mjs';
test('recovery relief pays actual impoverished residents and does not create money',()=>{
 const s=start(),money=census(s).money,p=s.people[s.playerId];
 const npc=s.people.find(q=>q.id!==p.id&&!q.dead&&!q.departed&&q.age>=18&&!q.civicJob&&q.cash>12);pay(npc,s.town,npc.cash-12);
 pay(s.town,s.region,s.town.cash-10000);s.week=13;
 const cash=p.cash;civicWeek(s);
 assert.ok(p.cash>cash,'player qualifies under the same ordinary means test');
 const rows=s.events.filter(e=>e[2].kind==='household relief');assert.ok(rows.length>1);
 assert.equal(rows.reduce((n,e)=>n+e[2].amount,0),s.government.relief);
 assert.ok(rows.every(e=>s.people[e[2].actors[0]].cash>=24));
 assert.equal(census(s).money,money);
});
test('enterprise distributions draw only from actual positive operating surplus',async()=>{
 const {advanceWorld}=await import('./game.mjs');const s=start(),total=census(s).money;
 for(let i=0;i<26;i++){
   advanceWorld(s,1);
   for(const b of s.firms){const d=b.statement?.spent?.dividend||0;if(d)assert.ok(s.week%13===0||d<=Math.floor(Math.max(0,b.net)*.8),`${b.id}: dividends exceed current operating surplus outside quarterly review`);assert.ok((b.retainedEarnings||0)>=0);}
   assert.equal(census(s).money,total);
 }
});
test('persistent hunger, not treasury depletion alone, triggers a budgeted relief appropriation',()=>{
 const s=start(),money=census(s).money,g=s.government;
 const residents=s.people.filter(p=>!p.dead&&!p.departed);
 for(const p of residents.slice(0,100))p.hungry=true;
 // An actual repeated distress observation over two preceding reviews.
 g.history=[{week:13,local:g.baseline,hungerRate:.25},{week:26,local:g.baseline,hungerRate:.25}];
 const p=s.people[s.playerId],before=p.cash,treasury=g.cash;s.week=39;
 civicWeek(s);
 assert.ok((g.relief||0)>0&&p.cash>before);
 assert.ok(g.relief<=Math.floor(treasury*.02));
 assert.ok(g.cash>10000);
 assert.equal(census(s).money,money);
});
