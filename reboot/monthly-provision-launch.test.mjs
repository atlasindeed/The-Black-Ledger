import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const here=dirname(fileURLToPath(import.meta.url));
const policy='--physical-provisions';
function call(path,options,input='quit\n'){return spawnSync(process.execPath,[join(here,'play.mjs'),path,'--seed','1851',...options],{input,encoding:'utf8',timeout:90000});}
test('explicit new full-world terminal profile uses ordinary campaign startup and leaves existing saves unchanged',()=>{
 const dir=mkdtempSync(join(tmpdir(),'physical-start-'));try{
 const old=join(dir,'old'),newPath=join(dir,'new'),bad=join(dir,'bad');
 const defaultCampaign=startCampaign(1851);assert.equal(defaultCampaign.monthlyProvisionPolicy,undefined);
 assert.equal(startCampaign(1851,{fullWorld:false,monthlyProvisionPolicy:true}).monthlyProvisionPolicy,undefined);
 const direct=startCampaign(1851,{monthlyProvisionPolicy:true});assert.equal(direct.monthlyProvisionPolicy,true);
 assert.equal(call(old,['--full-world']).status,0);const savedOld=readFileSync(old);assert.deepEqual(load(old),defaultCampaign);
 const wrong=call(old,['--full-world',policy]);assert.notEqual(wrong.status,0);assert.deepEqual(readFileSync(old),savedOld);
 assert.notEqual(call(bad,[policy]).status,0);
 const actual=call(newPath,['--full-world',policy],'wait 3\nquit\n');assert.equal(actual.status,0,actual.stderr);advanceWorld(direct,3);
 const state=load(newPath);assert.deepEqual(state,direct);assert.equal(state.people[state.playerId].monthlyProvision.status,'pending');assert.equal(state.people[state.playerId].cash,6);assert.equal(census(state).money,6033006);
 assert.equal(call(newPath,[policy]).status,0);assert.deepEqual(load(newPath),state);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
