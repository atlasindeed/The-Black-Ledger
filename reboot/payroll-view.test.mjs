import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld} from './game.mjs';import {standingPayrollView} from './payroll-view.mjs';import {portfolio} from './portfolio.mjs';
test('actual existing owner and employee have distinct dated payroll facts, unrelated player sees none',()=>{
 const s=startCampaign(1851,{fullWorld:true});let b;
 for(let i=0;i<5;i++){advanceWorld(s,1);b=s.firms.find(b=>!b.illicit&&b.payrollReceipt?.employees.length&&b.owner!==s.playerId&&b.payrollReceipt.employees.every(x=>x.person!==s.playerId));if(b)break;}
 assert.ok(b);const before=structuredClone(s),r=b.payrollReceipt,owner=s.people[b.owner],worker=s.people[r.employees[0].person],outside=s.people[s.playerId];
 const a=standingPayrollView(s,owner,b),w=standingPayrollView(s,worker,b);assert.equal(a.access,'business ledger');assert.equal(a.paid,r.paid);assert.equal(a.rent,r.rent);assert.equal(w.access,'own receipt');assert.equal(w.paid,undefined);assert.equal(w.employees.length,1);assert.equal(w.employees[0].person,worker.id);assert.equal(w.employees[0].workerOpening,undefined);assert.equal(w.employees[0].sick,undefined);assert.equal(standingPayrollView(s,outside,b),null);assert.equal(standingPayrollView(s,{...owner},b),null);assert.ok(portfolio(s,'payroll '+b.id));assert.deepEqual(s,before);
});
