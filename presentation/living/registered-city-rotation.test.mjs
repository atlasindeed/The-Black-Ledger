import test from 'node:test';import assert from 'node:assert/strict';
import {cityMapProjection} from './city-map.mjs';
import {startPrototype} from '../../reboot/prototype-profile.mjs';
import {act} from '../../reboot/game.mjs';
test('unified prototype public geometry exposes only exact authored plot rotation; no new inferred identity',()=>{
 const s=startPrototype(1851),copy=structuredClone(s),p=cityMapProjection(s);
 assert.equal(p.registeredShellCount,64);assert.equal(p.plots.length,65);
 for(const x of p.plots){
  const original=s.spatialLayout.plots[x.siteId]??s.openingInfrastructure.sites.find(q=>q.siteId===x.siteId);
  assert.ok(original);assert.equal(x.rotation,original.rotation);assert.ok([0,180].includes(x.rotation));
  assert.deepEqual(x.bounds,original.bounds);assert.deepEqual(x.center,original.center);
  assert.ok(!Object.hasOwn(x,'occupant'));assert.ok(!Object.hasOwn(x,'owner'));assert.ok(!Object.hasOwn(x,'buildingId'));
 }
 assert.equal(p.plots.filter(x=>x.observed).length,1);assert.equal(p.plots.find(x=>x.observed).observed.type,'public clinic');assert.equal(p.remembered.length,0);
 assert.deepEqual(s,copy);
 act(s,'walk 3');const local=cityMapProjection(s);assert.ok(local.plots.find(x=>x.siteId==='site:3:01').observed.name==='Cobb Bakery');
 for(const x of local.plots)assert.equal(x.rotation,p.plots.find(q=>q.siteId===x.siteId).rotation);
});
