import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {startCampaign} from './campaign-start.mjs';
import {startPrototype,startIntegratedExperimental,integratedExperimentalProfileName} from './prototype-profile.mjs';
import {advanceWorld,act,census} from './game.mjs';
import {save,load} from './save.mjs';
import {ledgerAccounts} from './ledger-accounts.mjs';
import {employmentConflicts} from './employment.mjs';
import {verifyOrdinaryExternal} from './ordinary-external.mjs';
import {verifyPossessions} from './possessions.mjs';
import {verifyMakerProvenance} from './maker-provenance.mjs';
import {verifySavings} from './savings.mjs';
import {parseCampaignArguments} from './campaign-arguments.mjs';
const options={chronologicalCommutes:true,transitExpansion:true,aggregateRegionalTextiles:true,ordinaryExternalAutonomy:true,ordinarySharedCounters:true,transitServicePolicy:'windows',aggregateRegionalFood:true,affordableCommutes:true,aggregateRegionalFoodProcurement:true,aggregateTextilePartialProvision:true,autonomousDurableRepair:true,ordinaryNetAppointmentChoice:true,transitReplacementAutonomy:true,aggregateEmploymentReporting:true,ordinaryStandingDurableListings:true,cooperativeEarnedDutyClaims:true,industrialEarnedExit:true,ordinaryMakerProvenance:true,ordinaryFirmWageClaims:true,corporateTitleCustodyPolicy:true,ordinaryVentureExpansion:true};
const paths={cli:new URL('./play.mjs',import.meta.url).pathname,launch:new URL('./prototype-launch.mjs',import.meta.url).pathname};
const run=(script,args,input='quit\n')=>spawnSync(process.execPath,[paths[script],...args],{input,encoding:'utf8',timeout:90000});
function invariants(s){const accounts=ledgerAccounts(s);assert.equal(accounts.length,new Set(accounts.map(a=>a.account)).size);assert.ok(accounts.every(({account:a})=>Number.isSafeInteger(a.cash)&&a.cash>=0));assert.equal(census(s).money,6033006);assert.deepEqual(employmentConflicts(s),[]);assert.ok(verifyOrdinaryExternal(s)&&verifyPossessions(s)&&verifyMakerProvenance(s)&&verifySavings(s));}
for(const seed of [1851,1853])test('named experimental profile: actual fresh CLI, exact prior audited flag ensemble, 13-week replay '+seed,{timeout:240000},()=>{
 const d=mkdtempSync(join(tmpdir(),'blackwater-experimental-'));try{
  const p=join(d,'launch.save'),q=join(d,'play.save');const launch=run('launch',[p,String(seed),'--integrated-experimental']);assert.equal(launch.status,0,launch.stderr);assert.equal(JSON.parse(launch.stdout).profile,integratedExperimentalProfileName);
  const cli=run('cli',['--integrated-experimental','--seed',String(seed),q]);assert.equal(cli.status,0,cli.stderr);
  const constructor=startIntegratedExperimental(seed),s=load(p),manual=startPrototype(seed);Object.assign(manual,options);
  assert.deepEqual(s,constructor);assert.deepEqual(load(q),constructor);assert.deepEqual(s,manual);
  const control=startPrototype(seed);for(const k of Object.keys(options))assert.equal(control[k],undefined,k);
  assert.equal(startCampaign(seed).ordinaryExternal,undefined);invariants(s);invariants(control);
  const previous=readFileSync(q);for(const args of [['--integrated-experimental',q],['--integrated-experimental','--prototype',join(d,'bad.save')],['--integrated-experimental','--full-world',join(d,'bad.save')]])assert.notEqual(run('cli',args).status,0);
  assert.deepEqual(readFileSync(q),previous);assert.notEqual(run('launch',[p,String(seed),'--integrated-experimental']).status,0);assert.deepEqual(load(p),constructor);
  const resume=run('cli',[q],'sleep 8h\nwait 2\nquit\n');assert.equal(resume.status,0,resume.stderr);const played=startIntegratedExperimental(seed);act(played,'sleep 8h');act(played,'wait 2');assert.deepEqual(load(q),played);
  for(let w=0;w<13;w++){advanceWorld(s,1);advanceWorld(control,1);invariants(s);invariants(control);}
  console.log(JSON.stringify({seed,week:s.week,experimental:createHash("sha256").update(JSON.stringify(s)).digest("hex"),prototype:createHash("sha256").update(JSON.stringify(control)).digest("hex"),money:census(s).money}));
  assert.ok(s.aggregateRegionalFoodMarket&&s.aggregateRegionalTextileMarket);assert.equal(control.aggregateRegionalFoodMarket,undefined);assert.equal(control.aggregateRegionalTextileMarket,undefined);
  save(s,p);const resumed=load(p);assert.deepEqual(resumed,s);advanceWorld(s,1);advanceWorld(resumed,1);assert.deepEqual(s,resumed);invariants(s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('experimental flag is explicit and rejects duplicates',()=>{assert.equal(parseCampaignArguments(['--integrated-experimental']).integratedExperimental,true);assert.equal(parseCampaignArguments([]).integratedExperimental,false);assert.throws(()=>parseCampaignArguments(['--integrated-experimental','--integrated-experimental']),/Duplicate/);});
