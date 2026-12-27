// Recreate the paid shell from a new sixpence campaign in an isolated folder.
// Neither the regular client nor the campaign defaults enable this test parcel.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {load} from '../../reboot/save.mjs';
import {census} from '../../reboot/game.mjs';
import {cityMapProjection} from './city-map.mjs';

const output=process.argv[2] && resolve(process.argv[2]);
assert(output,'Specify a new directory outside the source checkout for the five private saves.');
mkdirSync(output);
function proof(path,...args){
  const result=spawnSync(process.execPath,[fileURLToPath(new URL(path,import.meta.url)),...args],
    {encoding:'utf8',cwd:output,timeout:240000});
  assert.equal(result.status,0,result.stderr || String(result.error));
  return result.stdout;
}
const building=proof('../../reboot/actual-development.mjs','--unified').trim().split('\n').map(line=>JSON.parse(line));
const tenant=JSON.parse(proof('../../reboot/development-founding.mjs'));
const completed=building.at(-1);
assert.equal(completed.site.id,tenant.receipt.siteId);
const sequence=['before','in-progress','complete','pre-founding','founded'].map((phase,i)=>{
  const file=phase+'-development.save', path=join(output,file);
  const s=load(path), money=census(s).money;
  assert.equal(money,completed.money);
  const map=cityMapProjection(s);
  const row=map.plots.find(plot=>plot.siteId===completed.site.id);
  assert.equal(!!row,i>=2);
  const site=s.propertySites.sites.find(p=>p.id===completed.site.id);
  assert.equal(site?.occupant??null,i===4?tenant.receipt.firm:null);
  return {phase,file,unit:map.unit,week:s.week,plots:map.plots.length,money,
    sha256:createHash('sha256').update(readFileSync(path)).digest('hex')};
});
assert(sequence.every((s,i)=>!i || s.unit>sequence[i-1].unit));
assert.equal(sequence[2].plots,sequence[1].plots+1);
assert.equal(sequence[2].plots,sequence[4].plots);
const evidence={site:completed.site.id,days:completed.days,paid:completed.paid,
  workers:completed.uniqueWorkers,firm:tenant.firm,capital:tenant.firmCapital,sequence};
const checked=proof('./registered-city-proof.mjs',...sequence.map(s=>s.file));
writeFileSync(join(output,'sequence.json'),JSON.stringify(evidence,null,2)+'\n');
console.log(checked.trim());
console.log(JSON.stringify(evidence,null,2));
