// Native stills of one immutable campaign moment. Different lighting plates
// are art comparisons. They never advance or rewrite the source campaign.
import {spawnSync} from 'node:child_process';
import {mkdirSync,copyFileSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {strict as assert} from 'node:assert';
import {load} from '../../reboot/save.mjs';

const here=fileURLToPath(new URL('.',import.meta.url));
const args=process.argv.slice(2);
if (args.length<2 || args.length>6) throw Error('Pass SAVE NEW_DIRECTORY [scene|waterfront|city|site:ID] [compare|motion|still|survey] [width] [survey camera JSON]');
const [input,directory,view='scene',run='compare',width='1280']=args;
assert(['scene','city','waterfront'].includes(view) || /^[a-z][a-z-]*:[a-zA-Z0-9_:-]+$/.test(view));
assert(['compare','motion','still','survey'].includes(run));
const survey=run==='survey'?JSON.parse(args[5]):null;
if(run==='survey'){
  assert.equal(view,'city');
  assert([survey.center.x,survey.center.y,survey.rotation].every(Number.isFinite));
} else assert.equal(args[5],undefined);
assert(Number.isInteger(+width) && +width>=480 && +width<=3840);
const original=resolve(input),dir=resolve(directory),copy=join(dir,'working-copy.json');
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
// Pin the exact rendering inputs, including local iterations between commits.
const sources=['scene_browser.gd','ledger.mjs','main.gd','ledger.gd','registered_city.gd','plate_study.gd','plate_light.gd',
  'plate_dressing.gd','plate_materials.json','burin.gdshader','plate_edge.gdshader','plate_sky.gdshader'];
const fingerprint=()=>Object.fromEntries(sources.map(file=>[file,hash(join(here,file))]));
const inputs=fingerprint();
const expected=load(original), before=hash(original);
mkdirSync(dir);
copyFileSync(original,copy);
const cmd=process.env.GODOT||'godot';
const argv=['--path',here,'--audio-driver','Dummy','--resolution',width+'x'+Math.round(+width*9/16),
  '--','--ledger','--life-save',copy,'--plate-study',dir,view,run];
if(survey) argv.push(JSON.stringify(survey));
const started=performance.now();
const result=spawnSync(cmd,argv,{encoding:'utf8',timeout:300000,maxBuffer:8e6});
process.stdout.write(result.stdout||'');
process.stderr.write(result.stderr||'');
assert.equal(hash(original),before);
assert.deepEqual(fingerprint(),inputs,'Rendering sources changed during capture');
assert.equal(result.status,0,String(result.error||'Native renderer failed'));
assert.doesNotMatch(result.stderr,/SCRIPT ERROR|SHADER ERROR|^ERROR:/m);
assert.deepEqual(load(copy),expected,'Inspecting the scene altered the campaign');
const summary=JSON.parse(readFileSync(join(dir,'shots.json')));
assert.equal(summary.unit,expected.clock.units);
assert.equal(summary.shots.length,({compare:6,motion:9,still:1,survey:1})[run]);
for (const shot of summary.shots) {
  assert(/^[a-z0-9-]+[.]png$/.test(shot.image));
  shot.sha256=hash(join(dir,shot.image));
}
const fixed=summary.shots.at(0);
if (run==='motion'){
  assert.equal(new Set(summary.shots.map(row=>row.eye)).size,9);
  assert(new Set(summary.shots.map(row=>row.sha256)).size>1);
}
if (!['scene','city','waterfront'].includes(view)) assert(fixed.sites.includes(view));
for(const row of summary.shots){
  const constant=run==='motion'?'lighting':'eye';
  for (const field of [constant,'forward','fov','unit','cast','sites'])
    assert.deepEqual(row[field],fixed[field],field);
}
const version=spawnSync(cmd,['--version'],{encoding:'utf8'}).stdout.trim();
const revision=spawnSync('git',['rev-parse','HEAD'],{cwd:here,encoding:'utf8'}).stdout?.trim()||'source archive';
const elapsedMs=Math.round(performance.now()-started);
writeFileSync(join(dir,'evidence.json'),JSON.stringify({
  ...summary,sourceSha256:before,inputs,version,revision,elapsedMs,
  view,run,survey,private:true,unchanged:true
},null,2)+'\n');
unlinkSync(copy);
console.log('PASS',view,run,summary.shots.length,'native images · immutable source ·',elapsedMs,'ms incl. startup');
