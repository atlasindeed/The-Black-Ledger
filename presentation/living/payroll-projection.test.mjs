import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from '../../reboot/campaign-start.mjs';import {advanceWorld} from '../../reboot/game.mjs';import {calendar} from '../../reboot/clock.mjs';import {wageEvidence} from '../../reboot/named-income.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
test('Daybook only projects actual owner or own-worker dated payroll rows, never private balances',()=>{
 const s=startCampaign(1851,{fullWorld:true});let b;for(let i=0;i<5;i++){advanceWorld(s,1);b=s.firms.find(b=>!b.illicit&&b.payrollReceipt?.employees.length&&b.owner!==s.playerId&&b.payrollReceipt.employees.every(x=>x.person!==s.playerId));if(b)break;}assert.ok(b);
 assert.ok(!projectPlayer(s,calendar).payroll.some(x=>x.firm===b.id));
 assert.deepEqual(projectPlayer(s,calendar).own_wage_evidence,wageEvidence(s.people[s.playerId]));
 const owner=structuredClone(s);owner.playerId=b.owner;const a=projectPlayer(owner,calendar).payroll.find(x=>x.firm===b.id);assert.equal(a.access,'business ledger');assert.equal(a.paid,b.payrollReceipt.paid);
 const worker=structuredClone(s);worker.playerId=b.payrollReceipt.employees[0].person;const w=projectPlayer(worker,calendar).payroll.find(x=>x.firm===b.id);assert.equal(w.access,'own receipt');assert.equal(w.employees.length,1);assert.equal(w.employees[0].person,worker.playerId);assert.equal(w.employees[0].workerOpening,undefined);assert.equal(w.employees[0].sick,undefined);assert.deepEqual(projectPlayer(worker,calendar).own_wage_evidence,wageEvidence(worker.people[worker.playerId]));assert.ok(projectPlayer(worker,calendar).own_wage_evidence.every(r=>r.sources.every(x=>!Object.hasOwn(x,'person'))));
});
