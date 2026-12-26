import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {start,act,advanceWorld,census} from './game.mjs';
import {settleExpiringStaples} from './industry.mjs';
import {nearbyStaples} from './provisions.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
const dairy=s=>s.industry.chains.find(c=>c.id==='dairy');const processor=s=>s.industry.facilities[dairy(s).facilities.at(-1)];
test('ordinary Market Ward weekly settlement sells expiring spare milk to real funded aggregate households after named core/elective needs, before importing food',()=>{
 const s=startCampaign(),money=census(s).money;
 advanceWorld(s,1);
 const w=s.wards[3].production.last,c=dairy(s),f=processor(s),a=c.stapleFlow;
 assert.ok(w.localStapleAggregate>0);assert.equal(w.localStapleAggregate,a.aggregate);assert.equal(a.paidAggregate,4*a.aggregate);assert.equal(w.paidStapleAggregate,a.paidAggregate);
 assert.ok(c.consumed.milk>=(a.byGood.milk.core||0)+(a.byGood.milk.extra||0)+(a.byGood.milk.aggregate||0));assert.equal(c.byGood.milk,c.consumed.milk+(c.spoiled||0)+(f.stock.milk||0)+(s.industry.facilities[c.facilities[0]].stock.milk||0)+(a.byGood.milk.stocked||0)+(c.ownProvisionFlow?.byGood?.milk?.stocked||0));
 const named=c.stapleFlow.core+c.stapleFlow.extra;assert.ok(named>0);
 assert.equal(w.demand,w.portions+w.unmetNamed+w.unmetAggregate);assert.equal(w.aggregateConsumed,w.localAggregate+w.regionalAggregate);assert.equal(w.localAggregate,w.localStapleAggregate);assert.equal(w.regionalAggregate,w.demand-w.namedConsumed-w.unmetNamed-w.localAggregate-w.unmetAggregate);
 const tx=s.industry.journal.filter(r=>r.week===s.week&&r.chain==='dairy'&&r.purpose==='aggregate');assert.equal(tx.reduce((n,t)=>n+t.qty,0),a.aggregate);assert.ok(tx.every(r=>r.item==='milk'&&r.from===f.name&&r.to===s.wards[3].name&&r.amount===4*r.qty));assert.equal(f.statement.received['household staple aggregate'],a.paidAggregate);
 const journal=s.industry.journal.filter(r=>r.week===s.week&&r.chain==='dairy');const aggregateIndex=journal.findIndex(r=>r.purpose==='aggregate');assert.ok(aggregateIndex>0);assert.ok(journal.filter(r=>r.purpose==='core'||r.purpose==='extra').every(r=>journal.indexOf(r)<aggregateIndex));
 assert.equal(f.stock.milk||0,0);assert.equal(census(s).money,money);
 assert.throws(()=>settleExpiringStaples(s,3,1),/already settled/);
});
test('zero residual demand, absent or closed local stock, unaffordable market, and durable inventory cannot cause a phantom aggregate sale',()=>{
 const fresh=()=>{const s=start();s.week++;return s;};
 const a=fresh();const fa=processor(a);fa.stock.milk=2;fa.stock.cheese=2;
 const before=fa.cash;assert.equal(settleExpiringStaples(a,3,0),0);assert.equal(fa.stock.milk,2);assert.equal(fa.cash,before);
 const b=fresh();const fb=processor(b);fb.stock.milk=2;fb.stock.cheese=2;const money=census(b).money;const held=b.town.cash;pay(b.town,b.bank,held,'test restricted purchasing account');assert.equal(settleExpiringStaples(b,3,10),0);assert.equal(fb.stock.milk,2);assert.equal(fb.stock.cheese,2);assert.equal(census(b).money,money);
 const c=fresh();const fc=processor(c);fc.stock.milk=2;fc.stock.cheese=2;fc.closed=true;assert.equal(settleExpiringStaples(c,3,10),0);assert.equal(fc.stock.milk,2);assert.equal(fc.stock.cheese,2);
 const d=fresh();const fd=processor(d);fd.stock.milk=2;fd.stock.cheese=2;const paid=d.town.cash;assert.equal(settleExpiringStaples(d,0,10),0);assert.equal(settleExpiringStaples(d,3,1),1);assert.equal(d.town.cash,paid-4);assert.equal(fd.stock.milk,1);assert.equal(fd.stock.cheese,2);
});
test('fresh sixpence campaign can still work, visit actual shop and buy durable provision after aggregate expiry clearance; exact save/reload',()=>{
 const s=startCampaign(),p=s.people[0],money=census(s).money;assert.equal(p.cash,6);act(s,'work 10');act(s,'next');act(s,'go market');assert.equal(p.locationWard,3);
 const offer=nearbyStaples(s,p).find(x=>x.item!=='milk');assert.ok(offer);const before=p.cash;act(s,'buyprovision '+offer.item);assert.equal(p.cash,before-4);assert.equal(p.foodStock,1);act(s,'eat');assert.equal(p.foodStock,0);assert.equal(p.hungry,false);assert.equal(census(s).money,money);
 const d=mkdtempSync(tmpdir()+'/perishable-');try{save(s,d+'/s');const t=load(d+'/s');assert.deepEqual(s,t);advanceWorld(s,4);advanceWorld(t,4);assert.deepEqual(s,t);assert.equal(census(t).money,money);}finally{rmSync(d,{recursive:true,force:true});}
});
