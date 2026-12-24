const assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');const s=a.fresh(),p='person:player',q='person:citizen-1',t=a.total(s);
assert.ok(a.registerAsset(s,{id:'site',kind:'property',owner:p}));
assert.ok(a.startProject(s,{id:'bridge',asset:'site',sponsor:p,contractor:q,name:'Boswick Bridge',stages:[{name:'build',cost:10,days:3}],facility:{id:'crossing',kind:'bridge',capacity:100,upkeep:2}}));
assert.equal(a.facilityById(s,'crossing'),null);a.advanceProjects(s);assert.equal(a.facilityById(s,'crossing'),null);
s.day=3;a.advanceProjects(s);assert.equal(s.projects[0].status,'complete');assert.equal(a.facilityAvailable(s,'crossing'),100);
assert.ok(a.useFacility(s,'crossing',q,5,1));assert.equal(a.facilityAvailable(s,'crossing'),95);
a.advanceProjects(s);assert.equal(s.facilities.length,1);assert.equal(a.total(s),t);assert.ok(a.validProjects(a.migrateSave(s)));
