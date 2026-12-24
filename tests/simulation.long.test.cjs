const assert=require('node:assert/strict');
const {fresh,act,travel,total}=require('../src/simulation/simulation.js');
function run(){
 const s=fresh(),initial=total(s);
 assert.equal(travel(s,0,1),true);
 for(let day=0;day<365;day++){
  act(s,0,'work');
  assert.equal(act(s,0,'rest'),true,'day '+day);
  assert.equal(s.day,day+1);
  assert.equal(total(s),initial);
  for(const p of s.people){
   assert.ok(Number.isSafeInteger(p.cash)&&p.cash>=0);
   assert.ok(p.energy>=0&&p.energy<=100);
  }
  for(const n of Object.values(s.funds))assert.ok(Number.isSafeInteger(n)&&n>=0);
 }
 return s;
}
assert.deepEqual(run(),run());
console.log('365-day deterministic accounting regression passed twice');

const poor=fresh();poor.people[0].cash=0;poor.people[0].energy=0;
assert.equal(act(poor,0,'rest'),false);
assert.equal(act(poor,0,'shelter'),true);
assert.equal(poor.day,1);assert.equal(poor.people[0].energy,65);
assert.equal(travel(poor,0,1),true);assert.equal(act(poor,0,'work'),true);
assert.equal(poor.people[0].cash,30);
console.log('Poverty recovery regression passed');
