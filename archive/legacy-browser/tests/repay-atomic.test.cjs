const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
function setup(){
 const s=a.fresh();s.people[1].place=s.people[0].place;
 const relationship={debts:{0:12,1:6},obligation:18,trust:3,familiarity:3,respect:0,lastDay:s.day};
 s.relationships['0:1']=relationship;return {s,relationship};
}
test('invalid repayment never mutates funds, relationship or history',()=>{
 const mutations=[
  x=>x.relationship.debts[0]=-5,x=>x.relationship.debts[0]=1.25,x=>x.relationship.debts[0]='5',
  x=>x.s.events={},x=>x.s.people[1].cash=Number.MAX_SAFE_INTEGER,
  x=>x.s.people[0].cash=11,x=>x.s.people[1].place=(x.s.people[0].place+1)%8,
  x=>x.relationship.debts[1]=-1,x=>x.relationship.trust=NaN
 ];
 for(const mutate of mutations){
  const x=setup();mutate(x);const old=JSON.stringify(x.s);
  assert.equal(a.repay(x.s,0,1),false);assert.equal(JSON.stringify(x.s),old);
 }
 const x=setup(),old=JSON.stringify(x.s);assert.equal(a.repay(x.s,0,0),false);assert.equal(JSON.stringify(x.s),old);
});
test('valid reciprocal repayment preserves the other debt and conserves money',()=>{
 const {s,relationship}=setup(),initial=a.total(s),cash=s.people.map(p=>p.cash);
 assert.ok(a.repay(s,0,1));assert.equal(s.people[0].cash,cash[0]-12);assert.equal(s.people[1].cash,cash[1]+12);
 assert.deepEqual(relationship.debts,{1:6});assert.equal(relationship.obligation,6);assert.equal(relationship.trust,4);
 assert.equal(a.total(s),initial);assert.match(s.events.at(-1).text,/repaid/);
 const after=JSON.stringify(s);assert.equal(a.repay(s,0,1),false);assert.equal(JSON.stringify(s),after);
 assert.ok(a.repay(s,1,0));assert.equal(a.total(s),initial);assert.equal(relationship.obligation,0);
});
test('real social loan and repayment round-trip preserves money',()=>{
 const s=a.fresh();s.people[1].place=s.people[0].place;const initial=a.total(s),cash=s.people.map(p=>p.cash);
 for(let i=0;i<3;i++)assert.ok(a.socialAct(s,0,1,'talk'));
 assert.ok(a.socialAct(s,0,1,'favor'));assert.equal(s.people[0].cash,cash[0]+12);
 const loaded=a.migrateSave(s);assert.ok(a.repay(loaded,0,1));assert.equal(loaded.people[0].cash,cash[0]);assert.equal(loaded.people[1].cash,cash[1]);assert.equal(a.total(loaded),initial);
});
