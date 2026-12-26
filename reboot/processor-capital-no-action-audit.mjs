import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';
if(!process.argv[2])throw Error('Usage: node reboot/processor-capital-no-action-audit.mjs /path/to/pinned-prior-VCS');
const prior=resolve(process.argv[2]);const {startCampaign:baseline}=await import(pathToFileURL(resolve(prior,'reboot/campaign-start.mjs'))),{advanceWorld:baselineAdvance}=await import(pathToFileURL(resolve(prior,'reboot/game.mjs')));
for(const seed of [1851,1853]){let a=baseline(seed),b=startCampaign(seed);assert.deepEqual(a,b);for(let week=0;week<13;week++){baselineAdvance(a,1);advanceWorld(b,1);assert.deepEqual(a,b);assert.equal(census(b).money,6033006);}console.log('PASS',seed,'13 weekly exact independent untouched campaign states');}
