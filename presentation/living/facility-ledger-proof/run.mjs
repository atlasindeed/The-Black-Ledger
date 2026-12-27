import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
import {load} from '../../../reboot/save.mjs';import {calendar} from '../../../reboot/clock.mjs';import {projectPlayer} from '../../player-slice/player_projection.mjs';
const [path,output]=process.argv.slice(2);assert(path,'Supply a mature saved campaign with an ordinary player-owned facility');const source=resolve(path),out=output&&resolve(output),original=readFileSync(source);
const here=fileURLToPath(new URL('.',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'facility-ledger-proof-'));
try{
 cpSync(join(here,'verify.gd'),join(dir,'verify.gd'));cpSync(join(here,'../payroll-proof/project.godot'),join(dir,'project.godot'));mkdirSync(join(dir,'art'));
 for(const name of ['player.gd','street_corner.jpg','water_street.jpg','overview.jpg','room.svg'])cpSync(join(here,'../art',name),join(dir,'art',name));
 for(const name of ['daybook.gd','development_context.gd'])cpSync(join(here,'..',name),join(dir,name));
 const s=load(source),before=structuredClone(s),view=projectPlayer(s,calendar);
 const f=view.facility_ledgers?.find(x=>x.statement?.balanced&&x.statement.income>0)??view.facility_ledgers?.find(x=>x.statement?.balanced);assert(f,'No recorded ordinary titleholder statement');
 const unrelated=s.people.find(p=>p.id!==s.playerId&&!p.dead&&!p.departed&&!(s.industry.facilities[f.facility].shares[p.id]>0));assert(unrelated);
 const spectator=structuredClone(s);spectator.playerId=unrelated.id;const other=projectPlayer(spectator,calendar);assert(!(other.facility_ledgers||[]).some(x=>x.facility===f.facility));assert.deepEqual(s,before);assert.deepEqual(readFileSync(source),original);
 const packet=(name,obj)=>writeFileSync(join(dir,name+'.json'),JSON.stringify(obj));
 packet('owner',view);packet('outsider',other);packet('fixture',f);
 const home=join(dir,'home');for(const sub of ['.cache','.config','.local/share'])mkdirSync(join(home,sub),{recursive:true});
 const env={...process.env,HOME:home,XDG_CACHE_HOME:join(home,'.cache'),XDG_CONFIG_HOME:join(home,'.config'),XDG_DATA_HOME:join(home,'.local/share')};
 for(const args of [['--headless','--editor','--import','--quit','--path',dir],['--headless','--path',dir,'--script','verify.gd']]){const run=spawnSync(process.env.GODOT||'godot',args,{env,encoding:'utf8',timeout:120000});if(run.error)throw run.error;console.log(run.stdout);if(run.stderr)console.error(run.stderr);assert.equal(run.status,0,run.stdout+run.stderr);assert.doesNotMatch(run.stdout+run.stderr,/SCRIPT ERROR|Parse Error/);}
 if(out){mkdirSync(out,{recursive:true});for(const n of ['owner','outsider','fixture'])cpSync(join(dir,n+'.json'),join(out,n+'.json'))}
 console.log('Verified actual saved titleholder account',f.facility,f.name,'week',f.statement.week,'opening',f.statement.opening,'receipts',f.statement.income,'expenses',f.statement.expense,'closing',f.statement.closing);
 assert.deepEqual(readFileSync(source),original);
}finally{rmSync(dir,{recursive:true,force:true});}
