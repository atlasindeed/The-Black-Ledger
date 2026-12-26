import assert from 'node:assert/strict';
import {stockFixture} from '../../reboot/outlet-payroll-fixture.mjs';
import {start,act,census} from '../../reboot/game.mjs';
import {calendar,clockUnits} from '../../reboot/clock.mjs';
import {outletPayrollQuote} from '../../reboot/industry.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {dayOrder} from './bridge.mjs';
export function outletCapitalScenario(){
 const {s,p,f,run,money}=stockFixture(),id=f.id,packets={};
 const capture=(key,state=s)=>{
  const before=structuredClone(state);packets[key]=projectPlayer(state,calendar);
  assert.deepEqual(state,before,'Projection cannot advance or change a life');
  return packets[key].own_outlets.owned.find(x=>x.id===id);
 };
 const blocked=(state,reason)=>{const before=structuredClone(state);assert.throws(()=>dayOrder(state,'fundstall',String(id)),reason);assert.deepEqual(state,before);};
 assert.equal(capture('fresh',start()),undefined);
 const remote=structuredClone(s);remote.people[p.id].locationWard=3;
 assert.equal(capture('remote',remote).payrollFunding.available,false);assert.match(packets.remote.own_outlets.owned.find(x=>x.id===id).payrollFunding.reason,/Visit your outlet/);blocked(remote,/Visit your outlet/);
 const stranger=s.people.find(q=>q.id!==p.id&&!q.dead&&!q.departed&&q.age>=18&&!(f.shares[q.id]>0));
 const outsider=structuredClone(s);outsider.playerId=stranger.id;
 assert.equal(capture('outsider',outsider),undefined);blocked(outsider,/your own recorded/);
 const resting=structuredClone(s);resting.people[p.id].schedule.fatigue=8;
 assert.equal(capture('resting',resting).payrollFunding.available,false);blocked(resting,/available owner/);
 const ready=capture('ready'),quote=outletPayrollQuote(s,p,f);
 assert.deepEqual(ready.payrollFunding,{...quote,available:true,durationUnits:4});
 const readyState=structuredClone(s),terminal=structuredClone(s);
 const beforeCash=p.cash,beforeUnit=clockUnits(s),beforeStock=structuredClone(f.stock),beforePaid=f.outlet.sold;
 const expected=act(terminal,'fundstall '+id);
 const receipt=dayOrder(s,'fundstall',String(id));assert.match(receipt,/payroll reserve for .*stock and title retained. Service not guaranteed/);
 assert.equal(expected.capital,quote.cost);assert.deepEqual(s,terminal);assert.equal(p.cash,beforeCash-quote.cost);assert.equal(clockUnits(s),beforeUnit+4);assert.deepEqual(f.stock,beforeStock);
 const funded=capture('funded');assert.equal(funded.payrollFunding.available,false);assert.equal(funded.cash,6);assert.equal(funded.stock,ready.stock);assert.equal(funded.share,ready.share);assert.equal(funded.titleWeek,ready.titleWeek);
 blocked(s,/stocked inactive/);
 const fundedState=structuredClone(s);run('next');assert.equal(f.outlet.openForWeek,s.week);assert.ok(f.outlet.lastWork.wage>0);assert.ok(f.outlet.sold>beforePaid);assert.equal(census(s).money,money);
 capture('operating');assert.equal(packets.operating.own_outlets.owned.find(x=>x.id===id).status,'staffed');
 return {packets,readyState,fundedState,fixture:{id,receipt,capital:quote.cost,stock:ready.stock,opening:ready.cash,beforeCash,afterCash:fundedState.people[p.id].cash,beforeUnit,afterUnit:clockUnits(fundedState),wages:f.outlet.lastWork.wage,paidSales:f.outlet.sold-beforePaid,money}};
}
