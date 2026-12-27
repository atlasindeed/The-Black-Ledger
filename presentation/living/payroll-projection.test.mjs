import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from '../../reboot/campaign-start.mjs';import {advanceWorld} from '../../reboot/game.mjs';import {calendar} from '../../reboot/clock.mjs';import {wageEvidence} from '../../reboot/named-income.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';import {industryView} from '../../reboot/industry.mjs';
test('Daybook only projects actual owner or own-worker dated payroll rows, never private balances',()=>{
 const s=startCampaign(1851,{fullWorld:true});let b;for(let i=0;i<5;i++){advanceWorld(s,1);b=s.firms.find(b=>!b.illicit&&b.payrollReceipt?.employees.length&&b.owner!==s.playerId&&b.payrollReceipt.employees.every(x=>x.person!==s.playerId));if(b)break;}assert.ok(b);
 assert.ok(!projectPlayer(s,calendar).payroll.some(x=>x.firm===b.id));
 assert.deepEqual(projectPlayer(s,calendar).own_wage_evidence,wageEvidence(s.people[s.playerId]));
 const owner=structuredClone(s);owner.playerId=b.owner;const a=projectPlayer(owner,calendar).payroll.find(x=>x.firm===b.id);assert.equal(a.access,'business ledger');assert.equal(a.paid,b.payrollReceipt.paid);
 const worker=structuredClone(s);worker.playerId=b.payrollReceipt.employees[0].person;const w=projectPlayer(worker,calendar).payroll.find(x=>x.firm===b.id);assert.equal(w.access,'own receipt');assert.equal(w.employees.length,1);assert.equal(w.employees[0].person,worker.playerId);assert.equal(w.employees[0].workerOpening,undefined);assert.equal(w.employees[0].sick,undefined);assert.deepEqual(projectPlayer(worker,calendar).own_wage_evidence,wageEvidence(worker.people[worker.playerId]));assert.ok(projectPlayer(worker,calendar).own_wage_evidence.every(r=>r.sources.every(x=>!Object.hasOwn(x,'person'))));
});

test('owned industrial accounts expose actual dated statements, stock and aggregate owed wages only to the titleholder',()=>{
 const s=startCampaign(1851,{fullWorld:true});advanceWorld(s,2);
 const f=s.industry.facilities.find(f=>f.chain==='livestock'&&!f.outside&&f.statement?.spent['industrial payroll']>0&&f.statement?.received.goods>0&&f.shares?.[f.owner]>0&&f.owner!==s.playerId);assert.ok(f);
 const before=structuredClone(s);assert.ok(!(projectPlayer(s,calendar).facility_ledgers||[]).some(x=>x.facility===f.id));assert.deepEqual(s,before);
 const owner=structuredClone(s);owner.playerId=f.owner;const snapshot=structuredClone(owner),o=projectPlayer(owner,calendar).facility_ledgers.find(x=>x.facility===f.id),st=f.statement;
 assert.equal(o.name,f.name);assert.equal(o.cash,f.cash);assert.equal(o.share,f.shares[f.owner]);assert.deepEqual(o.stock,f.stock);assert.equal(o.statement.opening,st.opening);assert.equal(o.statement.closing,st.closing);assert.equal(o.statement.balanced,true);assert.equal(o.statement.income,Object.values(st.received).reduce((a,b)=>a+b,0));assert.equal(o.statement.expense,Object.values(st.spent).reduce((a,b)=>a+b,0));assert.equal(o.payroll,st.spent['industrial payroll']);assert.equal(o.tradeReceipts,st.received.goods);assert.equal(o.workforce.paid,f.weekly.length);assert.ok(industryView(owner,String(f.id),owner.people[owner.playerId]).includes(o.statement.opening+'d opening + '+o.statement.income+'d receipts'));assert.doesNotMatch(industryView(s,String(f.id),s.people[s.playerId]),/opening \+ .*receipts/);assert.deepEqual(owner,snapshot);
 const names=JSON.stringify(o);for(const key of ['workerOpening','personalCash','employees','knownOffers','cashAtAssessment'])assert.ok(!names.includes('"'+key+'"'));
 const noStatement=structuredClone(owner);delete noStatement.industry.facilities[f.id].statement;assert.equal(projectPlayer(noStatement,calendar).facility_ledgers.find(x=>x.facility===f.id).statement,null);
});
