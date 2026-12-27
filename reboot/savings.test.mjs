import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,actSavings,census} from './game.mjs';
import {startCampaign} from './campaign-start.mjs';
import {savingsBalance,savingsView,settleSavings,verifySavings} from './savings.mjs';
import {ownWorth} from './social.mjs';
import {death,heirs} from './lives.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const arrive=s=>{act(s,'sleep 8h');act(s,'go reading-room');return s};
test('ordinary full-world player deposits and withdraws actual pennies through an available paid clerk; no change to total wealth',()=>{
 const s=arrive(startCampaign()),p=s.people[0],money=census(s).money,bank=s.bank.cash,worth=ownWorth(s,p);
 assert.equal(savingsView(s,p).available,true);
 let receipt=act(s,'bankdeposit 3');
 assert.equal(receipt.kind,'deposit');assert.equal(receipt.clerkName,'Forest Dye');assert.equal(s.clock.units,44);assert.equal(p.cash,3);
 assert.equal(s.bank.cash,bank);assert.equal(s.bank.savings.cash,3);assert.equal(savingsBalance(s,p),3);assert.equal(ownWorth(s,p),worth);
 receipt=act(s,'bankwithdraw 2');assert.equal(s.clock.units,48);assert.equal(receipt.balance,1);assert.equal(p.cash,5);
 assert.equal(census(s).money,money);assert.equal(verifySavings(s),true);
});
test('remote, closed, unaffordable and forged-owner orders reject without spending time or creating an account',()=>{
 let s=startCampaign(),p=s.people[0],snapshot=structuredClone(s);
 assert.throws(()=>act(s,'bankdeposit 3'),/No actual available/);assert.deepEqual(s,snapshot);
 s=arrive(s);snapshot=structuredClone(s);
 for(const line of ['bankdeposit 7','bankwithdraw 1','bankdeposit 0','bankdeposit -2','bankdeposit 2.5','bankdeposit 3 extra']){assert.throws(()=>act(s,line));assert.deepEqual(s,snapshot)}
 assert.throws(()=>actSavings(s,{...p},'bankdeposit 1'));assert.deepEqual(s,snapshot);
});
test('named NPC can use the same service and account, without exposing its balance or modifying player money',()=>{
 const s=arrive(start()),p=s.people[0],q=s.people[15],money=census(s).money,cash=q.cash;
 assert.equal(q.locationWard,0);
 const receipt=actSavings(s,q,'bankdeposit 25');assert.equal(receipt.unit,44);assert.equal(q.cash,cash-25);
 assert.equal(savingsBalance(s,q),25);assert.equal(savingsView(s,p).balance,0);assert.equal(savingsView(s,p).receipt,undefined);assert.equal(p.cash,6);
 assert.equal(s.playerId,0);assert.equal(census(s).money,money);
});
test('interest spends actual bank reserve; legitimate heir receives the account claim exactly once',()=>{
 const s=start(),q=s.people[13];s.playerId=q.id;s.dynasty=[q.id];q.residence??={kind:'unrecorded'};arrive(s);
 const heir=heirs(s,q).find(x=>x.age>=18),money=census(s).money,bank=s.bank.cash;
 assert.ok(heir);act(s,'bankdeposit 50');s.week=52;settleSavings(s);
 assert.equal(savingsBalance(s,q),51);assert.equal(s.bank.cash,bank-1);assert.equal(s.bank.savings.cash,51);
 death(s,q,'test estate');assert.equal(s.estateRegistry.at(-1).settlement.recipient,heir.id);
 assert.equal(s.bank.savings.accounts[q.id],undefined);assert.equal(savingsBalance(s,heir),51);assert.equal(s.bank.savings.cash,51);
 assert.equal(Object.values(s.bank.savings.accounts).reduce((n,a)=>n+a.balance,0),51);
 assert.equal(census(s).money,money);assert.equal(verifySavings(s),true);
});
test('unclaimed savings and personal cash pass to existing town custody exactly once, not an unrelated resident',()=>{
 const s=arrive(start()),q=s.people[15],money=census(s).money,bank=s.bank.cash;
 assert.deepEqual(heirs(s,q),[]);actSavings(s,q,'bankdeposit 50');s.week=52;settleSavings(s);
 assert.equal(savingsBalance(s,q),51);assert.equal(s.bank.cash,bank-1);assert.equal(s.bank.savings.cash,51);
 const town=s.town.cash,cash=q.cash;death(s,q,'test estate');const probate=s.estateRegistry.at(-1);
 assert.equal(probate.settlement.recipient,null);assert.equal(probate.settlement.custody,'town');assert.equal(probate.estate.savings,51);assert.equal(probate.settlement.unclaimedSavings,51);
 assert.equal(s.bank.savings.accounts[q.id],undefined);assert.equal(s.bank.savings.cash,0);assert.equal(s.town.cash,town+cash+51);
 assert.equal(census(s).money,money);assert.equal(verifySavings(s),true);
 const settled=structuredClone(s);death(s,q,'test estate');assert.deepEqual(s,settled);
});
test('actual terminal commands preserve exact save and receipt; no new savings state for an untouched world',()=>{
 const s=arrive(startCampaign()),d=mkdtempSync(tmpdir()+'/savings-');try{
 assert.equal(s.bank.savings,undefined);save(s,d+'/s.json');
 const cli=spawnSync(process.execPath,['play.mjs',d+'/s.json'],{cwd:process.cwd(),input:'bank\nbankdeposit 3\nbankwithdraw 2\nbank\nquit\n',encoding:'utf8',maxBuffer:12*1024*1024});
 assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/1d personal savings/);
 act(s,'bankdeposit 3');act(s,'bankwithdraw 2');assert.deepEqual(load(d+'/s.json'),s);
 }finally{rmSync(d,{recursive:true,force:true})}
});
