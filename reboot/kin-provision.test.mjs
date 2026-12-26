import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {census} from './game.mjs';import {pay} from './market.mjs';import {wardFood,resetWardFood} from './ward-production.mjs';import {disposition} from './disposition.mjs';
function fixture({remote=false,unwilling=false,first=false}={}){
 const s=startCampaign(1851,{fullWorld:true}),child=s.people[335],donor=s.people[74],money=census(s).money,ward=child.homeWard;
 assert.ok(child.parents.includes(76)&&s.people[76].parents.includes(donor.id));assert.equal(donor.homeWard,ward);
 for(const q of [child,...child.parents.map(id=>s.people[id]),s.people[75],s.people[80]])if(q.cash)pay(q,s.town,q.cash,'fixture actual household spending');
 const d=disposition(donor);donor.traits={...d.traits,greed:unwilling?.98:.15};donor.tastes={...d.tastes,savings:unwilling?.95:.3};donor.virtue=null;
 if(remote)donor.locationWard=(ward+1)%s.wards.length;
 if(!first){child.wardProvision={week:s.week,ward,fulfilled:false,source:null,payer:child.id,paid:0};child.hungry=true;}
 const opening=donor.cash;++s.week;resetWardFood(s);const r=wardFood(s,ward,s.wards[ward].workers);
 assert.equal(census(s).money,money);return {s,child,donor,opening,r};
}
test('real local grandparent may fund a previously unserved child after direct parents cannot pay',()=>{
 const {child,donor,r,opening}=fixture();assert.ok(donor.wardProvision.fulfilled);assert.equal(child.wardProvision.fulfilled,true);assert.equal(child.wardProvision.payer,donor.id);assert.equal(child.wardProvision.familySupport,'grandparent');
 const row=r.customers.find(x=>x.person===child.id);assert.equal(row.familySupport,'grandparent');assert.equal(row.payer,donor.id);assert.ok(donor.cash<=opening-donor.wardProvision.paid-row.paid);
});
test('absence, reluctance and no recorded earlier local need block automatic extended support',()=>{
 for(const options of [{remote:true},{unwilling:true},{first:true}]){const {child,donor,r}=fixture(options);assert.equal(child.wardProvision.fulfilled,false);assert.notEqual(child.wardProvision.payer,donor.id);assert.ok(!r.customers.some(x=>x.person===child.id));}
});
