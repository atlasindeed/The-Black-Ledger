const assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');const s=a.fresh(),p='person:player',q='person:citizen-1',t=a.total(s);
for(const [id,fee,capacity] of [['bridge',2,3],['ferry',4,10]]){assert.ok(a.registerAsset(s,{id,kind:'property',owner:q}));assert.ok(a.registerFacility(s,{id,asset:id,kind:id,capacity}));assert.ok(a.registerTransportLink(s,{id,facility:id,from:0,to:2,fee}));}
assert.equal(a.transportOptions(s,0,2)[0].id,'bridge');assert.equal(a.transportOptions(s,2,0,4)[0].id,'ferry');
assert.ok(a.purchaseTransport(s,'bridge',p,3));assert.equal(a.transportOptions(s,0,2)[0].id,'ferry');assert.equal(a.purchaseTransport(s,'bridge',p,1),false);
assert.equal(s.people[0].cash,36);assert.equal(s.people[1].cash,86);assert.equal(a.total(s),t);
s.day=30;assert.equal(a.transportOptions(s,0,2)[0].id,'bridge');assert.ok(a.validTransport(a.migrateSave(s)));
