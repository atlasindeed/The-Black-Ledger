import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
import {startCampaign} from '../../../reboot/campaign-start.mjs';import {act,census} from '../../../reboot/game.mjs';import {save} from '../../../reboot/save.mjs';import {calendar} from '../../../reboot/clock.mjs';
import {projectPlayer} from '../../player-slice/player_projection.mjs';import {dayOrder} from '../bridge.mjs';import {fundedToolOpening} from '../tool-opening-proof.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'tool-godot-proof-')),out=process.argv[2]&&resolve(process.argv[2]);
try{
 cpSync(join(here,'verify.gd'),join(dir,'verify.gd'));cpSync(join(here,'../payroll-proof/project.godot'),join(dir,'project.godot'));mkdirSync(join(dir,'art'));for(const name of ['player.gd','street_corner.jpg','water_street.jpg','overview.jpg','room.svg'])cpSync(join(here,'../art',name),join(dir,'art',name));cpSync(join(here,'../daybook.gd'),join(dir,'daybook.gd'));cpSync(join(here,'../development_context.gd'),join(dir,'development_context.gd'));
 const s=fundedToolOpening(),money=census(s).money,view=()=>projectPlayer(s,calendar),packet=(name,value=view())=>writeFileSync(join(dir,name+'.json'),JSON.stringify(value));
 const before=view(),q=before.tools.offers.find(x=>x.available),offer=q.facility+' '+q.product,ref=structuredClone(s);
 packet('available',before);if(out){mkdirSync(out,{recursive:true});save(s,join(out,'before.save'))}
 assert.match(dayOrder(s,'buytool',offer),/Tool purchased/);const r=act(ref,'buytool '+offer);assert.deepEqual(s,ref);packet('owned');
 assert.match(dayOrder(s,'selecttool',r.item),/Selected/);act(ref,'selecttool '+r.item);assert.deepEqual(s,ref);packet('selected');if(out)save(s,join(out,'selected.save'));
 assert.match(dayOrder(s,'cleartool',''),/Cleared/);act(ref,'cleartool');assert.deepEqual(s,ref);packet('cleared');packet('no-tools',projectPlayer(startCampaign(1851),calendar));packet('fixture',{offer,item:r.item});assert.equal(census(s).money,money);
 const home=join(dir,'home');for(const sub of ['.cache','.config','.local/share'])mkdirSync(join(home,sub),{recursive:true});
 const env={...process.env,HOME:home,XDG_CACHE_HOME:join(home,'.cache'),XDG_CONFIG_HOME:join(home,'.config'),XDG_DATA_HOME:join(home,'.local/share')};
 for(const args of [['--headless','--editor','--import','--quit','--path',dir],['--headless','--path',dir,'--script','verify.gd']]){const run=spawnSync(process.env.GODOT||'godot',args,{env,encoding:'utf8',timeout:120000});if(run.error)throw run.error;console.log(run.stdout);if(run.stderr)console.error(run.stderr);assert.equal(run.status,0,run.stdout+run.stderr);assert.doesNotMatch(run.stdout+run.stderr,/SCRIPT ERROR|Parse Error/);}
 if(out){for(const f of ['available','owned','selected','cleared','no-tools','fixture'])cpSync(join(dir,f+'.json'),join(out,f+'.json'));save(s,join(out,'after.save'))}
 console.log('Exact shared engine and Daybook state; all money retained',money);
}finally{rmSync(dir,{recursive:true,force:true});}
