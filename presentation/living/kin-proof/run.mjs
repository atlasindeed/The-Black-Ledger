import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
import {startCampaign} from '../../../reboot/campaign-start.mjs';import {act,census} from '../../../reboot/game.mjs';import {calendar,clockUnits} from '../../../reboot/clock.mjs';import {projectPlayer} from '../../player-slice/player_projection.mjs';import {dayOrder} from '../bridge.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'kin-godot-proof-'));
try{
 cpSync(join(here,'verify.gd'),join(dir,'verify.gd'));cpSync(join(here,'../payroll-proof/project.godot'),join(dir,'project.godot'));cpSync(join(here,'../payroll-proof/plates'),join(dir,'plates'),{recursive:true});
 mkdirSync(join(dir,'art'));cpSync(join(here,'../../player-slice/player.gd'),join(dir,'art/player.gd'));cpSync(join(here,'../daybook.gd'),join(dir,'daybook.gd'));
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[74],child=s.people[335],money=census(s).money;s.playerId=p.id;p.rep={};p.residence??={kind:'unrecorded'};
 while(p.locationWard!==3)act(s,'walk 3');act(s,'buybread');child.hungry=true;
 writeFileSync(join(dir,'remote.json'),JSON.stringify(projectPlayer(s,calendar)));
 while(p.locationWard!==child.homeWard)act(s,'walk '+child.homeWard);
 writeFileSync(join(dir,'present.json'),JSON.stringify(projectPlayer(s,calendar)));
 const now=clockUnits(s),cash=p.cash;
 assert.match(dayOrder(s,'shareprovision',String(child.id)),/Shared one held serving/);assert.equal(clockUnits(s),now+2);assert.equal(p.cash,cash);assert.equal(census(s).money,money);
 writeFileSync(join(dir,'completed.json'),JSON.stringify(projectPlayer(s,calendar)));
 const outside=structuredClone(s);outside.playerId=0;writeFileSync(join(dir,'outsider.json'),JSON.stringify(projectPlayer(outside,calendar)));
 writeFileSync(join(dir,'fixture.json'),JSON.stringify({id:child.id,name:child.name}));
 const home=join(dir,'home');for(const sub of ['.cache','.config','.local/share'])mkdirSync(join(home,sub),{recursive:true});const env={...process.env,HOME:home,XDG_CACHE_HOME:join(home,'.cache'),XDG_CONFIG_HOME:join(home,'.config'),XDG_DATA_HOME:join(home,'.local/share')};
 for(const args of [['--headless','--editor','--import','--path',dir],['--headless','--path',dir,'--script','verify.gd']]){const run=spawnSync(process.env.GODOT||'godot',args,{env,encoding:'utf8',timeout:120000});if(run.error)throw run.error;assert.equal(run.status,0,run.stdout+run.stderr);assert.doesNotMatch(run.stdout+run.stderr,/SCRIPT ERROR|Parse Error/);console.log(run.stdout);if(run.stderr)console.error(run.stderr);}
}finally{rmSync(dir,{recursive:true,force:true});}
