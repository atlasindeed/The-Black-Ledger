import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from '../../reboot/campaign-start.mjs';import {act,census} from '../../reboot/game.mjs';import {calendar,clockUnits} from '../../reboot/clock.mjs';import {projectPlayer} from '../player-slice/player_projection.mjs';import {dayOrder} from './bridge.mjs';
test('ordinary Daybook shares a real held serving with a present named family contact, only projects own receipt',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[74],child=s.people[335],money=census(s).money;s.playerId=p.id;p.rep={};p.residence??={kind:'unrecorded'};
 while(p.locationWard!==3)act(s,'walk 3');act(s,'buybread');child.hungry=true;
 assert.equal(projectPlayer(s,calendar).family_provisions,undefined);while(p.locationWard!==child.homeWard)act(s,'walk '+child.homeWard);
 const v=projectPlayer(s,calendar);assert.ok(v.family_provisions.contacts.some(x=>x.person===child.id));const before=clockUnits(s);assert.match(dayOrder(s,'shareprovision',String(child.id)),/Shared one held serving/);assert.equal(clockUnits(s),before+2);assert.equal(census(s).money,money);assert.equal(projectPlayer(s,calendar).family_provisions.receipt.recipient,child.id);
 const copy=structuredClone(s);copy.playerId=0;assert.equal(projectPlayer(copy,calendar).family_provisions,undefined);
});
