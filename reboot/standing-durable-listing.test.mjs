import test from 'node:test';import assert from 'node:assert/strict';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {enableOrdinarySharedCounters} from './ordinary-counter.mjs';
import {enableOrdinaryStandingDurableListings,ordinaryDurableWholesaleListing,ordinaryDurableWholesaleAsk} from './seller-commodity-ask.mjs';
import {disposition} from './disposition.mjs';
test('actual idle finished inventory can earn a genuinely timed voluntary local NPC standing quote without repricing',()=>{
 const base=enableOrdinarySharedCounters(startPrototype(1851)),money=census(base).money;advanceWorld(base,13);
 const c=base.industry.chains.find(c=>c.durableRetail),f=base.industry.facilities[c.facilities.at(-1)],owner=base.people[f.owner];
 assert.equal(f.stock[c.main],c.limit);assert.ok(f.cash<6);assert.equal(f.weekly.length,0);
 const price=ordinaryDurableWholesaleAsk(base,c,f);assert.equal(price,4);assert.ok(disposition(owner).tastes.savings>disposition(owner).traits.sloth);
 const noOption=structuredClone(base);advanceWorld(noOption,2);assert.equal(noOption.industry.facilities[f.id].commodityAsk,undefined);
 const player=structuredClone(base),playerOwner=player.people[owner.id];player.playerId=owner.id;playerOwner.residence??={kind:'unrecorded'};enableOrdinaryStandingDurableListings(player);advanceWorld(player,2);
 assert.equal(ordinaryDurableWholesaleListing(player,player.industry.chains.find(c=>c.durableRetail),player.industry.facilities[f.id]),null);
 const unwilling=structuredClone(base),unwillingOwner=unwilling.people[owner.id];unwillingOwner.traits={...disposition(unwillingOwner).traits,sloth:1};unwillingOwner.tastes={...disposition(unwillingOwner).tastes,savings:0};enableOrdinaryStandingDurableListings(unwilling);advanceWorld(unwilling,2);
 assert.equal(unwilling.industry.facilities[f.id].commodityAsk,undefined);
 enableOrdinaryStandingDurableListings(base);advanceWorld(base,2);
 const listing=ordinaryDurableWholesaleListing(base,c,f);assert.ok(listing);
 assert.equal(listing.price,price);assert.equal(listing.previous,price);assert.equal(listing.owner,owner.id);assert.equal(listing.item,c.main);assert.ok(listing.unit-listing.observedUnit>=4);
 const obs=owner.knownCommodityAsk[f.id];assert.equal(obs.unit,listing.observedUnit);assert.equal(obs.idleStock,true);assert.ok(obs.localPaidCounters.length);
 assert.equal(census(base).money,money);
 // Withdrawal is a recorded existing titleholder decision, not a trigger to
 // post again. This fixture emulates an already revoked valid record.
 f.commodityAsk={...listing,price:0,revoked:true};const record=structuredClone(f.commodityAsk);
 advanceWorld(base,3);assert.deepEqual(f.commodityAsk,record);assert.equal(ordinaryDurableWholesaleAsk(base,c,f),null);assert.equal(census(base).money,money);
});
