// Reproduce a Godot UI-only test using actual source components and model
// projections. The tiny preload swatches are test-only, not art or scenes.
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
import {startCampaign} from '../../../reboot/campaign-start.mjs';import {advanceWorld} from '../../../reboot/game.mjs';import {calendar} from '../../../reboot/clock.mjs';import {projectPlayer} from '../../player-slice/player_projection.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'payroll-godot-proof-'));
try{
 for(const part of ['verify.gd','project.godot','plates'])cpSync(join(here,part),join(dir,part),{recursive:true});
 mkdirSync(join(dir,'art'));cpSync(join(here,'../../player-slice/player.gd'),join(dir,'art/player.gd'));cpSync(join(here,'../daybook.gd'),join(dir,'daybook.gd'));
 const s=startCampaign(1851,{fullWorld:true});let b;
 for(let i=0;i<5;i++){advanceWorld(s,1);b=s.firms.find(b=>!b.illicit&&b.payrollReceipt?.employees.some(x=>x.paid>0)&&b.owner!==s.playerId&&b.payrollReceipt.employees.every(x=>x.person!==s.playerId));if(b)break;}assert.ok(b);
 const paidWorker=b.payrollReceipt.employees.find(x=>x.paid>0).person;
 for(const [tag,id] of [['outsider',s.playerId],['owner',b.owner],['worker',paidWorker]]){const q=structuredClone(s);q.playerId=id;writeFileSync(join(dir,tag+'.json'),JSON.stringify(projectPlayer(q,calendar)));}
 writeFileSync(join(dir,'fixture.json'),JSON.stringify({firm:b.id,name:b.name,worker:s.people[paidWorker].name,paid:b.payrollReceipt.paid,own:s.people[paidWorker].namedWageEvidence.find(w=>w.week===s.week).paid,week:s.week}));
 const home=join(dir,'home');for(const sub of ['.cache','.config','.local/share'])mkdirSync(join(home,sub),{recursive:true});const env={...process.env,HOME:home,XDG_CACHE_HOME:join(home,'.cache'),XDG_CONFIG_HOME:join(home,'.config'),XDG_DATA_HOME:join(home,'.local/share')};
 const exe=process.env.GODOT||'godot';
 for(const args of [['--headless','--editor','--import','--path',dir],['--headless','--path',dir,'--script','verify.gd']]){const p=spawnSync(exe,args,{env,encoding:'utf8',timeout:120000});if(p.error)throw p.error;assert.equal(p.status,0,p.stdout+p.stderr);assert.doesNotMatch(p.stdout+p.stderr,/SCRIPT ERROR|Parse Error/);console.log(p.stdout);if(p.stderr)console.error(p.stderr);}
}finally{rmSync(dir,{recursive:true,force:true});}
