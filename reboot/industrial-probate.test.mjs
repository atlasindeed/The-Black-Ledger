import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {startCampaign} from './campaign-start.mjs';
import {act,advanceWorld,census} from './game.mjs';
import {death,heirs} from './lives.mjs';
import {syncPremises} from './premise-world.mjs';
import {save,load} from './save.mjs';

function buyActualInterest(s,p,f){
 const previous=s.playerId,previousDynasty=s.dynasty;
 s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};
 const opening=p.cash,company=f.cash,controlling=f.owner;
 for(const cmd of ['work 10','sleep 8h','work 10','sleep 8h','industryinvest '+f.id])act(s,cmd);
 assert.equal(f.shares[p.id],25);assert.equal(f.shares[controlling],75);assert.equal(f.owner,controlling);
 assert.equal(f.cash-company,97);assert.equal(p.cash,opening+25-97);
 s.playerId=previous;s.dynasty=previousDynasty;
 return controlling;
}
for(const seed of [1851,1853])test('funded lawful industrial minority probate and actual legal recipient, seed '+seed,()=>{
 const s=startCampaign(seed),p=s.people[13],f=s.industry.facilities[17],owner=buyActualInterest(s,p,f),money=census(s).money;
 assert.equal(heirs(s,p)[0].id,16);assert.equal(p.cash,8);
 const dir=mkdtempSync(tmpdir()+'/industrial-estate-');
 try{
  save(s,dir+'/before');const other=load(dir+'/before');assert.deepEqual(other,s);
  for(const state of [s,other]){death(state,state.people[p.id],'estate regression fixture');syncPremises(state);}
  assert.deepEqual(other,s);const e=s.estateRegistry.at(-1),transfer=e.settlement.industryTransfers[0],pre=e.estate.industryHoldings[0];
  assert.equal(e.settlement.recipient,16);assert.equal(e.settlement.transferredCash,8);
  assert.deepEqual(pre,{facility:17,name:f.name,chain:f.chain,owner:false,controller:owner,shares:25});
  assert.deepEqual(transfer,{facility:17,facilityName:f.name,subject:13,recipient:16,recipientName:s.people[16].name,basis:'legal-heir',shares:25,recipientSharesBefore:0,recipientSharesAfter:25,controllerBefore:owner,controllerAfter:owner});
  assert.equal(f.shares[16],25);assert.equal(f.shares[13],undefined);assert.equal(f.owner,owner);assert.equal(census(s).money,money);
  save(s,dir+'/after');assert.deepEqual(load(dir+'/after'),s);
  advanceWorld(s,2);advanceWorld(other,2);assert.deepEqual(other,s);assert.equal(census(s).money,money);
  // Historical snapshots without either field remain unknown and unchanged.
  const legacy=structuredClone(s);for(const x of legacy.estateRegistry){delete x.estate.industryHoldings;delete x.settlement.industryTransfers;}
  save(legacy,dir+'/legacy');assert.deepEqual(load(dir+'/legacy'),legacy);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('annual background estate captures actual controlling title and recipient from existing family',()=>{
 const s=startCampaign(1851),money=census(s).money;advanceWorld(s,50);
 const f=s.industry.facilities[3],p=s.people[f.owner],recipient=heirs(s,p)[0];
 assert.ok(!p.rep&&recipient&&f.shares[p.id]>0);
 // The fixture advances mortality only; the actual existing proprietor,
 // current shares, kinship, and annual legal ordering are not fabricated.
 p.health.ageWeeks=p.health.baseline*52;
 const dir=mkdtempSync(tmpdir()+'/annual-industrial-estate-');
 try{
  save(s,dir+'/before');const other=load(dir+'/before');assert.deepEqual(other,s);
  advanceWorld(s,2);advanceWorld(other,2);assert.deepEqual(other,s);
  const e=s.estateRegistry.find(x=>x.subject.id===p.id);assert.ok(e);assert.equal(e.mode,'background');assert.equal(e.settlement.recipient,recipient.id);
  const pre=e.estate.industryHoldings.find(x=>x.facility===f.id),r=e.settlement.industryTransfers.find(x=>x.facility===f.id);
  assert.ok(pre.owner);assert.equal(r.basis,'legal-heir');assert.equal(r.recipient,recipient.id);assert.equal(r.shares,pre.shares);assert.equal(f.owner,recipient.id);assert.equal(f.shares[recipient.id],r.recipientSharesAfter);assert.equal(census(s).money,money);
  save(s,dir+'/after');assert.deepEqual(load(dir+'/after'),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
for(const seed of [1851,1853])test('industrial minority with no kin labels actual unrelated fallback, seed '+seed,()=>{
 const s=startCampaign(seed),p=s.people[15],f=s.industry.facilities[17],owner=f.owner,money=census(s).money;
 s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};
 for(const cmd of ['work 10','sleep 8h','work 10','sleep 8h','walk 3','industryinvest 17'])act(s,cmd);
 assert.equal(p.cash,22);assert.equal(p.debt,0);assert.equal(heirs(s,p).length,0);assert.equal(f.shares[p.id],25);
 const dir=mkdtempSync(tmpdir()+'/industrial-fallback-');
 try{
  save(s,dir+'/before');const other=load(dir+'/before');assert.deepEqual(other,s);
  for(const row of [s,other]){death(row,row.people[p.id],'estate regression fixture');syncPremises(row);}
  assert.deepEqual(other,s);assert.ok(s.gameOver);
  const e=s.estateRegistry.at(-1),r=e.settlement.industryTransfers[0];assert.equal(e.settlement.recipient,40);assert.equal(r.recipient,40);assert.equal(r.basis,'legacy-fallback');
  assert.equal(r.controllerBefore,owner);assert.equal(r.controllerAfter,owner);assert.equal(r.shares,25);assert.equal(f.shares[40],25);assert.equal(f.shares[p.id],undefined);assert.equal(census(s).money,money);
  save(s,dir+'/after');assert.deepEqual(load(dir+'/after'),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
