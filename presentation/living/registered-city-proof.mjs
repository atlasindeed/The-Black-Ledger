// Actual public map projections only. Use authorized original saves as inputs;
// generate outputs without changing any input save or simulation decision.
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {load} from '../../reboot/save.mjs';
import {startPrototype} from '../../reboot/prototype-profile.mjs';
import {cityMapProjection} from './city-map.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'registered-city-proof-'));
const paths=process.argv.slice(2).map(p=>resolve(p));
try{
 const states=[startPrototype(1851),...paths.map(path=>load(path))];
 const originalBytes=paths.map(p=>readFileSync(p));
 const files=[];
 for(const [i,s]of states.entries()){
  const before=structuredClone(s),packet=cityMapProjection(s);
  assert.deepEqual(before,s);
  assert.ok(packet.plots.every(x=>x.rotation===0||x.rotation===180));
  const file=join(dir,i+'.json');writeFileSync(file,JSON.stringify(packet));files.push(file);
 }
 const child=spawnSync(process.env.GODOT||'godot',['--headless','--path',here,'--script','verify-registered-city.gd','--',...files],{encoding:'utf8',timeout:120000});
 process.stdout.write(child.stdout??'');process.stderr.write(child.stderr??'');
 assert.equal(child.status,0,child.error?.message??child.stderr);
 for(const [i,path] of paths.entries())assert.ok(readFileSync(path).equals(originalBytes[i]));
}finally{rmSync(dir,{recursive:true,force:true})}
