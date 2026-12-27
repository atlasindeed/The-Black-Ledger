// Fixed-view proof of one real completion. Framing is the only information
// taken from the later date. Never forwards the later map to an earlier save.
import {strict as assert} from 'node:assert';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {load} from '../../reboot/save.mjs';
import {cityMapProjection} from './city-map.mjs';

const source=resolve(process.argv[2]),dir=resolve(process.argv[3]);
const {site,sequence}=JSON.parse(readFileSync(join(source,'sequence.json')));
assert.deepEqual(sequence.map(s=>s.phase),['before','in-progress','complete','pre-founding','founded']);
const inputs=sequence.map((s,i)=>{
  const path=join(source,s.phase+'-development.save');
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),s.sha256);
  const map=cityMapProjection(load(path)),plot=map.plots.find(row=>row.siteId===site);
  assert.equal(map.unit,s.unit);
  assert.equal(!!plot,i>=2);
  return {path,plot};
});
const {center,rotation}=inputs[2].plot;
mkdirSync(dir);
const shots=[];
for(const [i,s] of sequence.entries()){
  const path=join(dir,s.phase);
  const proc=spawnSync(process.execPath,[fileURLToPath(new URL('plate-proof.mjs',import.meta.url)),
    inputs[i].path,path,'city','survey','1024',JSON.stringify({center,rotation})],
    {encoding:'utf8',timeout:320000});
  assert.equal(proc.status,0,proc.stderr);
  const {shots:[shot]}=JSON.parse(readFileSync(join(path,'evidence.json')));
  assert.equal(shot.sites.includes(site),i>=2);
  assert.equal(shot.lighting.hour,13);
  if(i)for(const key of ['eye','forward','fov'])assert.equal(shot[key],shots[0][key]);
  shots.push(shot);
  console.log(s.phase,shot.unit,shot.sites.length,shot.sha256);
}
assert.notEqual(shots[1].sha256,shots[2].sha256);
writeFileSync(join(dir,'survey.json'),JSON.stringify({site,center,rotation,shots},null,2));
