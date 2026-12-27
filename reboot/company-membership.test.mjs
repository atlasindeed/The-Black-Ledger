import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actAssociation,census} from './game.mjs';
import {prepareAssociation} from './association-world.mjs';
import {eligible} from './careers.mjs';
import {controls,validateFounding} from './commerce.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';

function control(s,p){
 s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};
}
function actualLawfulCompany(seed){
 const s=startCampaign(seed),chief=s.people[14],worker=s.people[13],money=census(s).money;
 control(s,chief);
 // Actual funds, organization charter, contribution, membership and owned
 // local premises. No injected funds, titles, allegiance or appointments.
 for(const cmd of ['loan','charter company MossTrade','dues 58','recruit 13','sleep 8h','branch freight 3'])act(s,cmd);
 const b=s.firms.at(-1),g=s.orgs.at(-1);
 assert.equal(b.market,'freight');assert.equal(b.corporate,true);assert.equal(b.illicit,false);assert.equal(b.house,0);
 assert.equal(b.cash,100);assert.equal(g.leader,chief.id);assert.equal(worker.house,g.id);
 control(s,worker);
 for(const cmd of ['sleep 8h','work '+b.id,'sleep 8h','work '+b.id,'sleep 8h','apply '+b.id])act(s,cmd);
 assert.equal(worker.job,b.id);
 const ordinaryPay=worker.namedWageEvidence.find(r=>r.week===1)?.sources.find(x=>x.channel==='casual firm'&&x.employer===b.id);
 assert.equal(ordinaryPay?.paid,25);assert.equal(ordinaryPay?.transfers,2);
 act(s,'readassociation '+b.id);
 assert.equal(census(s).money,money);
 return {s,chief,worker,b,g,money};
}

for(const seed of [1851,1853])test('lawful employee may leave a voluntary association without forfeiting ordinary work, seed '+seed,()=>{
 const {s,chief,worker,b,g,money}=actualLawfulCompany(seed),unit=s.clock.units;
 const a=structuredClone(s),t=structuredClone(s),dir=mkdtempSync(tmpdir()+'/company-exit-');
 control(a,a.people[chief.id]); // NPC receives the same explicit action, not player control.
 const cmd='associationreply '+b.id+' withdraw',title=structuredClone(b.shares);
 try{
  save(a,dir+'/npc-before');save(t,dir+'/player-before');
  const npcReplay=load(dir+'/npc-before'),playerReplay=load(dir+'/player-before');
  assert.deepEqual(npcReplay,a);assert.deepEqual(playerReplay,t);
  const response=actAssociation(a,a.people[worker.id],cmd),playerResponse=act(t,cmd);
  actAssociation(npcReplay,npcReplay.people[worker.id],cmd);act(playerReplay,cmd);
  assert.deepEqual(response,playerResponse);assert.deepEqual(a,npcReplay);assert.deepEqual(t,playerReplay);
  const cli=spawnSync(process.execPath,['play.mjs',dir+'/player-before'],{input:cmd+'\nquit\n',encoding:'utf8'});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.deepEqual(load(dir+'/player-before'),t);
  for(const state of [a,t]){
   const p=state.people[worker.id],firm=state.firms[b.id],org=state.orgs[g.id],history=p.associationHistory.at(-1);
   assert.equal(state.clock.units,unit+4);assert.equal(history.response,'withdraw');assert.equal(history.amount,0);
   assert.equal(history.beforeOrg,g.id);assert.equal(history.afterOrg,0);assert.equal(p.house,0);
   assert.equal(history.beforeJob,b.id);assert.equal(history.afterJob,b.id);assert.equal(p.job,b.id);
   assert.equal(p.cash,worker.cash);assert.equal(org.cash,g.cash);assert.equal(firm.cash,b.cash);
   assert.equal(firm.owner,chief.id);assert.deepEqual(firm.shares,title);assert.equal(org.leader,chief.id);
   assert.equal(eligible(p,firm),true);assert.equal(controls(state,p,firm),false);
   assert.throws(()=>prepareAssociation(state,p,'readassociation '+firm.id),/No available association notice/);
   assert.throws(()=>validateFounding(state,p,'freight',3,true),/capital/);
   assert.equal(census(state).money,money);
  }
  assert.deepEqual(a.people[worker.id].associationHistory,t.people[worker.id].associationHistory);
  // The ordinary employer actually funds the retained appointment in the
  // next weekly close. No free wage or identical arbitrary payout is added.
  act(a,'next');act(npcReplay,'next');assert.deepEqual(a,npcReplay);
  const payroll=a.firms[b.id].payrollReceipt.employees.find(x=>x.person===worker.id);
  assert.equal(payroll.paid,12);assert.equal(payroll.workerClosing-payroll.workerOpening,12);assert.ok(payroll.recordedWorkUnits>0);
  assert.equal(a.people[worker.id].job,b.id);assert.equal(a.people[worker.id].house,0);
  assert.equal(census(a).money,money);save(a,dir+'/paid');assert.deepEqual(load(dir+'/paid'),a);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
