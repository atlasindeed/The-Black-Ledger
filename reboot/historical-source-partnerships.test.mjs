import test from 'node:test';import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {openingFamilyComponents} from './opening-family-roles.mjs';
import {employmentConflicts} from './employment.mjs';
for(const seed of [1851,1853])test('opening actual independent family productive holding '+seed,()=>{
 const opts=['competitive-staple-network','competitive-exchange-network'],control=startIntegratedExperimental(seed,opts),s=startIntegratedExperimental(seed,[...opts,'historical-source-partnerships']),money=census(s).money,q=s.ordinarySources.historicalPartnerships;
 assert.equal(money,census(control).money);assert.ok(q.length>0);const groups=openingFamilyComponents(s);
 for(const h of q){const f=s.industry.facilities[h.facility],land=s.ordinarySources.land.find(x=>x.id===h.parcel);assert.equal(f.sourceLand,land.id);assert.equal(land.status,'held');assert.equal(Object.values(f.shares).reduce((n,v)=>n+v,0),100);assert.equal(f.cash,h.shareholders.reduce((n,v)=>n+v.capital,0));
  for(const a of h.shareholders){const p=s.people[a.person];assert.equal(groups.byActor.get(p.id),h.family);assert.equal(a.cashBefore-p.cash,a.land+a.capital);assert.ok(p.cash>=a.reserve);assert.equal(f.shares[p.id],a.share);}assert.equal(h.shareholders.reduce((n,a)=>n+a.land,0),land.price);assert.ok(h.localBuyers.length);
 }
 const before=q.map(h=>s.industry.chains.find(c=>c.facilities.includes(h.facility)).delivered);
 for(let i=0;i<26;i++){advanceWorld(s,1);assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);}
 console.log(JSON.stringify({seed,week:s.week,partnerships:q.map((h,i)=>{const c=s.industry.chains.find(c=>c.facilities.includes(h.facility)),f=s.industry.facilities[h.facility];return {name:f.name,owners:h.shareholders.map(a=>s.people[a.person].name),land:h.parcel,workers:f.workers,paid:f.weekly,created:c.created,delivered:c.delivered-before[i],wages:c.wages,cash:f.cash}})}));
});
