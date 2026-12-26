// Launches the same installed Living client from a checkout or a portable kit.
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const cwd=fileURLToPath(new URL('.',import.meta.url));
function run(bin,args){
 const p=spawnSync(bin,args,{cwd,stdio:'inherit'});
 if(p.error)throw p.error;
 if(p.status!==0)process.exit(p.status??1);
}
const engine=process.env.GODOT||'godot';
let prepared=false;
if(!existsSync(cwd+'art/staged-town.glb')){run('python3',['prepare.py']);prepared=true;}
else if(!existsSync(cwd+'art/registered-city-commercial_corner_neutral.glb')){run('python3',['prepare-registered-city.py']);prepared=true;}
if(prepared||!existsSync(cwd+'.godot/imported')||process.argv.includes('--import'))run(engine,['--headless','--editor','--import','--quit']);
run(engine,['--resolution','1280x720','--','--ledger',...process.argv.slice(2)]);
