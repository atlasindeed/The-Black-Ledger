import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
import {startCampaign} from '../../../reboot/campaign-start.mjs';import {act,advanceWorld,census} from '../../../reboot/game.mjs';import {calendar,clockUnits} from '../../../reboot/clock.mjs';import {projectPlayer} from '../../player-slice/player_projection.mjs';import {dayOrder} from '../bridge.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'search-godot-proof-'));
try{
 cpSync(join(here,'verify.gd'),join(dir,'verify.gd'));cpSync(join(here,'../payroll-proof/project.godot'),join(dir,'project.godot'));cpSync(join(here,'../payroll-proof/plates'),join(dir,'plates'),{recursive:true});mkdirSync(join(dir,'art'));cpSync(join(here,'../../player-slice/player.gd'),join(dir,'art/player.gd'));cpSync(join(here,'../daybook.gd'),join(dir,'daybook.gd'));
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[0],money=census(s).money,ward=p.locationWard,cash=p.cash,now=clockUnits(s);p.hungry=true;
 const before=projectPlayer(s,calendar);assert.ok(before.provision_search.available);writeFileSync(join(dir,'available.json'),JSON.stringify(before));
 assert.match(dayOrder(s,'searchprovision',''),/no money spent/);assert.equal(clockUnits(s),now+2);assert.equal(p.cash,cash);assert.equal(census(s).money,money);
 writeFileSync(join(dir,'recorded.json'),JSON.stringify(projectPlayer(s,calendar)));
 advanceWorld(s,1);let count=0;while(p.locationWard!==ward&&count++<10)act(s,'walk '+ward);assert.equal(p.locationWard,ward);
 const bulletin=projectPlayer(s,calendar);assert.ok(bulletin.provision_search.local_bulletin);assert.equal(bulletin.provision_search.local_bulletin.ward,ward);assert.equal(bulletin.provision_search.local_bulletin.week,s.week-1);
 writeFileSync(join(dir,'bulletin.json'),JSON.stringify(bulletin));
 const other=s.people.find(q=>q.id!==p.id&&!q.dead&&!q.departed&&q.locationWard!==ward&&q.rep);assert.ok(other);const copy=structuredClone(s);copy.playerId=other.id;
 writeFileSync(join(dir,'elsewhere.json'),JSON.stringify(projectPlayer(copy,calendar)));
 writeFileSync(join(dir,'fixture.json'),JSON.stringify({count:bulletin.provision_search.local_bulletin.count,week:bulletin.provision_search.local_bulletin.week}));
 const home=join(dir,'home');for(const sub of ['.cache','.config','.local/share'])mkdirSync(join(home,sub),{recursive:true});const env={...process.env,HOME:home,XDG_CACHE_HOME:join(home,'.cache'),XDG_CONFIG_HOME:join(home,'.config'),XDG_DATA_HOME:join(home,'.local/share')};
 for(const args of [['--headless','--editor','--import','--path',dir],['--headless','--path',dir,'--script','verify.gd']]){const run=spawnSync(process.env.GODOT||'godot',args,{env,encoding:'utf8',timeout:120000});if(run.error)throw run.error;assert.equal(run.status,0,run.stdout+run.stderr);assert.doesNotMatch(run.stdout+run.stderr,/SCRIPT ERROR|Parse Error/);console.log(run.stdout);if(run.stderr)console.error(run.stderr);}
}finally{rmSync(dir,{recursive:true,force:true});}
