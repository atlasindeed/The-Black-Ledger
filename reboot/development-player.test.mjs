import test from 'node:test';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';
import {act,census} from './game.mjs';import {developmentArtFrame} from './development-art-frame.mjs';import {createHash} from 'node:crypto';import {load,save} from './save.mjs';
test('actual fresh sixpence funded parcel construction, separate founding and terminal replay',{timeout:180000},()=>{
 const dir=mkdtempSync(join(tmpdir(),'blackwater-development-player-'));const absolute=name=>fileURLToPath(new URL('./'+name,import.meta.url));
 const run=(script,args=[],input)=>{const r=spawnSync(process.execPath,[absolute(script),...args],{cwd:dir,input,encoding:'utf8',timeout:90000,maxBuffer:10*1024*1024});assert.equal(r.status,0,r.stdout+'\n'+r.stderr+'\n'+r.error);return r.stdout;};
 try{
  const actual=run('actual-development.mjs');const founding=run('development-founding.mjs');
  const start=load(join(dir,'before-development.save')),inProgress=load(join(dir,'in-progress-development.save')),completed=load(join(dir,'complete-development.save')),founded=load(join(dir,'founded-development.save'));
  assert.equal(start.propertySites.sites.length,64);assert.equal(inProgress.propertySites.sites.length,64);assert.equal(completed.propertySites.sites.length,65);assert.equal(completed.propertySites.sites.at(-1).occupant,null);assert.notEqual(founded.propertySites.sites.at(-1).occupant,null);
  assert.equal(start.people[0].cash,231);assert.equal(census(founded).money,6033006);
  const catalog=JSON.parse(readFileSync(new URL('../presentation/development-art/visual-state-manifest.json',import.meta.url)));
  const parcel='development:4:01',raw=[start,inProgress,completed],stages=['approved-empty','funded-works-active','completed-commercial-row'];
  const frames=raw.map((s,i)=>{const before=JSON.stringify(s),f=developmentArtFrame(s,parcel,catalog);assert.equal(f.status,'bound');assert.equal(f.stage,stages[i]);assert.equal(JSON.stringify(s),before);const actual=readFileSync(new URL('../presentation/development-art/'+f.asset.asset,import.meta.url));assert.equal(createHash('sha256').update(actual).digest('hex'),f.asset.sha256);return f;});
  assert.deepEqual(frames[0].placement,frames[1].placement);assert.deepEqual(frames[1].placement,frames[2].placement);assert.equal(frames[1].contract.workerDaysPaid,10);assert.equal(frames[2].contract.workerDaysPaid,40);assert.equal(frames[2].registeredShell.occupiedFirmId,null);
  const corrupt=structuredClone(inProgress);corrupt.developmentParcels.parcels[0].grant.price++;const unchanged=JSON.stringify(corrupt),denial=developmentArtFrame(corrupt,parcel,catalog);assert.equal(denial.status,'unbound');assert.equal(Object.hasOwn(denial,'asset'),false);assert.equal(JSON.stringify(corrupt),unchanged);

  const mirror=structuredClone(start),id='development:4:01';act(mirror,'readdevelopment '+id);act(mirror,'builddevelopment '+id);
  save(start,join(dir,'terminal.save'));const output=run('play.mjs',[join(dir,'terminal.save')],'readdevelopment '+id+'\nbuilddevelopment '+id+'\nquit\n');
  assert.match(output,/40d · funded construction 160d · 8 timber/);assert.deepEqual(load(join(dir,'terminal.save')),mirror);
  console.log(actual.trim());console.log(founding.trim());
 }finally{rmSync(dir,{force:true,recursive:true});}
});
