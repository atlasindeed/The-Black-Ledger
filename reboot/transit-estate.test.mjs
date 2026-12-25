import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census} from './game.mjs';
import {transitSuccession,transitWeek,routeQuote,buyTransit} from './mobility.mjs';
import {pay} from './market.mjs';
const candidate=s=>s.people.find(q=>!q.rep&&!q.dead&&q.age>=18&&!q.partner&&!q.children.length);
function holder(s){const r=s.transport.routes[0],p=candidate(s);pay(s.town,p,routeQuote(r));buyTransit(s,p,r);return {r,p};}
test('heirless named transit shares pass into existing public custody and never pay the dead',()=>{
 const s=start(),money=census(s).money,{r,p}=holder(s),before=r.shares.public;
 transitSuccession(s,p,null);assert.equal(r.shares[p.id],undefined);assert.equal(r.shares.public,before+25);
 pay(p,s.town,p.cash);p.dead=s.week;
 pay(s.town,r,300);r.weeklyRevenue=100;transitWeek(s);
 assert.equal(p.cash,0);assert.ok(!r.lastDistributions.some(x=>x.holder===String(p.id)));assert.ok(r.lastDistributions.some(x=>x.holder==='public'&&x.amount>0));
 assert.equal(Object.values(r.shares).reduce((a,b)=>a+b,0),100);assert.equal(census(s).money,money);
});
test('a real living inheritor receives title while old seller listing authority ends',()=>{
 const s=start(),money=census(s).money,{r,p}=holder(s),q=s.people.find(q=>q.id!==p.id&&!q.dead&&q.age>=18);
 r.offerSeller=String(p.id);r.offered=25;r.shareListings={[p.id]:{seller:p.id,expires:10,price:100}};r.authority={owner:p.id};
 transitSuccession(s,p,q);assert.equal(r.shares[p.id],undefined);assert.equal(r.shares[q.id],25);assert.equal(r.offerSeller,null);assert.equal(r.offered,0);assert.equal(r.shareListings[p.id],undefined);assert.equal(r.authority,undefined);
 assert.equal(Object.values(r.shares).reduce((a,b)=>a+b,0),100);assert.equal(census(s).money,money);
});
test('existing orphaned transit titles in old loaded state recover dead wallet exactly once',()=>{
 const s=start(),money=census(s).money,{r,p}=holder(s);p.dead=s.week;const amount=p.cash;
 pay(s.town,r,300);r.weeklyRevenue=100;
 const cash=s.town.cash;transitWeek(s);assert.equal(p.cash,0);assert.equal(s.town.cash,cash+amount);
 assert.equal(r.shares[p.id],undefined);assert.equal(s.events.filter(e=>e[2]?.kind==='transit estate correction').length,1);
 transitWeek(s);assert.equal(s.events.filter(e=>e[2]?.kind==='transit estate correction').length,1);assert.equal(census(s).money,money);
});
