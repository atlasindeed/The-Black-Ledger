import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {civicWeek} from './civic.mjs';import {pay} from './market.mjs';import {recordPublicSalaryLiability,ownPublicSalaryClaims} from './public-salary-liability.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';
test('actual public payroll records earned minus real paid wages, no funds or duplicate claim',()=>{
 const s=startCampaign(1851),money=census(s).money,g=s.government;advanceWorld(s,2);
 const l=g.publicSalaryLiability;assert.equal(l.earned,l.paid);assert.equal(l.outstanding,0);
 // Controlled scarcity fixture, actual ledger transfer and actual civic payroll
 // authority, not a claim about an ordinary historical cash outcome.
 pay(g,s.town,g.cash);pay(s.court,s.town,s.court.cash);s.week++;
 civicWeek(s);const r=g.lastSalaryReceipt;const earned=r.employees.reduce((n,x)=>n+Math.floor(x.due*x.attendance),0);assert.ok(earned>0);
 const unpaid=earned-r.total;assert.ok(unpaid>0);assert.equal(l.outstanding,unpaid);assert.equal(l.earned,l.paid+l.outstanding);assert.equal(l.claims.reduce((n,c)=>n+c.outstanding,0),unpaid);
 assert.ok(l.claims.every(c=>c.week===s.week&&c.earned>c.paid&&c.outstanding===c.earned-c.paid));
 const p=s.people[l.claims[0].person],other=s.people.find(p=>!l.claims.some(c=>c.person===p.id));
 assert.ok(ownPublicSalaryClaims(s,p).length);assert.deepEqual(ownPublicSalaryClaims(s,other),[]);assert.deepEqual(ownPublicSalaryClaims(s,{...p}),[]);assert.deepEqual(ownPublicSalaryClaims(s,null),[]);
 const before=structuredClone(s);recordPublicSalaryLiability(s,r);assert.deepEqual(s,before);assert.equal(census(s).money,money);
 const dir=mkdtempSync(join(tmpdir(),'public-salary-'));try{save(s,join(dir,'save'));assert.deepEqual(load(join(dir,'save')),s);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('older save begins only on next actual payroll, not reconstructed historical cash or arrears',()=>{
 const s=startCampaign(1851);advanceWorld(s,2);const g=s.government;delete g.publicSalaryLiability;const money=census(s).money;advanceWorld(s,1);const l=g.publicSalaryLiability;
 assert.equal(l.firstWeek,s.week);assert.equal(l.periods,1);assert.equal(l.earned,l.paid+l.outstanding);assert.equal(l.paid,g.lastSalaryReceipt.total);assert.equal(census(s).money,money);
});
