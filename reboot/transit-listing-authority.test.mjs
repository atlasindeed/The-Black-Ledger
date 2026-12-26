import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {buyTransit,postedTransitSeller,transitView,routeQuote} from './mobility.mjs';import {pay} from './market.mjs';import {census} from './game.mjs';
test('missing or deceased omnibus seller never implies historical seeded owner consent',()=>{
 const s=startCampaign(1851),p=s.people[0],r=s.transport.routes[1],money=census(s).money;pay(s.town,p,routeQuote(r));
 assert.equal(postedTransitSeller(s,r).id,String(r.owner));
 for(const invalid of [null,undefined,'unknown','999999']){
  const x=structuredClone(s),b=x.transport.routes[1],a=x.people[0];b.offerSeller=invalid;const before=JSON.stringify(x);
  assert.equal(postedTransitSeller(x,b),null);assert.throws(()=>buyTransit(x,a,b),/No share listed/);assert.equal(JSON.stringify(x),before);
  assert.match(transitView(x,a),/Fen and West End Omnibus[^\n]+offering closed/);
 }
 const wrong=structuredClone(s),wr=wrong.transport.routes[1],actual=wrong.people[Number(wr.offerSeller)];actual.dead=true;const before=JSON.stringify(wrong);assert.equal(postedTransitSeller(wrong,wr),null);assert.throws(()=>buyTransit(wrong,wrong.people[0],wr));assert.equal(JSON.stringify(wrong),before);
 assert.equal(census(s).money,money);
});
test('actual different explicitly listed owner is paid, not historical actor or other shareholder',()=>{
 const s=startCampaign(1853),p=s.people[0],r=s.transport.routes[1],previous=String(r.owner),q=s.people.find(x=>x.id!==p.id&&String(x.id)!==previous&&!x.dead&&!x.departed&&x.age>=18);const money=census(s).money;
 // Controlled title setup: explicit new recorded owner and one retained share of earlier owner.
 r.shares={[previous]:75,[q.id]:25};r.offerSeller=String(q.id);r.offered=25;pay(s.town,p,routeQuote(r));const before=s.people[Number(previous)].cash,cash=q.cash,amount=routeQuote(r);
 buyTransit(s,p,r);assert.equal(q.cash,cash+amount);assert.equal(s.people[Number(previous)].cash,before);assert.equal(r.shares[previous],75);assert.equal(r.shares[p.id],25);assert.equal(census(s).money,money);
});
