import test from 'node:test';import assert from 'node:assert/strict';
import {act,actOutletPayroll,census} from './game.mjs';import {outletPayrollQuote} from './industry.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {stockFixture} from './outlet-payroll-fixture.mjs';
test('actual bought shipment stranded by payroll reserve can reopen ordinary service through real local owner funding',()=>{
 const {s,p,f,run,money}=stockFixture(),stock=structuredClone(f.stock),cash=p.cash,opening=f.cash,unit=s.clock.units,prior=f.outlet.sold,id=f.id,count=s.industry.facilities.length;
 const quote=outletPayrollQuote(s,p,f),r=run('fundstall '+id);
 assert.equal(r.capital,6-opening);assert.equal(r.capital,quote.cost);assert.equal(p.cash,cash-r.capital);assert.equal(f.cash,6);assert.equal(s.clock.units,unit+4);assert.deepEqual(f.stock,stock);assert.equal(f.id,id);assert.equal(s.industry.facilities.length,count);assert.equal(f.closed,false);
 const settled=structuredClone(s);assert.throws(()=>act(s,'fundstall '+id),/stocked inactive/);assert.deepEqual(s,settled);
 run('next');assert.equal(f.outlet.openForWeek,s.week);assert.ok(f.outlet.lastWork.wage>0);assert.ok(f.outlet.sold>prior,'actual named paid sale after payroll');assert.equal(census(s).money,money);
 const d=mkdtempSync(join(tmpdir(),'outlet-capital-'));try{save(s,join(d,'s'));assert.deepEqual(load(join(d,'s')),s);}finally{rmSync(d,{recursive:true,force:true});}
});
test('remote or non-holder cannot fund another title; ordinary named NPC uses same timed action',()=>{
 const {s,p,f,run,money}=stockFixture(),id=f.id;const remote=structuredClone(s);remote.people[p.id].locationWard=3;const a=structuredClone(remote);assert.throws(()=>act(remote,'fundstall '+id),/Visit your outlet/);assert.deepEqual(remote,a);
 const outsider=structuredClone(s);outsider.playerId=1;const b=structuredClone(outsider);assert.throws(()=>act(outsider,'fundstall '+id),/proprietor/);assert.deepEqual(outsider,b);
 s.playerId=1;const before=s.clock.units,r=actOutletPayroll(s,p,'fundstall '+id);assert.equal(r.facility,id);assert.equal(s.clock.units,before+4);assert.equal(f.cash,6);assert.equal(census(s).money,money);
});
