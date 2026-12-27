import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,advanceWorld,census} from './game.mjs';
import {startCampaign} from './campaign-start.mjs';
import {save,load} from './save.mjs';
import {death,heirs,eligibleHeirs} from './lives.mjs';
import {spawnSync} from 'node:child_process';
import {settleCombinedDebt} from './liability-settlement.mjs';
import {enablePoolLedger} from './pool-ledger.mjs';
import {recordJudgment} from './justice.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

test('seeded married borrower settles a real late-year loan with spouse; exact replay and creditor receipts',()=>{
 const s=start(1851),p=s.people[14];s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:"unrecorded"};
 advanceWorld(s,50);assert.equal(s.week,51);assert.equal(p.partner,13);assert.equal(s.people[p.partner].partner,p.id);
 const dir=mkdtempSync(tmpdir()+'/debt-replay-');
 try{
  save(s,dir+'/terminal');
  const cli=spawnSync(process.execPath,['play.mjs',dir+'/terminal'],{input:'loan\nquit\n',encoding:'utf8'});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);
  act(s,'loan');assert.deepEqual(load(dir+'/terminal'),s);assert.equal(p.bankDebt,68);assert.equal(p.debt,68);
  const money=census(s).money,bank=s.bank.cash;
  save(s,dir+'/loan');const t=load(dir+'/loan');assert.deepEqual(t,s);
  advanceWorld(s,1);advanceWorld(t,1);
  assert.equal(s.week,52);assert.equal(p.debt,0);assert.equal(p.bankDebt,0);
  assert.equal(s.bank.cash,bank+68);assert.equal(census(s).money,money);
  assert.deepEqual(s,t);save(s,dir+'/settled');assert.deepEqual(load(dir+'/settled'),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('combined debt uses actual payer funds, bank-first routing, and only genuine court receipts reduce a case',()=>{
 const s=startCampaign(1853),p=s.people[0];act(s,'loan');
 const partner=s.people[14],g=s.orgs[2],money=census(s).money;
 // Controlled mixed-claim fixture using the actual bank loan, actual existing
 // payer accounts, and a single outstanding civil docket balance.
 p.debt+=12;p.cases??=[];const c=recordJudgment(s,p,{offence:'civil assessment',venue:'Old Borough',fine:12,paid:0});
 enablePoolLedger(s);
 const initial={bank:s.bank.cash,court:s.court.cash,donor:partner.cash,borrower:p.cash};
 assert.deepEqual(settleCombinedDebt(s,p,p,4),{paid:4,bankPaid:4,courtPaid:0});
 assert.equal(c.balance,12);
 assert.deepEqual(settleCombinedDebt(s,p,partner,50),{paid:50,bankPaid:44,courtPaid:6});
 assert.equal(p.bankDebt,0);assert.equal(p.debt,6);assert.equal(c.balance,6);
 assert.equal(s.bank.cash,initial.bank+48);assert.equal(s.court.cash,initial.court+6);assert.equal(p.cash,initial.borrower-4);assert.equal(partner.cash,initial.donor-50);
 const organizationCash=g.cash;const due=Math.min(5,organizationCash);
 assert.deepEqual(settleCombinedDebt(s,p,g,5,{payerType:'organization'}),{paid:due,bankPaid:0,courtPaid:due});
 assert.equal(g.cash,organizationCash-due);
 assert.equal(c.balance,6-due);
 if(due){assert.equal(c.payments.at(-1).payerType,'organization');assert.equal(c.payments.at(-1).name,g.name);}
 assert.equal(c.payments[0].name,partner.name);assert.equal(c.payments[0].amount,6);
 assert.equal(s.bank.poolLedger.pending.received['bank debt payment'],48);assert.equal(s.court.poolLedger.pending.received['court debt payment'],6+due);
 assert.equal(census(s).money,money);
});

test('legacy inconsistent component from historical payment reconciles without another charge or creating debt',()=>{
 const s=start(),p=s.people[0];p.debt=0;p.bankDebt=64;
 const money=census(s).money,cash=p.cash,bank=s.bank.cash,court=s.court.cash;
 assert.deepEqual(settleCombinedDebt(s,p,p,4),{paid:0,bankPaid:0,courtPaid:0});
 assert.equal(p.bankDebt,0);assert.equal(p.debt,0);assert.equal(p.cash,cash);assert.equal(s.bank.cash,bank);assert.equal(s.court.cash,court);assert.equal(census(s).money,money);
 const count=s.events.filter(e=>e[2].kind==='debt reconciliation').length;assert.equal(count,1);
 settleCombinedDebt(s,p,p,4);
 assert.equal(s.events.filter(e=>e[2].kind==='debt reconciliation').length,count);
});

test('valid inherited bank liability is unchanged; old impossible component cannot pass to another household',()=>{
 for(const stale of [false,true]){
  const s=start(),p=s.people[14];s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};
  act(s,'loan');assert.equal(p.debt,68);assert.equal(p.bankDebt,68);
  if(stale)p.debt=0; // controlled legacy save inconsistency, not a new payment
  const q=eligibleHeirs(s,p)[0]||heirs(s,p).find(h=>h.age>=18)||heirs(s,p)[0];
  assert.ok(q);const debtBefore=q.debt||0,bankBefore=q.bankDebt||0,bank=s.bank.cash,money=census(s).money;
  death(s,p,'controlled mortality boundary');
  const record=s.estateRegistry.find(e=>e.subject.id===p.id);
  assert.equal(record.settlement.recipient,q.id);
  const amount=stale?0:68;
  assert.equal(record.estate.bankDebt,amount);assert.equal(record.estate.debt,amount);
  assert.equal(q.debt,debtBefore+amount);assert.equal(q.bankDebt||0,bankBefore+amount);
  assert.equal(s.bank.cash,bank);assert.equal(census(s).money,money);
 }
});
