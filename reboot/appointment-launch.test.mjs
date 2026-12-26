import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {load} from './save.mjs';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const here=dirname(fileURLToPath(import.meta.url)),flag='--voluntary-work';
function call(path,options,input='quit\n'){return spawnSync(process.execPath,[join(here,'play.mjs'),path,'--seed','1853',...options],{input,encoding:'utf8',timeout:120000});}
test('voluntary work is a new full-world campaign choice and loads without enabling or altering other saves',()=>{
 const dir=mkdtempSync(join(tmpdir(),'voluntary-work-'));try{
 const old=join(dir,'old'),fresh=join(dir,'fresh'),bad=join(dir,'bad');
 const normal=startCampaign(1853);assert.equal(normal.appointmentExitAutonomy,undefined);assert.equal(startCampaign(1853,{fullWorld:false,appointmentExitAutonomy:true}).appointmentExitAutonomy,undefined);
 const direct=startCampaign(1853,{appointmentExitAutonomy:true});assert.equal(direct.appointmentExitAutonomy,true);
 assert.equal(call(old,['--full-world']).status,0);assert.deepEqual(load(old),normal);const original=readFileSync(old);
 assert.notEqual(call(old,['--full-world',flag]).status,0);assert.deepEqual(readFileSync(old),original);assert.notEqual(call(bad,[flag]).status,0);
 const actual=call(fresh,['--full-world',flag],'wait 10\nquit\n');assert.equal(actual.status,0,actual.stderr);advanceWorld(direct,10);const state=load(fresh);assert.deepEqual(state,direct);
 const p=state.people[104];assert.equal(p.lastAppointmentDecision.status,'accepted local funded appointment');assert.equal(p.wardJob.ward,4);assert.equal(census(state).money,6033006);
 assert.equal(call(fresh,[]).status,0);assert.deepEqual(load(fresh),state);assert.equal(call(fresh,[flag]).status,0);assert.deepEqual(load(fresh),state);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
