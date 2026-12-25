const assert=require('node:assert/strict');const {fresh,act,travel,total}=require('../src/simulation/simulation.js');const s=fresh(),initial=total(s);assert.equal(act(s,0,'work'),false);assert.equal(travel(s,0,1),true);assert.equal(act(s,0,'work'),true);assert.equal(s.people[0].cash,72);assert.equal(act(s,0,'rest'),true);assert.equal(s.day,1);assert.equal(total(s),initial);assert.deepEqual(fresh(),fresh());assert.equal(travel(s,0,99),false);const {validSave}=require('../src/simulation/simulation.js');
assert.equal(validSave(JSON.parse(JSON.stringify(s))),true);
assert.equal(validSave({version:1}),false);
const bad=fresh();bad.people[0].cash=-1;assert.equal(validSave(bad),false);
const before=JSON.stringify(s);assert.equal(act(s,99,'work'),false);assert.equal(travel(s,99,1),false);assert.equal(act(s,0,'constructor'),false);assert.equal(JSON.stringify(s),before);
console.log('16 assertions passed');