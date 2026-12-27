import test from 'node:test';import assert from 'node:assert/strict';
import {validEarnedWageClaim,earnedWageOutstanding,creditEarnedWageReceipt,settleEarnedWagePayment} from './earned-wage-payment.mjs';
function witness(){const p={id:0,cash:6},heir={id:1,cash:0},town={cash:20},s={week:2,people:[p,heir],town},employer={cash:2},claim={person:0,dueWeek:2,amount:6,paid:0};return {p,heir,town,s,employer,claim};}
const terms=resolve=>({resolve,namedCategory:'industrial former payroll',estateCategory:'industrial former wage estate',channel:'industrial',employerId:4});
test('shared earned cash boundary leaves future, cashless and unresolved obligations unpaid; actual partial and remainder receipt only once',()=>{
 const {p,s,employer,claim,town}=witness();const total=p.cash+employer.cash+town.cash;
 let calls=0;const param=terms(id=>{calls++;assert.equal(id,p.id);return {account:p,direct:true};});
 s.week=1;assert.equal(settleEarnedWagePayment(s,employer,claim,param),null);assert.equal(calls,0);
 s.week=2;assert.equal(settleEarnedWagePayment(s,employer,claim,terms(()=>null)),null);assert.equal(claim.paid,0);assert.equal(employer.cash,2);
 let r=settleEarnedWagePayment(s,employer,claim,param);assert.equal(r.amount,2);assert.equal(claim.paid,2);assert.equal(earnedWageOutstanding(claim),4);assert.equal(p.cash,8);assert.equal(employer.cash,0);assert.equal(p.namedWageEvidence[0].paid,2);
 assert.equal(settleEarnedWagePayment(s,employer,claim,param),null);assert.equal(calls,1);
 town.cash-=4;employer.cash+=4;s.week=3;r=settleEarnedWagePayment(s,employer,claim,param);assert.equal(r.amount,4);assert.equal(claim.paid,6);assert.equal(p.cash,12);assert.equal(p.namedWageEvidence[1].paid,4);assert.equal(p.cash+employer.cash+town.cash,total);
 assert.equal(settleEarnedWagePayment(s,employer,claim,param),null);assert.equal(calls,2);
});
test('settled beneficiary account only receives actual estate cash, no named wage receipt or changed policy',()=>{
 const {p,heir,s,employer,claim}=witness();p.dead=1;
 const r=settleEarnedWagePayment(s,employer,claim,terms(()=>({account:heir,direct:false,estate:'recorded'})));
 assert.equal(r.amount,2);assert.equal(claim.paid,2);assert.equal(heir.cash,2);assert.equal(heir.namedWageEvidence,undefined);assert.equal(p.cash,6);
});
test('common amount validation and wrong/unbound recipient rejection before actual transfer; prior ordinary receipt credit is capped',()=>{
 const {p,heir,s,employer,claim}=witness(),before=structuredClone({p,heir,s,employer,claim});
 for(const bad of [{...claim,paid:7},{...claim,amount:-1},{...claim,dueWeek:'2'}]){
  assert.equal(validEarnedWageClaim(bad),false);assert.throws(()=>settleEarnedWagePayment(s,employer,bad,terms(()=>({account:p,direct:true}))),/Invalid earned wage claim/);
 }
 assert.throws(()=>settleEarnedWagePayment(s,employer,claim,terms(()=>({account:heir,direct:true}))),/Invalid direct earned wage claimant/);
 assert.throws(()=>settleEarnedWagePayment(s,employer,claim,terms(()=>({account:{id:1,cash:0},direct:false}))),/Invalid earned wage estate account/);
 assert.deepEqual({p,heir,s,employer,claim},before);
 assert.equal(creditEarnedWageReceipt(claim,9),6);assert.equal(creditEarnedWageReceipt(claim,3),0);assert.equal(claim.paid,6);assert.equal(p.cash,6);assert.equal(employer.cash,2);
});
