import {campaignSeed} from './campaign-arguments.mjs';
// Create only a new prototype save; use the ordinary terminal/client loader.
import {existsSync} from 'node:fs';
import {startPrototype,prototypeProfileName} from './prototype-profile.mjs';
import {save,load} from './save.mjs';
import {census} from './game.mjs';
import assert from 'node:assert/strict';
const [path,seed='1851',...rest]=process.argv.slice(2);
if(!path||rest.length||existsSync(path)||existsSync(path+'.tmp'))throw Error('Usage: node prototype-launch.mjs NEW_SAVE [SEED]; existing saves are not overwritten');
const number=campaignSeed(seed);const s=startPrototype(number);save(s,path);assert.deepEqual(load(path),s);console.log(JSON.stringify({profile:prototypeProfileName,seed:number,week:s.week,money:census(s).money,path}));
