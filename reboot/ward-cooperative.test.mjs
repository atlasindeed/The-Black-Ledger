import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {startCampaign} from './campaign-start.mjs';
import {act,actWardJob,census,advanceWorld} from './game.mjs';
import {observeWardJob,fundedWardVacancy,wardApplicationWindow} from './ward-production.mjs';
import {detail} from './lives.mjs';
import {employmentRecords} from './employment.mjs';
import {save,load} from './save.mjs';
const total=6033006;
const start=()=>startCampaign(1851);
function command(s,line){const r=act(s,line);if(r?.forcedRest||r?.travelOnly)throw Error('Unexpected interruption '+line);return r;}
function unchanged(s,f,msg){const before=structuredClone(s);assert.throws(f,msg);assert.deepEqual(s,before);}
test('fresh sixpence resident observes real local funded vacancy, attends and receives actual ward payroll; independent terminal replay',()=>{
 const s=start(),p=s.people[s.playerId],d=mkdtempSync(tmpdir()+'/ward-ordinary-');
 try{
  assert.equal(p.cash,6);assert.equal(p.locationWard,2);save(s,d+'/s');
  unchanged(s,()=>act(s,'wardapply 2'),/current local funded/);
  assert.equal(observeWardJob(s,p).ward,2);unchanged(s,()=>act(s,'wardapply 3'),/current local funded/);
  const opening=s.wards[2].cash;command(s,'wardapply 2');assert.equal(s.clock.units,4);assert.equal(s.wards[2].cash,opening);assert.equal(p.cash,6);
  assert.equal(employmentRecords(s,p).length,1);unchanged(s,()=>act(s,'wardapply 2'),/current local funded/);
  unchanged(s,()=>act(s,'wardwork'),/weekday shift/);
  command(s,'sleep 7h');command(s,'wardwork');assert.equal(s.clock.units,48);assert.equal(p.wardWorkEarned.units,16);
  command(s,'next');assert.deepEqual(p.lastWardPay,{week:2,ward:2,amount:6,units:160,fullWage:6});
  const f=s.wards[2].production.last;assert.equal(f.namedPayroll.find(x=>x.person===p.id).amount,6);assert.equal(f.namedPayroll.reduce((n,x)=>n+x.amount,0),f.wage);
  assert.equal(f.wage+f.aggregateWages,f.raw*200);assert.equal(census(s).money,total);
  const cli=spawnSync(process.execPath,['play.mjs',d+'/s'],{input:'wardjobs\nwardapply 2\nsleep 7h\nwardwork\nnext\nquit\n',encoding:'utf8',maxBuffer:32e6});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.deepEqual(load(d+'/s'),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('explicit NPC and player share same actor appointment, work time, actual location, resignation and wage',()=>{
 const a=start(),p=a.people[0];observeWardJob(a,p);
 const b=structuredClone(a);b.playerId=1;detail(b.people[1]);const q=b.people[p.id];assert.equal(q.locationWard,p.locationWard);
 command(a,'wardapply 2');actWardJob(b,q,'wardapply 2');assert.deepEqual(q.wardJob,p.wardJob);assert.equal(a.clock.units,b.clock.units);
 command(a,'sleep 7h');b.playerId=q.id;command(b,'sleep 7h');b.playerId=1;
 command(a,'wardwork');actWardJob(b,q,'wardwork');assert.deepEqual(q.wardWorkEarned,p.wardWorkEarned);assert.equal(a.clock.units,b.clock.units);
 command(a,'wardwork');actWardJob(b,q,'wardwork');assert.equal(p.wardWorkEarned.units,32);assert.deepEqual(q.wardWorkEarned,p.wardWorkEarned);
 unchanged(a,()=>act(a,'wardwork'),/weekday shift/);
 command(a,'wardresign');actWardJob(b,q,'wardresign');assert.equal(p.wardJob,undefined);assert.equal(q.wardJob,undefined);assert.deepEqual(p.wardResigned,q.wardResigned);assert.equal(a.clock.units,b.clock.units);
 command(a,'next');advanceWorld(b,1);assert.equal(p.lastWardPay.amount,1);assert.equal(q.lastWardPay.amount,1);assert.equal(census(a).money,total);assert.equal(census(b).money,total);
});
test('no actual attendance earns zero, full capacity or insufficient funds reject before time',()=>{
 const s=start(),p=s.people[0];observeWardJob(s,p);command(s,'wardapply 2');
 for(let i=0;i<7;i++)command(s,'sleep 24h');
 assert.equal(p.lastWardPay.amount,0);assert.equal(p.lastWardPay.units,0);assert.equal(p.wardJob.earned,0);assert.equal(census(s).money,total);
 const t=start(),q=t.people[0];observeWardJob(t,q);t.wards[2].production.last.raw=t.people.filter(x=>x.wardJob?.ward===2).length;
 unchanged(t,()=>act(t,'wardapply 2'),/current local funded/);
 const u=start(),r=u.people[0];observeWardJob(u,r);u.town.cash+=u.wards[2].cash;u.wards[2].cash=0;
 unchanged(u,()=>act(u,'wardapply 2'),/current local funded/);assert.equal(census(u).money,total);
});
test('observed notice cannot be applied from another ward; return restores eligibility; standing job blocks other applications',()=>{
 const s=start(),p=s.people[0];observeWardJob(s,p);command(s,'walk 3');assert.equal(p.locationWard,3);
 unchanged(s,()=>act(s,'wardapply 2'),/current local funded/);observeWardJob(s,p);command(s,'wardapply 3');assert.equal(p.wardJob.ward,3);assert.equal(employmentRecords(s,p).length,1);
 command(s,'walk 2');assert.equal(p.locationWard,2);observeWardJob(s,p);unchanged(s,()=>act(s,'wardapply 2'),/current local funded/);unchanged(s,()=>act(s,'wardresign'),/actual local cooperative/);
 command(s,'walk 3');command(s,'wardresign');assert.equal(employmentRecords(s,p).length,0);assert.equal(census(s).money,total);
});
test('actual standing and former attendance occupy cooperative capacity even without paid receipts',()=>{
 const s=start(),p=s.people[0],i=p.locationWard;observeWardJob(s,p);command(s,'wardapply '+i);
 const w=s.wards[i],roster=s.people.filter(x=>!x.dead&&!x.departed&&x.wardJob?.ward===i).length;
 w.production.last.raw=roster;assert.ok(w.production.last.workers.length<roster);assert.equal(fundedWardVacancy(s,i),false);
 command(s,'sleep 7h');command(s,'wardwork');command(s,'wardresign');assert.equal(p.wardJob,undefined);assert.ok(p.wardWorkEarned.units>0);assert.equal(fundedWardVacancy(s,i),false);
 s.week++;assert.equal(fundedWardVacancy(s,i,{settlement:true}),false);w.production.last.raw++;assert.equal(fundedWardVacancy(s,i,{settlement:true}),true);
});
test('coarse ward application uses remaining actual daily budget after lawful resignation',()=>{
 const s=start(),p=s.people[0],resignation={week:s.week,day:1,start:24,units:2,ward:p.homeWard};
 assert.deepEqual(wardApplicationWindow(s,p,resignation),{week:s.week,day:1,start:26,units:4,ward:p.homeWard,source:'observed funded local cooperative settlement'});
 assert.equal(wardApplicationWindow(s,p,{...resignation,start:29}),null);assert.equal(wardApplicationWindow(s,p,{...resignation,units:25}),null);
});
