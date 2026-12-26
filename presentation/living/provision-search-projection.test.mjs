import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from '../../reboot/campaign-start.mjs';import {census} from '../../reboot/game.mjs';import {calendar,clockUnits} from '../../reboot/clock.mjs';import {projectPlayer} from '../player-slice/player_projection.mjs';import {dayOrder} from './bridge.mjs';
test('actual funded search command is available to the Daybook and only projects the person’s own receipt',()=>{const s=startCampaign(1851,{fullWorld:true}),p=s.people[0],money=census(s).money;p.hungry=true;assert.ok(projectPlayer(s,calendar).provision_search.available);const cash=p.cash,unit=clockUnits(s);assert.match(dayOrder(s,'searchprovision',''),/no money spent/);assert.equal(clockUnits(s),unit+2);assert.equal(p.cash,cash);assert.equal(census(s).money,money);const v=projectPlayer(s,calendar).provision_search;assert.equal(v.available,false);assert.equal(v.last.status,'no available local serving');const other=structuredClone(s);other.playerId=1;assert.equal(projectPlayer(other,calendar).provision_search.last,null);});
test('public previous-week count is local, dated and reveals neither identities nor money',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[0],w=p.locationWard;
 s.wards[w].provisionSearchPublished={week:s.week-1,count:7};
 const untouched=structuredClone(s);const view=projectPlayer(s,calendar).provision_search;assert.deepEqual(s,untouched);
 assert.deepEqual(view.local_bulletin,{ward:w,week:s.week-1,count:7});
 s.wards[w].provisionSearchPublished.week=s.week-2;assert.equal(projectPlayer(s,calendar).provision_search.local_bulletin,null);
 s.wards[(w+1)%s.wards.length].provisionSearchPublished={week:s.week-1,count:8};
 assert.equal(projectPlayer(s,calendar).provision_search.local_bulletin,null);
});
