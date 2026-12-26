import test from'node:test';import assert from'node:assert/strict';import{spawnSync}from'node:child_process';import{mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import{fileURLToPath}from'node:url';import{load}from'./save.mjs';import{census}from'./game.mjs';
test('fresh actual equipped player work and two real NPC paid work witnesses record service use without free purchases or worn-off equipment',{timeout:180000},()=>{
 const dir=mkdtempSync(join(tmpdir(),'durable-use-live-'));try{
  const run=name=>{const r=spawnSync(process.execPath,[fileURLToPath(new URL('./'+name,import.meta.url))],{cwd:dir,encoding:'utf8',timeout:150000,maxBuffer:5e6});assert.equal(r.status,0,r.stdout+'\n'+r.stderr);return r.stdout.trim().split('\n').map(x=>JSON.parse(x));};
  const [player]=run('durable-use-player-proof.mjs');assert.equal(player.afterFirst-player.initial,16);assert.equal(player.afterUnequipped,player.afterFirst);assert.equal(player.afterReequipped-player.afterFirst,16);
  const s=load(join(dir,'actual-use-player.save'));assert.equal(s.ordinaryDurableUse,true);assert.equal(census(s).money,6033006);
  const witnesses=run('durable-use-npc-proof.mjs');assert.equal(witnesses.length,2);assert.notEqual(witnesses[0].id,witnesses[1].id);
  for(const w of witnesses){assert.equal(w.wear.workUnits,160);assert.equal(w.wear.weightedUnits,320);assert.equal(w.commute.days,5);assert.equal(w.wage.paid,6);const saved=load(join(dir,'actual-use-npc-'+w.seed+'.save'));assert.equal(census(saved).money,6033006);assert.ok(saved.people[w.id].durables.some(x=>x.id===w.item&&x.wearUse.weightedUnits===320));}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
