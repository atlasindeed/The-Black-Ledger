const assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');const s=a.fresh(),owner='person:player',t=a.total(s);a.resolveEntity(s,'enterprise:market-traders').inventory.flour=20;
assert.equal(a.procureInputs(s,'rookery-shops','flour',4),0);
assert.ok(a.registerAsset(s,{id:'rail',kind:'property',owner}));assert.ok(a.registerFacility(s,{id:'rail',asset:'rail',kind:'rail',capacity:3}));assert.ok(a.registerTransportLink(s,{id:'rail',facility:'rail',from:3,to:2,fee:2}));
assert.equal(a.procureInputs(s,'rookery-shops','flour',4),3);assert.equal(a.resolveEntity(s,'enterprise:rookery-shops').inventory.flour,23);assert.equal(a.resolveEntity(s,'enterprise:market-traders').inventory.flour,17);assert.equal(a.facilityAvailable(s,'rail'),0);assert.equal(a.total(s),t);
assert.equal(a.procureInputs(s,'rookery-shops','flour',1),0);
