import test from 'node:test';import assert from 'node:assert/strict';
import {start,census} from './game.mjs';import {pay} from './market.mjs';
import {wardFood,resetWardFood} from './ward-production.mjs';
function household(remote=false){
 const s=start(),money=census(s).money,p=s.people[68],q=s.people[69],c=s.people[333];assert.ok(c.parents.includes(p.id)&&c.parents.includes(q.id)&&c.homeWard===p.homeWard);
 pay(p,s.town,p.cash-10,'test household spent reserves');pay(q,s.town,q.cash,'test household spent reserves');if(c.cash)pay(c,s.town,c.cash,'test household spent reserves');if(remote)p.locationWard=1;
 ++s.week;resetWardFood(s);const r=wardFood(s,c.homeWard,s.wards[c.homeWard].workers);assert.ok(p.wardProvision.fulfilled);assert.equal(census(s).money,money);return {s,p,q,c,r};
}
test('already-fed local parent may use a genuinely available small reserve to provide for their child',()=>{
 const {p,c,r}=household();assert.equal(p.cash,2);assert.ok(c.wardProvision.fulfilled);assert.equal(c.wardProvision.payer,p.id);assert.equal(c.wardProvision.paid,4);assert.equal(r.customers.filter(x=>x.person===c.id).length,1);
});
test('low-reserve parent away from the household does not automatically pay a new remote child obligation',()=>{
 const {p,c,r}=household(true);assert.equal(p.cash,6);assert.equal(c.wardProvision.fulfilled,false);assert.equal(r.customers.filter(x=>x.person===c.id).length,0);
});
