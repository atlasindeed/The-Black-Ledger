import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
test('an actual named ordinary payroll reconciles individual cash, rent, recorded work and firm statement; exact saved state',()=>{
 const s=startCampaign(1851,{fullWorld:true}),money=census(s).money;let receipts=[];
 // actual opening standing appointment, not a manually funded fixture
 for(let i=0;i<4;i++){advanceWorld(s,1);receipts=s.firms.filter(b=>!b.illicit&&b.payrollReceipt?.week===s.week&&b.payrollReceipt.employees.length);if(receipts.length)break;}
 assert.ok(receipts.length);for(const b of receipts){const r=b.payrollReceipt;assert.equal(r.opening-r.rent-r.paid,r.closing);assert.equal(r.paid,b.statement.spent.payroll??0);assert.equal(r.rent,b.statement.spent.rent??0);for(const x of r.employees){assert.ok(s.people[x.person]);assert.equal(x.workerClosing-x.workerOpening,x.paid);assert.ok(Number.isSafeInteger(x.recordedWorkUnits));assert.ok(x.paid<=x.due);}}
 assert.equal(census(s).money,money);const d=mkdtempSync(tmpdir()+'/standing-payroll-');try{save(s,d+'/s');const q=load(d+'/s');assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);}finally{rmSync(d,{recursive:true,force:true});}
});
