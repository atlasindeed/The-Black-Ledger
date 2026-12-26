import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {load} from './save.mjs';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const here=dirname(fileURLToPath(import.meta.url)),flag='--proprietor-choice';
function call(path,options,input='quit\n',seed=1851){return spawnSync(process.execPath,[join(here,'play.mjs'),path,'--seed',String(seed),...options],{input,encoding:'utf8',timeout:120000});}
test('new full-world proprietor choice is selectable, preserves existing saves, and matches actual terminal decisions',()=>{
 const dir=mkdtempSync(join(tmpdir(),'proprietor-launch-'));try{
 const old=join(dir,'old'),fresh=join(dir,'fresh'),bad=join(dir,'bad');const normal=startCampaign(1851);
 assert.equal(normal.ordinaryProprietorChoice,undefined);assert.equal(startCampaign(1851,{fullWorld:false,ordinaryProprietorChoice:true}).ordinaryProprietorChoice,undefined);
 const direct=startCampaign(1851,{ordinaryProprietorChoice:true});assert.equal(direct.ordinaryProprietorChoice,true);
 assert.equal(call(old,['--full-world']).status,0);assert.deepEqual(load(old),normal);const original=readFileSync(old);
 const wrong=call(old,['--full-world',flag]);assert.notEqual(wrong.status,0);assert.match(wrong.stderr,/selected only at new campaign creation/);assert.deepEqual(readFileSync(old),original);
 assert.notEqual(call(bad,[flag]).status,0);
 const actual=call(fresh,['--full-world',flag],'wait 2\nquit\n');assert.equal(actual.status,0,actual.stderr);advanceWorld(direct,2);
 const s=load(fresh);assert.deepEqual(s,direct);assert.equal(census(s).money,6033006);
 const accepted=s.people.filter(p=>p.lastOrdinaryInvestmentDecision?.invest),refused=s.people.filter(p=>p.lastOrdinaryInvestmentDecision&&!p.lastOrdinaryInvestmentDecision.invest);
 assert.ok(accepted.length>0&&refused.length>0);assert.ok(accepted.every(p=>p.lastOrdinaryInvestmentDecision.personalAfter>=p.lastOrdinaryInvestmentDecision.reserve));
 assert.ok(refused.every(p=>p.lastOrdinaryInvestmentDecision.facility==null));
 assert.equal(call(fresh,[]).status,0);assert.deepEqual(load(fresh),s);assert.equal(call(fresh,[flag]).status,0);assert.deepEqual(load(fresh),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('combining new proprietor/work/food options retains exact terminal and direct save state for 13 actual weeks',()=>{
 const dir=mkdtempSync(join(tmpdir(),'proprietor-combined-'));try{
 const path=join(dir,'all'),flags=['--full-world',flag,'--physical-provisions','--voluntary-work'],opt={ordinaryProprietorChoice:true,monthlyProvisionPolicy:true,appointmentExitAutonomy:true},direct=startCampaign(1853,opt);
 const result=call(path,flags,'wait 10\nwait 3\nquit\n',1853);assert.equal(result.status,0,result.stderr);advanceWorld(direct,13);
 const s=load(path);assert.deepEqual(s,direct);assert.ok(s.ordinaryProprietorChoice&&s.monthlyProvisionPolicy&&s.appointmentExitAutonomy);assert.equal(s.week,14);assert.equal(census(s).money,6033006);
 assert.ok(s.people.some(p=>p.lastOrdinaryInvestmentDecision?.invest));assert.ok(s.people.some(p=>p.lastOrdinaryInvestmentDecision&&!p.lastOrdinaryInvestmentDecision.invest));assert.ok(s.people.some(p=>p.monthlyProvision?.status==='fulfilled'));assert.ok(s.people.some(p=>p.appointmentAssessments?.length>0));
 assert.equal(call(path,[],undefined,1853).status,0);assert.deepEqual(load(path),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
