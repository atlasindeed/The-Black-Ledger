// Source Daybook proof with actual fixture packets and existing tiny test
// preload swatches. It does not claim a full renderer/art screenshot.
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
import {transitEmploymentScenario} from '../transit-employment-fixture.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'transit-employment-godot-proof-'));
try{
 cpSync(join(here,'verify.gd'),join(dir,'verify.gd'));
 for(const file of ['project.godot','plates'])cpSync(join(here,'../payroll-proof',file),join(dir,file),{recursive:true});
 cpSync(join(here,'../../../tools/layout_check.gd'),join(dir,'layout_check.gd'));
 mkdirSync(join(dir,'art'));cpSync(join(here,'../../player-slice/player.gd'),join(dir,'art/player.gd'));cpSync(join(here,'../daybook.gd'),join(dir,'daybook.gd'));
 assert.ok(process.env.TRANSIT_EMPLOYMENT_CHECKPOINT,'Set TRANSIT_EMPLOYMENT_CHECKPOINT to the actual pinned y60 checkpoint');
 const {packets,fixture}=transitEmploymentScenario(process.env.TRANSIT_EMPLOYMENT_CHECKPOINT,{cli:process.env.TRANSIT_EMPLOYMENT_VERIFY_CLI==="1"});console.log(JSON.stringify(fixture));
 for(const [tag,packet] of Object.entries(packets))writeFileSync(join(dir,tag+'.json'),JSON.stringify(packet));
 writeFileSync(join(dir,'fixture.json'),JSON.stringify(fixture));
 const home=join(dir,'home');for(const sub of ['.cache','.config','.local/share'])mkdirSync(join(home,sub),{recursive:true});const env={...process.env,HOME:home,XDG_CACHE_HOME:join(home,'.cache'),XDG_CONFIG_HOME:join(home,'.config'),XDG_DATA_HOME:join(home,'.local/share')};
 const exe=process.env.GODOT||'godot';
 for(const args of [['--headless','--editor','--import','--path',dir],['--headless','--path',dir,'--script','verify.gd']]){const p=spawnSync(exe,args,{env,encoding:'utf8',timeout:120000});if(p.error)throw p.error;assert.equal(p.status,0,p.stdout+p.stderr);assert.doesNotMatch(p.stdout+p.stderr,/SCRIPT ERROR|Parse Error/);console.log(p.stdout);if(p.stderr)console.error(p.stderr);}
}finally{rmSync(dir,{recursive:true,force:true});}
