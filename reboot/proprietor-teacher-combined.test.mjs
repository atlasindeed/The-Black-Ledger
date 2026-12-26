import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {load} from './save.mjs';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const here=dirname(fileURLToPath(import.meta.url));
function call(path,opts,input='quit\n'){return spawnSync(process.execPath,[join(here,'play.mjs'),path,'--seed','1851',...opts],{input,encoding:'utf8',timeout:120000});}
test('teacher and proprietor new save can both run actual funded decisions, with prior profiles preserved',()=>{
 const dir=mkdtempSync(join(tmpdir(),'teacher-proprietor-'));try{
 const old=join(dir,'teacher-only'),fresh=join(dir,'combined'),both=['--full-world','--teacher-development','--proprietor-choice'];
 assert.equal(call(old,['--full-world','--teacher-development']).status,0);const before=readFileSync(old);
 assert.notEqual(call(old,both).status,0);assert.deepEqual(readFileSync(old),before);
 const direct=startCampaign(1851,{teacherDevelopment:true,ordinaryProprietorChoice:true});let r=call(fresh,both,'wait 10\nwait 3\nquit\n');assert.equal(r.status,0,r.stderr);advanceWorld(direct,13);
 const s=load(fresh);assert.deepEqual(s,direct);assert.ok(s.teacherTrainingPolicy&&s.teacherJobApplicationPolicy&&s.ordinaryProprietorChoice);assert.equal(s.appointmentExitAutonomy,undefined);assert.equal(s.monthlyProvisionPolicy,undefined);assert.equal(census(s).money,6033006);
 assert.ok(s.government.trainingSupport?.teaching?.paid>0);assert.ok(s.people.some(p=>p.lastOrdinaryInvestmentDecision?.invest));assert.ok(s.people.some(p=>p.lastOrdinaryInvestmentDecision&&!p.lastOrdinaryInvestmentDecision.invest));
 assert.equal(call(fresh,[]).status,0);assert.deepEqual(load(fresh),s);assert.equal(call(fresh,both).status,0);assert.deepEqual(load(fresh),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
