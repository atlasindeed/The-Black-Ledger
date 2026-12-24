const assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');const s=a.fresh(),p='person:player',q='person:citizen-1',t=a.total(s);
assert.ok(a.registerAsset(s,{id:'site',kind:'property',owner:p}));
assert.ok(a.startProject(s,{id:'library',asset:'site',sponsor:p,contractor:q,name:'Boswick Library',stages:[{name:'foundation',cost:20,days:3},{name:'building',cost:30,days:5}]}));
a.advanceProjects(s);assert.equal(s.people[0].cash,22);assert.equal(s.projects[0].status,'building');
a.advanceProjects(s);assert.equal(s.people[0].cash,22);
s.day=3;a.advanceProjects(s);assert.equal(s.projects[0].status,'pending');assert.equal(s.projects[0].stage,1);
assert.ok(a.moveMoney(s,q,p,10));a.advanceProjects(s);assert.equal(s.projects[0].status,'building');assert.equal(s.projects[0].spent,50);
s.day=8;a.advanceProjects(s);assert.equal(s.projects[0].status,'complete');assert.equal(a.total(s),t);assert.ok(a.validProjects(a.migrateSave(s)));assert.ok(s.events.some(e=>e.text==='Boswick Library completed.'));
