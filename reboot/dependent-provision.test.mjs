import test from 'node:test';import assert from 'node:assert/strict';
import {start,census,advanceWorld} from './game.mjs';import {pay} from './market.mjs';
import {startCampaign} from './campaign-start.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {wardFood,resetWardFood} from './ward-production.mjs';
function household(remote=false,childFunds=0,parentFunds=10){
 const s=start(),money=census(s).money,p=s.people[68],q=s.people[69],c=s.people[333];assert.ok(c.parents.includes(p.id)&&c.parents.includes(q.id)&&c.homeWard===p.homeWard);
 assert.ok(p.cash>=parentFunds&&c.cash>=childFunds);pay(p,s.town,p.cash-parentFunds,'test household spent reserves');pay(q,s.town,q.cash,'test household spent reserves');if(c.cash>childFunds)pay(c,s.town,c.cash-childFunds,'test household spent reserves');if(remote)p.locationWard=1;
 ++s.week;resetWardFood(s);const r=wardFood(s,c.homeWard,s.wards[c.homeWard].workers);assert.ok(p.wardProvision.fulfilled);assert.equal(census(s).money,money);return {s,p,q,c,r};
}
test('already-fed local parent may use a genuinely available small reserve to provide for their child',()=>{
 const {p,c,r}=household();assert.equal(p.cash,2);assert.ok(c.wardProvision.fulfilled);assert.equal(c.wardProvision.payer,p.id);assert.equal(c.wardProvision.paid,4);assert.equal(r.customers.filter(x=>x.person===c.id).length,1);
});
test('low-reserve parent away from the household does not automatically pay a new remote child obligation',()=>{
 const {p,c,r}=household(true);assert.equal(p.cash,6);assert.equal(c.wardProvision.fulfilled,false);assert.equal(r.customers.filter(x=>x.person===c.id).length,0);
});

test('the exceptional low-reserve dependent-aid branch does not exhaust a parent for an independently funded minor',()=>{
 const {p,c,r}=household(false,8);
 assert.equal(p.cash,6);assert.equal(c.cash,4);assert.equal(c.wardProvision.payer,c.id);assert.equal(c.wardProvision.paid,4);
 assert.equal(r.customers.filter(x=>x.person===c.id).length,1);
});
test('ordinary solvent parent sponsorship remains available to a minor with own savings',()=>{
 const {p,c,r}=household(false,8,18);
 assert.equal(p.cash,6);assert.equal(c.cash,8);assert.equal(c.wardProvision.payer,p.id);assert.equal(c.wardProvision.paid,4);
 assert.equal(r.customers.filter(x=>x.person===c.id).length,1);
});
test('natural seed1853 week46 guardian retains the remaining reserve while the funded child buys their own basic portion',()=>{
 const s=startCampaign(1853),money=census(s).money;advanceWorld(s,45);assert.equal(s.week,46);
 const p=s.people[78],c=s.people[336],r=c.wardProvision;
 assert.ok(p.children.includes(c.id));assert.equal(r.week,46);assert.equal(r.fulfilled,true);assert.equal(r.payer,c.id);assert.equal(r.paid,4);assert.equal(p.cash,6);assert.equal(c.cash,76);
 assert.equal(s.wards[r.ward].production.last.customers.filter(x=>x.person===c.id).length,1);assert.equal(census(s).money,money);
 const d=mkdtempSync(join(tmpdir(),'dependent-reserve-'));try{save(s,join(d,'s'));const t=load(join(d,'s'));assert.deepEqual(s,t);advanceWorld(s,1);advanceWorld(t,1);assert.deepEqual(s,t);}finally{rmSync(d,{recursive:true,force:true});}
});
