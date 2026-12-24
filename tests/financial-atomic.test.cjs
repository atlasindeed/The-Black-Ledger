const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
const p='person:player',q='person:citizen-1',terms={id:'l',debtor:p,creditor:q,amount:20,dueDay:1};
function noChange(s,action){const before=JSON.stringify(s);assert.equal(action(),false);assert.equal(JSON.stringify(s),before);}
test('unfunded first loan does not initialize an empty obligation ledger',()=>{
 const s=a.fresh();assert.equal(Object.hasOwn(s,'obligations'),false);
 noChange(s,()=>a.issueLoan(s,{...terms,amount:999999}));
 assert.equal(Object.hasOwn(s,'obligations'),false);
});
test('invalid settlement log rejects transfer and loan before either balance changes',()=>{
 const s=a.fresh();s.settlements={};
 noChange(s,()=>a.moveMoney(s,q,p,20));
 noChange(s,()=>a.issueLoan(s,terms));
});
test('unsafe recipient balance and malformed obligation ledger reject atomically',()=>{
 const s=a.fresh();s.people[0].cash=Number.MAX_SAFE_INTEGER;
 noChange(s,()=>a.issueLoan(s,terms));noChange(s,()=>a.moveMoney(s,q,p,20));
 const t=a.fresh();t.obligations={};
 noChange(t,()=>a.createObligation(t,terms));noChange(t,()=>a.issueLoan(t,terms));
});
test('funded loan creates exactly one obligation and matching settlement',()=>{
 const s=a.fresh(),total=a.total(s),pCash=s.people[0].cash,qCash=s.people[1].cash;
 assert.ok(a.issueLoan(s,terms));
 assert.equal(s.people[0].cash,pCash+20);assert.equal(s.people[1].cash,qCash-20);
 assert.equal(s.obligations.length,1);assert.equal(s.settlements.length,1);
 assert.equal(s.settlements[0].amount,20);assert.equal(a.total(s),total);
 noChange(s,()=>a.issueLoan(s,terms));assert.ok(a.validObligations(a.migrateSave(s)));
});
