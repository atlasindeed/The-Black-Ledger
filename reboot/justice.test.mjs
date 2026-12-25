import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actJustice,advanceWorld,census} from './game.mjs';
import {justiceView,benchNews} from './justice.mjs';
import {clockUnits} from './clock.mjs';
import {replay,scheduledCommands} from './replay-timing.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const existingScenario=['pickpocket 1','theft 0','robbery 1'];
const oldCaseSequence=[...existingScenario,'wait 2','heist','wait 2'];
const ordinary=(s,commands)=>commands.forEach(c=>act(s,c));
const accepted=(s,commands)=>commands.forEach(c=>replay(s,c));
const arrive=['sleep 8h','go reading-room'];
const paidCase=()=>{const s=start();accepted(s,existingScenario);return s};
test('actual fresh existing game adjudication leads to named ordinary desk review; owner access only',()=>{
 const s=paidCase(),p=s.people[0],money=census(s).money;assert.equal(start().people[0].cash,6);
 const c=p.justiceCases[0];assert.equal(c.subjectName,'Kit Finch');assert.equal(c.fine,18);assert.equal(c.paidAtEntry,18);assert.equal(c.balance,0);assert.equal(p.record,1);
 assert.doesNotMatch(justiceView(s,s.people[15]),/case-0-1/);assert.doesNotMatch(benchNews(s,s.people[15]),/case-0-1|Administrative review/);
 const before=structuredClone(s);
 assert.throws(()=>actJustice(s,s.people[15],'caseconsult case-0-1'),/No accessible case/);assert.deepEqual(s,before);
 ordinary(s,arrive);const now=clockUnits(s);const q=s.people[s.government.publicDesk.clerk],pCash=p.cash;
 const r=act(s,'caseconsult case-0-1');assert.equal(r.clerk,q.id);assert.equal(r.clerkName,q.name);assert.equal(clockUnits(s),now+4);assert.equal(c.reviews.length,1);
 assert.equal(p.cash,pCash);assert.equal(p.record,1);assert.match(justiceView(s,p),/Administrative review with Forest Dye/);
 assert.equal(census(s).money,money);
});
test('voluntary fine payment uses actual earnings, actual court transfer, and clock; invalid amounts and remote cases are atomic',()=>{
 const s=start(),p=s.people[0],money=census(s).money;accepted(s,oldCaseSequence);
 ordinary(s,['sleep 8h','work 10','go reading-room','sleep 8h','idle 7h']);
 const c=p.justiceCases[1];assert.equal(c.balance,18);assert.equal(p.cash,14);assert.equal(p.debt,18);
 const before=structuredClone(s);
 for(const cmd of ['casepay case-0-2 99','casepay case-0-1 1','casepay case-0-2 -1','casepay case-0-2 1.5','casepay case-0-999 1','casepay case-0-2 1 extra']){
  assert.throws(()=>act(s,cmd));assert.deepEqual(s,before);
 }
 const n=clockUnits(s),court=s.court.cash;assert.deepEqual(act(s,'casepay case-0-2 8'),{status:'paid',amount:8,case:'case-0-2'});
 assert.equal(clockUnits(s),n+4);assert.equal(s.court.cash,court+8);assert.equal(p.cash,6);assert.equal(p.debt,10);assert.equal(c.balance,10);assert.equal(c.payments[0].amount,8);
 assert.equal(census(s).money,money);act(s,'next');assert.equal(c.balance,p.debt);assert.equal(census(s).money,money);
});
test('unchanged unattended world actually creates named NPC judgments without exposing them to player',()=>{
 const s=start(),money=census(s).money;advanceWorld(s,4);
 const defendants=s.people.filter(p=>p.id!==s.playerId&&p.justiceCases?.length);
 assert.ok(defendants.length>=2);
 assert.ok(defendants.some(p=>p.justiceCases.some(c=>c.payerType==='enterprise'&&c.firm!=null&&c.paidAtEntry===c.fine)));
 const q=defendants.find(p=>p.justiceCases.some(c=>c.payerType==='person'));
 assert.ok(q);assert.ok(q.justiceCases[0].subjectName);assert.doesNotMatch(justiceView(s,s.people[0]),new RegExp(q.justiceCases[0].id+' '));
 assert.equal(census(s).money,money);
});
test('normal fresh terminal replay and save/reload preserve all case records and accepted prior state',()=>{
 const s=paidCase();ordinary(s,[...arrive,'caseconsult case-0-1']);
 const d=mkdtempSync(tmpdir()+'/justice-');
 try{
  const file=d+'/s.json';const cli=spawnSync(process.execPath,['play.mjs',file],{cwd:process.cwd(),input:scheduledCommands(existingScenario).concat(arrive,'cases','caseconsult case-0-1','cases','quit').join('\n')+'\n',encoding:'utf8',maxBuffer:20*1024*1024});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/Administrative review with Forest Dye/);
  assert.deepEqual(load(file),s);save(s,file);assert.deepEqual(load(file),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('independently adjudicated NPC actually makes a case review on the same shared desk and clock as player',()=>{
 const s=start(),money=census(s).money;advanceWorld(s,4);
 ordinary(s,['sleep 6h','idle 2h']);
 const q=s.people[5],player=s.people[s.playerId],now=clockUnits(s),cash=q.cash;
 assert.equal(q.name,'Will Cole');assert.ok(q.justiceCases[0]);assert.equal(q.locationWard,0);
 const r=actJustice(s,q,'caseconsult '+q.justiceCases[0].id);
 assert.equal(r.clerkName,'Forest Dye');assert.equal(clockUnits(s),now+4);assert.equal(q.cash,cash);
 assert.equal(q.justiceCases[0].reviews.length,1);assert.equal(player.justiceCases,undefined);assert.doesNotMatch(benchNews(s,player),/Administrative review|case-5-1/);
 assert.equal(s.playerId,player.id);assert.equal(census(s).money,money);
});
