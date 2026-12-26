// Genuine original Daybook plate assets, native headless layout and controls;
// no synthetic world assets, no permission or live market invention.
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'local-employment-godot-'));
try{
 assert.ok(process.env.PLATE_ASSET_KIT,'Set PLATE_ASSET_KIT to original Engine215 playable kit zip');
 for(const d of ['art','plates','home/.cache','home/.config','home/.local/share'])mkdirSync(join(dir,d),{recursive:true});
 for(const file of ['overview.jpg','room.svg','street_corner.jpg','water_street.jpg']){
  const p=spawnSync('unzip',['-p',process.env.PLATE_ASSET_KIT,'Blackwater-Player/plates/'+file],{maxBuffer:20_000_000});assert.equal(p.status,0);writeFileSync(join(dir,'plates',file),p.stdout);
 }
 cpSync(join(here,'verify.gd'),join(dir,'verify.gd'));cpSync(join(here,'../project.godot'),join(dir,'project.godot'));cpSync(join(here,'../daybook.gd'),join(dir,'daybook.gd'));cpSync(join(here,'../../player-slice/player.gd'),join(dir,'art/player.gd'));cpSync(join(here,'../../../tools/layout_check.gd'),join(dir,'layout_check.gd'));
 const {packets,summary}=fixture({cli:process.env.LOCAL_EMPLOYMENT_CLI==="1"});for(const [tag,packet] of Object.entries(packets))writeFileSync(join(dir,tag+'.json'),JSON.stringify(packet));writeFileSync(join(dir,'summary.json'),JSON.stringify(summary));console.log(JSON.stringify(summary));
 const env={...process.env,HOME:join(dir,'home'),XDG_CACHE_HOME:join(dir,'home/.cache'),XDG_CONFIG_HOME:join(dir,'home/.config'),XDG_DATA_HOME:join(dir,'home/.local/share')},godot=process.env.GODOT||'godot';
 const imp=spawnSync(godot,['--headless','--editor','--import','--quit','--path',dir],{env,encoding:'utf8',timeout:120000});if(imp.error)throw imp.error;assert.equal(imp.status,0,imp.stdout+imp.stderr);assert.doesNotMatch(imp.stdout+imp.stderr,/SCRIPT ERROR|Parse Error/);
 const p=spawnSync(godot,['--headless','--path',dir,'--script','verify.gd'],{env,encoding:'utf8',timeout:60000});if(p.error)throw p.error;assert.equal(p.status,0,p.stdout+p.stderr);assert.doesNotMatch(p.stdout+p.stderr,/SCRIPT ERROR|Parse Error/);console.log(p.stdout);
}finally{rmSync(dir,{recursive:true,force:true});}
