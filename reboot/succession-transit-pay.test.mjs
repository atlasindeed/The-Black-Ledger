import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {startCampaign} from './campaign-start.mjs';
import {act,census} from './game.mjs';
import {detail,eligibleHeirs} from './lives.mjs';
import {employmentIdentity} from './employment.mjs';
import {save,load} from './save.mjs';
import {transitFullWage} from './employment-exit.mjs';

const payReceipt=(p,week,route)=>p.namedWageEvidence?.find(r=>r.week===week)?.sources.find(x=>x.channel==='omnibus'&&x.employer===route);
function actualParent(seed,id){
 const s=startCampaign(seed),p=s.people[id],q=eligibleHeirs(s,p)[0],r=s.transport.routes[q.transitJob],f=s.industry.facilities[17],money=census(s).money;
 assert.ok(q.age>=18&&!q.rep&&r.workers.includes(q.id)&&employmentIdentity(s,q).kind==='transit');
 // Test viewpoint is the existing real parent; no invented kinship, work,
 // cash, title, health relationship or estate beneficiary. Their actual
 // loan and subscription execute ordinary player commands before mortality.
 detail(p);s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};
 return {s,p,q,r,f,money};
}
for(const [seed,id,travel] of [[1851,102,0],[1853,108,120]])test('coarse transit worker keeps actual completed wages on promotion into adult heir, seed '+seed,()=>{
 const {s,p,q,r,f,money}=actualParent(seed,id),owner=f.owner,home=q.homeWard;
 act(s,'loan');assert.equal(p.bankDebt,48);act(s,'industryinvest 17');assert.equal(f.shares[p.id],25);assert.equal(f.owner,owner);assert.equal(p.cash,31);
 p.health.ageWeeks=p.health.baseline*52; // controlled mortality only
 const dir=mkdtempSync(tmpdir()+'/succession-transit-pay-');
 try{
  save(s,dir+'/before');const replay=load(dir+'/before');assert.deepEqual(replay,s);
  act(s,'next');act(replay,'next');assert.deepEqual(replay,s);
  const heir=s.people[q.id],estate=s.estateRegistry.at(-1),period=s.week;
  assert.equal(period,2);assert.equal(s.playerId,q.id);assert.equal(estate.settlement.playerSuccessor,q.id);assert.equal(estate.settlement.recipient,q.id);
  assert.ok(heir.rep);assert.equal(heir.bankDebt,48);assert.equal(heir.debt,48);assert.equal(estate.settlement.transferredCash,28);assert.equal(estate.settlement.transferredDebt,48);
  assert.equal(f.owner,owner);assert.equal(f.shares[q.id],25);assert.equal(f.shares[p.id],undefined);
  assert.equal(heir.homeWard,home);assert.equal(heir.transitJob,r.id);assert.ok(r.workers.includes(heir.id));
  assert.equal(heir.lastCommute.week,period);assert.equal(heir.lastCommute.days,5);assert.equal(heir.lastCommute.units,travel);
  assert.deepEqual(heir.schedule.lastWeekWork,{});assert.equal(heir.transitPromotionAttendance,undefined);
  const paid=payReceipt(heir,period,r.id);assert.equal(paid.paid,transitFullWage(r,heir,period));assert.equal(paid.transfers,1);assert.equal(paid.paid,2);
  assert.equal(census(s).money,money);save(s,dir+'/after');const opened=load(dir+'/after');assert.deepEqual(opened,s);
  // The next settled period is ordinary detailed work, not prior coarse
  // attendance. A repeated save/reopen cannot create another old payment.
  act(s,'next');act(opened,'next');assert.deepEqual(opened,s);assert.equal(payReceipt(heir,period,r.id).transfers,1);assert.equal(heir.transitPromotionAttendance,undefined);
  assert.equal(heir.debt,44);assert.equal(heir.bankDebt,44);assert.equal(census(s).money,money);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('same inherited local industrial title and zero actual transit attendance do not create wages',()=>{
 const {s,p,q,r,f,money}=actualParent(1853,100);assert.equal(f.owner,p.id);act(s,'loan');p.health.ageWeeks=p.health.baseline*52;act(s,'next');
 const heir=s.people[q.id];assert.equal(s.playerId,q.id);assert.equal(f.owner,q.id);assert.equal(f.shares[q.id],100);
 assert.equal(heir.lastCommute.week,s.week);assert.equal(heir.lastCommute.days,0);assert.equal(payReceipt(heir,s.week,r.id),undefined);
 assert.equal(heir.transitPromotionAttendance,undefined);assert.equal(census(s).money,money);
});
