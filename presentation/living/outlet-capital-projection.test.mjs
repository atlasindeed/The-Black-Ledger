import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {save,load} from '../../reboot/save.mjs';
import {outletCapitalScenario} from './outlet-capital-fixture.mjs';
test('actual stocked owner payroll in Daybook shares quote, access, time, CLI save and later paid work',()=>{
 const {readyState,fundedState,fixture}=outletCapitalScenario(),dir=mkdtempSync(join(tmpdir(),'outlet-capital-cli-'));
 try{
  const file=join(dir,'life.json');save(readyState,file);
  const r=spawnSync(process.execPath,[fileURLToPath(new URL('./bridge.mjs',import.meta.url)),'life','day-fundstall',file,String(fixture.id),'existing'],{encoding:'utf8',timeout:30000});
  if(r.error)throw r.error;assert.equal(r.status,0,r.stdout+r.stderr);
  const packet=JSON.parse(r.stdout);assert.ok(!packet.error,packet.error);
  assert.equal(packet.receipt,fixture.receipt);assert.equal(packet.player.own_outlets.owned.find(x=>x.id===fixture.id).cash,6);assert.deepEqual(load(file),fundedState);
 }finally{rmSync(dir,{recursive:true,force:true});}
 console.log(JSON.stringify(fixture));
});
