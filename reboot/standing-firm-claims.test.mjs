import test from 'node:test';
import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {advanceUnits} from './clock.mjs';
import {clockUnits} from './action-time.mjs';
import {pay} from './market.mjs';
import {recordStandingFirmClaims,settleStandingFirmClaims,outstandingFirmWages} from './standing-firm-claims.mjs';
import {standingPayrollView} from './payroll-view.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('real standing appointment full attendance accrues unpaid wage on actual employer only; saved historical receipt is not retroactive debt', {timeout:180000},()=>{
 const s=startIntegratedExperimental(1851);advanceWorld(s,2);advanceUnits(s,()=>{throw Error('unexpected boundary')},671,null,true);
 const b=s.firms.find(b=>!b.illicit&&!b.house&&!b.corporate&&!b.closed&&s.people.some(p=>p.job===b.id&&(p.schedule?.work?.[b.id]||0)>=10));
 assert.ok(b);const p=s.people.find(p=>p.job===b.id&&(p.schedule?.work?.[b.id]||0)>=10),owner=s.people[b.owner],dueWeek=s.week+1,personal={cash:owner.cash,debt:owner.debt};
 // Controlled genuine liquidity loss before actual settlement; work already
 // happened through the clock, no invented attendance or cash injection.
 pay(b,s.town,b.cash,'controlled firm cash shortfall');assert.deepEqual({cash:owner.cash,debt:owner.debt},personal);
 // The integrated profile now enables this policy by default. Use the
 // same actual attended period, disable only the control before settlement.
 const old=structuredClone(s);delete old.ordinaryFirmWageClaims;assert.equal(old.firms[b.id].firmWageClaims,undefined);s.ordinaryFirmWageClaims=true;advanceWorld(s,1);advanceWorld(old,1);
 const oldFirm=old.firms[b.id],claim=b.firmWageClaims?.find(r=>r.person===p.id&&r.dueWeek===dueWeek);
 assert.ok(claim&&claim.recordedWorkUnits>=160&&claim.amount>0);assert.equal(claim.amount,claim.contractDue-claim.paidAtPayroll);assert.equal(claim.firm,b.id);assert.equal(outstandingFirmWages(b),b.firmWageClaims.reduce((n,r)=>n+r.amount-r.paid,0));
 assert.equal(claim.paid,claim.payments.reduce((n,r)=>n+r.amount,0));assert.ok(claim.payments.every(r=>r.recipient===p.id));
 assert.equal(oldFirm.firmWageClaims,undefined);
 const before=structuredClone(old);old.ordinaryFirmWageClaims=true;assert.equal(settleStandingFirmClaims(old,oldFirm),0);delete old.ordinaryFirmWageClaims;assert.deepEqual(old,before);
 assert.equal(census(s).money,6033006);assert.equal(census(old).money,6033006);
 assert.ok(standingPayrollView(s,p,b).claims.some(r=>r.person===p.id&&r.dueWeek===dueWeek));
 assert.ok(standingPayrollView(s,s.people[b.owner],b).claims.some(r=>r.person===p.id&&r.dueWeek===dueWeek));
 const stranger=s.people.find(x=>!x.dead&&!x.departed&&x.id!==p.id&&x.id!==b.owner&&x.job!==b.id&&!b.payrollReceipt.employees.some(r=>r.person===x.id));
 assert.equal(standingPayrollView(s,stranger,b),null);
 const d=mkdtempSync(join(tmpdir(),'standing-claim-'));try{const path=join(d,'save');save(s,path);const q=load(path);assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);assert.equal(census(s).money,6033006);}finally{rmSync(d,{recursive:true,force:true});}
});
