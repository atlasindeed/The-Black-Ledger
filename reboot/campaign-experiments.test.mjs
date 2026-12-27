import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {campaignExperiments,selectCampaignExperiments} from './campaign-experiments.mjs';
import {parseCampaignArguments} from './campaign-arguments.mjs';
import {startIntegratedExperimental,startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {load,save} from './save.mjs';
import {verifyMakerProvenance} from './maker-provenance.mjs';
import {verifyCorporateCustody} from './corporate-custody.mjs';
import {employmentConflicts} from './employment.mjs';
const cli=fileURLToPath(new URL('./play.mjs',import.meta.url)),launch=fileURLToPath(new URL('./prototype-launch.mjs',import.meta.url)),observer=fileURLToPath(new URL('./resumable-century-observer.mjs',import.meta.url));
const run=(script,args,input='quit\n')=>spawnSync(process.execPath,[script,...args],{input,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024});
test('named experiment selection validates distinct selections, dependencies and fresh profile',()=>{
 assert.deepEqual(selectCampaignExperiments(['inventory-reserve','stock-aware-procurement']),['stock-aware-procurement','inventory-reserve']);
 assert.throws(()=>selectCampaignExperiments(['inventory-reserve']),/requires/);
 assert.throws(()=>selectCampaignExperiments(['industrial-input-wage-offers']),/requires/);
 assert.throws(()=>selectCampaignExperiments(['unknown']),/Unknown/);
 assert.throws(()=>selectCampaignExperiments(['corporate-custody','corporate-custody']),/Duplicate/);
 assert.throws(()=>parseCampaignArguments(['--experiment','corporate-custody']),/requires/);
 assert.throws(()=>parseCampaignArguments(['--integrated-experimental','--experiment']),/Unknown/);
 assert.equal(parseCampaignArguments([]).experiments,undefined);
});
test('actual terminal and fresh prototype launcher select same persistent add-ons, resume retains actual state',()=>{
 const d=mkdtempSync(join(tmpdir(),'ledger-experiments-'));try{
  const add=['standing-firm-wages','corporate-custody','venture-expansion','daytime-provision','posted-work-offers','central-approach-works','coproduct-allocation','exterior-bid-review','municipal-tenure','route-restart','ward-household-wallets','reopening-evidence','municipal-budget-review','outlet-portfolio-review','industrial-applications','industrial-wage-offers','industrial-input-wage-offers','recorded-enterprise-obligations'];
  const switches=add.flatMap(id=>['--experiment',id]);
  const p=join(d,'a.save'),q=join(d,'b.save');
  const a=run(cli,['--integrated-experimental','--seed','1853',p,...switches]);assert.equal(a.status,0,a.stderr);
  const b=run(launch,[q,'1853','--integrated-experimental',...switches]);assert.equal(b.status,0,b.stderr);assert.deepEqual(JSON.parse(b.stdout).experiments,add);
  const created=load(p),manual=startIntegratedExperimental(1853,add);assert.deepEqual(created,manual);assert.deepEqual(load(q),manual);
  for(const id of add)if(id==='municipal-tenure')assert.equal(created.municipalTenure.units.length,2);else if(id==='ward-household-wallets')assert.equal(created.wardHouseholds.length,8);else assert.equal(created[campaignExperiments[id].flag],true);
  const initial=startIntegratedExperimental(1853);for(const id of add)assert.equal(initial[campaignExperiments[id].flag],campaignExperiments[id].included?true:undefined);assert.equal(initial.experimentalAddons,undefined);
  assert.equal(startPrototype(1853).experimentalAddons,undefined);
  const saved=readFileSync(p);for(const args of [[p,...switches],[p,'--integrated-experimental',...switches],['--experiment','inventory-reserve','--integrated-experimental',join(d,'new.save')]]){
   assert.notEqual(run(cli,args).status,0);assert.deepEqual(readFileSync(p),saved);
  }
  const resumed=run(cli,[p]);assert.equal(resumed.status,0,resumed.stderr);assert.deepEqual(load(p),created);
  const badEvents=join(d,'bad.events');assert.notEqual(run(observer,['ordinary','1','1853',badEvents,'--experiment','corporate-custody']).status,0);assert.equal(existsSync(badEvents),false);
  for(let i=0;i<4;i++){advanceWorld(created,1);advanceWorld(manual,1);assert.deepEqual(created,manual);assert.equal(census(created).money,6033006);assert.deepEqual(employmentConflicts(created),[]);assert.ok(verifyMakerProvenance(created)&&verifyCorporateCustody(created));}
  save(created,p);assert.deepEqual(load(p),created);
 }finally{rmSync(d,{recursive:true,force:true});}
});

test('native ledger bridge resumes an actual integrated v3 save and matches terminal walking without resetting policies',()=>{
 const d=mkdtempSync(join(tmpdir(),'ledger-v3-bridge-'));try{
  const p=join(d,'view.save'),q=join(d,'terminal.save'),bridge=fileURLToPath(new URL('../presentation/living/bridge.mjs',import.meta.url));
  const world=startIntegratedExperimental(1851,['posted-work-offers','daytime-provision','central-approach-works']);
  save(world,p);save(world,q);
  const opened=run(bridge,['life','resume',p,'','ledger']);assert.equal(opened.status,0,opened.stderr);
  const packet=JSON.parse(opened.stdout);assert.ok(!packet.error,packet.error);assert.deepEqual(load(p),world);
  const moved=run(bridge,['life','day-walk',p,'3','ledger']);assert.equal(moved.status,0,moved.stderr);const v=JSON.parse(moved.stdout);assert.ok(!v.error,v.error);
  const terminal=run(cli,[q],'walk 3\nquit\n');assert.equal(terminal.status,0,terminal.stderr);
  assert.deepEqual(load(p),load(q));assert.deepEqual(load(p).experimentalAddons,world.experimentalAddons);assert.equal(census(load(p)).money,6033006);
 }finally{rmSync(d,{recursive:true,force:true});}
});
