import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {act,actProvisionSearch,census,advanceWorld} from './game.mjs';import {clockUnits} from './action-time.mjs';import {publishedProvisionSearchCount} from './provision-demand.mjs';
test('actual local funded search reserves actor time without money or promised stock and publishes once',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[0],money=census(s).money;p.hungry=true;const cash=p.cash,ward=p.locationWard,unit=clockUnits(s);
 const r=act(s,'searchprovision');assert.equal(r.ward,ward);assert.equal(r.status,'no available local serving');assert.equal(clockUnits(s),unit+2);assert.equal(p.cash,cash);assert.equal(census(s).money,money);
 const before=structuredClone(s);assert.throws(()=>act(s,'searchprovision'),/funded unmet local provision search/);assert.deepEqual(s,before);
 assert.equal(publishedProvisionSearchCount(s,ward),0);advanceWorld(s,1);assert.ok(publishedProvisionSearchCount(s,ward)>=1);const pub=s.wards[ward].provisionSearchPublished;assert.deepEqual(Object.keys(pub).sort(),['count','week']);assert.equal(census(s).money,money);
});
test('same real named actor boundary and denial without purchasing capacity',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[0];p.hungry=true;
 const other=structuredClone(s);other.playerId=1;const r=actProvisionSearch(other,other.people[0],'searchprovision');
 assert.equal(r.kind,'funded local search');assert.equal(clockUnits(other),clockUnits(s)+2);
 const poor=startCampaign(1851,{fullWorld:true});poor.people[0].hungry=true;poor.people[0].cash=3;
 const snapshot=structuredClone(poor);assert.throws(()=>act(poor,'searchprovision'),/funded unmet local provision search/);assert.deepEqual(poor,snapshot);
});
