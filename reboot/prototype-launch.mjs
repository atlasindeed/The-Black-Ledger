import {campaignSeed} from './campaign-arguments.mjs';
import {selectCampaignExperiments} from './campaign-experiments.mjs';
// Create only a new prototype save; use the ordinary terminal/client loader.
import {existsSync} from 'node:fs';
import {startPrototype,prototypeProfileName,startIntegratedExperimental,integratedExperimentalProfileName} from './prototype-profile.mjs';
import {save,load} from './save.mjs';
import {census} from './game.mjs';
import assert from 'node:assert/strict';
const args=process.argv.slice(2),positionals=[],experiments=[];
let selected=0;
for(let i=0;i<args.length;i++){
 if(args[i]==='--integrated-experimental')selected++;
 else if(args[i]==='--experiment')experiments.push(args[++i]);
 else positionals.push(args[i]);
}
const ids=selectCampaignExperiments(experiments);
const [path,seed='1851',...rest]=positionals;
if(selected>1||ids.length&&!selected||!path||rest.length||existsSync(path)||existsSync(path+'.tmp'))throw Error('Usage: node prototype-launch.mjs NEW_SAVE [SEED] [--integrated-experimental [--experiment NAME ...]]; existing saves are not overwritten');
const number=campaignSeed(seed);const s=selected?startIntegratedExperimental(number,ids):startPrototype(number);save(s,path);assert.deepEqual(load(path),s);console.log(JSON.stringify({profile:selected?integratedExperimentalProfileName:prototypeProfileName,seed:number,week:s.week,money:census(s).money,path,...(ids.length?{experiments:ids}:{})}));
