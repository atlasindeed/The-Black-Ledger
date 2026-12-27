import {campaignSeed} from './campaign-arguments.mjs';
// Create only a new prototype save; use the ordinary terminal/client loader.
import {existsSync} from 'node:fs';
import {startPrototype,prototypeProfileName,startIntegratedExperimental,integratedExperimentalProfileName} from './prototype-profile.mjs';
import {save,load} from './save.mjs';
import {census} from './game.mjs';
import assert from 'node:assert/strict';
const args=process.argv.slice(2);
const selected=args.filter(x=>x==='--integrated-experimental').length;
const [path,seed='1851',...rest]=args.filter(x=>x!=='--integrated-experimental');
if(selected>1||!path||rest.length||existsSync(path)||existsSync(path+'.tmp'))throw Error('Usage: node prototype-launch.mjs NEW_SAVE [SEED] [--integrated-experimental]; existing saves are not overwritten');
const number=campaignSeed(seed);const s=(selected?startIntegratedExperimental:startPrototype)(number);save(s,path);assert.deepEqual(load(path),s);console.log(JSON.stringify({profile:selected?integratedExperimentalProfileName:prototypeProfileName,seed:number,week:s.week,money:census(s).money,path}));
