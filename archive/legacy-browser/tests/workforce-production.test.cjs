const assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');const s=a.fresh(),b=a.resolveEntity(s,'enterprise:dock-company'),t=a.total(s);
assert.ok(a.configureCohort(s,{district:1,population:100,labor:50,housing:100}));
assert.ok(a.setStaffing(s,{enterprise:b.id,district:1,workers:5,wage:1}));
assert.equal(a.produceWorkforce(s),0);a.settleCohorts(s);s.day=1;
assert.equal(a.produceWorkforce(s),5);assert.equal(b.inventory.freight,60);assert.equal(a.produceWorkforce(s),0);
assert.ok(a.registerAsset(s,{id:'site',kind:'property',owner:'person:player'}));assert.ok(a.startProject(s,{id:'works',asset:'site',sponsor:'person:player',contractor:'enterprise:'+b.id,name:'Works',stages:[{name:'build',cost:10,days:3,workers:3}]}));a.advanceProjects(s);
s.day=2;assert.equal(a.produceWorkforce(s),2);assert.equal(b.inventory.freight,84);
s.day=4;a.advanceProjects(s);assert.equal(a.produceWorkforce(s),5);assert.equal(b.inventory.freight,144);assert.equal(a.total(s),t);assert.ok(a.validCohorts(a.migrateSave(s)));
