import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {reviewMunicipalRent} from './municipal-rent.mjs';import {publicPayrollReserve} from './civic.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
test('named actual public salaries reconcile with role-specific public ledger; no change to high treasury policy',()=>{
 const s=startCampaign(1851,{fullWorld:true}),money=census(s).money;advanceWorld(s,2);
 const g=s.government,rows=g.lastSalaryReceipt.employees;assert.ok(rows.length&&g.lastSalaryReceipt.total>0);
 assert.equal(g.lastSalaryReceipt.total,rows.reduce((n,x)=>n+x.paid,0));
 assert.equal(g.lastSalaryReceipt.total,Object.entries(g.poolLedger.last.spent).filter(([k])=>k.startsWith('public salary: ')).reduce((n,[,v])=>n+v,0));
 for(const x of rows){assert.ok(s.people[x.person]);assert.ok(x.paid<=x.due);}assert.equal(census(s).money,money);assert.equal(g.rentPolicy,undefined);
});
test('controlled active appropriation transfers only a fraction of actual collected rent, no extra business charge',()=>{
 const s=startCampaign(1851,{fullWorld:true}),money=census(s).money,g=s.government;
 // Explicit controlled policy fixture; natural late-city enactment is tested separately.
 g.rentPolicy={kind:'municipal rent appropriation',since:s.week,effective:s.week+1,until:s.week+26,rateNumerator:1,rateDenominator:4,reviewReserve:publicPayrollReserve(s)};
 advanceWorld(s,1);const r=g.lastRentAppropriation,received=s.town.poolLedger.last.received.rent;
 assert.equal(r.received,received);assert.equal(r.amount,Math.floor(received/4));assert.equal(g.poolLedger.last.received['municipal rent appropriation'],r.amount);assert.equal(s.town.poolLedger.last.spent['municipal rent appropriation'],r.amount);assert.equal(g.rentRevenue,r.amount);assert.equal(census(s).money,money);
 const d=mkdtempSync(tmpdir()+'/municipal-rent-');try{save(s,d+'/s');const t=load(d+'/s');assert.deepEqual(t,s);advanceWorld(s,1);advanceWorld(t,1);assert.deepEqual(t,s);}finally{rmSync(d,{recursive:true,force:true});}
});
