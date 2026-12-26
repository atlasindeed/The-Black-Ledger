import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {save,load} from '../../reboot/save.mjs';
import {outletDaybookScenario} from './outlet-fixture.mjs';
test('Daybook owned title and dated local notice share actual dormant reopening eligibility, funds, quarter-hour costs, privacy and exact replay',()=>{
 const {fixture,readyState,reopenedState}=outletDaybookScenario();
 // The exact process/file entry point invoked by the living Godot client,
 // not merely an in-memory call. It must write the same ordinary terminal save.
 const dir=mkdtempSync(join(tmpdir(),'outlet-daybook-cli-'));
 try{
  const file=join(dir,'life.json');save(readyState,file);
  const result=spawnSync(process.execPath,[fileURLToPath(new URL('./bridge.mjs',import.meta.url)),'life','day-reopenstall',file,String(fixture.id),'existing'],{encoding:'utf8',timeout:30000});
  if(result.error)throw result.error;
  assert.equal(result.status,0,result.stdout+result.stderr);
  const packet=JSON.parse(result.stdout);
  assert.ok(!packet.error,packet.error);
  assert.equal(packet.receipt,fixture.receipt);
  assert.equal(packet.player.own_outlets.owned.find(x=>x.id===fixture.id).status,'idle');
  assert.deepEqual(load(file),reopenedState);
 }finally{rmSync(dir,{recursive:true,force:true});}
 console.log(JSON.stringify(fixture));
});
