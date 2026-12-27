// Drive existing native controls from an independent ordinary command trace.
// Only test code reads these files. The live client never replays a command list.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {load} from '../../reboot/save.mjs';
import {census} from '../../reboot/game.mjs';

const cwd=fileURLToPath(new URL('.',import.meta.url));
export const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export const checksum=path=>digest(readFileSync(path));
export function controls(order) {
 const [verb,arg]=order.split(' ');
 if(verb==='inspectcounter')return ['Counters','counter-'+arg,'inspect'];
 if(verb==='meet'||verb==='askduty')return ['People','person-'+arg,order];
 if(['walk','go'].includes(verb))return ['Travel',order];
 if(['rentroom','sleep','buybread','eat'].includes(verb))return ['Rest',order];
 if(['idle','step'].includes(verb))return ['Time',order];
 return [order];
}

export function nativeSegment({directory,source,trace,frames=[],graphic=false}) {
 mkdirSync(directory);
 const path=join(directory,'life.json');
 const original=checksum(source), money=census(load(source)).money;
 copyFileSync(source,path);
 const rows=trace.map((row,i)=>({
  clicks:row.clicks??controls(row.order),receipt:row.receipt??'',before:row.preview??'',hash:row.sha256,unit:row.unit,cash:row.cash,
  // Optional captures are still the actual viewport on the corresponding save.
  capture:frames.includes(i)?'frame-'+i+'-'+row.unit:'',
 }));
 writeFileSync(join(directory,'route.json'),JSON.stringify({original,rows},null,2));
 const argv=[...(graphic?[]:['--headless']),'--audio-driver','Dummy','--resolution','1280x720',
  '--script','verify-browser.gd','--','--ledger','--relief','--reduced-motion','--life-save',path,'--check-route'];
 const result=spawnSync(process.env.GODOT||'godot',argv,{cwd,encoding:'utf8',timeout:900000,
  env:{...process.env,LEDGER_TEST_DIR:directory},maxBuffer:16e6});
 const log=result.stdout+'\n'+result.stderr;
 writeFileSync(join(directory,'input.log'),log);
 assert.equal(result.status,0,String(result.error||'')+log.slice(-1350));
 assert.doesNotMatch(result.stderr,/SCRIPT ERROR|SHADER ERROR|^ERROR:/m);
 assert(log.includes('ROUTE PASS '+rows.length+' states'),log.slice(-760));
 assert.equal(checksum(source),original);
 assert.equal(checksum(path),rows.at(-1).hash);
 assert.equal(census(load(path)).money,money);
 console.log('MATCH',trace.length,'native states and exact reopened source at',source);
 return path;
}
