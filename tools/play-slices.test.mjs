import test from 'node:test';import assert from 'node:assert/strict';import {games,launchPlan} from './play-slices.mjs';import {existsSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('..',import.meta.url));
test('one anthology menu routes all seven actual browser and native games without adding an engine',()=>{assert.equal(games.length,7);for(const [i,g] of games.entries()){for(const mode of ['godot','web']){const plan=launchPlan(i+1,mode);assert.deepEqual(plan,launchPlan(g.id,mode));assert.ok(existsSync(root+'/'+plan.args[0]));assert.equal(plan.args[1],'1851');assert.equal(plan.args[2],String(g.length));assert.equal(plan.args[3],mode==='web'?String(g.port):undefined);assert.doesNotThrow(()=>launchPlan(g.id,mode,4321,g.min));assert.doesNotThrow(()=>launchPlan(g.id,mode,4321,g.max));assert.throws(()=>launchPlan(g.id,mode,4321,g.min-1));assert.throws(()=>launchPlan(g.id,mode,4321,g.max+1));}}assert.throws(()=>launchPlan('not-a-game'));assert.throws(()=>launchPlan('oracle','unknown'));});
test('native launcher menu enumerates all actual games and exits without starting unnecessary processes',()=>{const r=spawnSync(process.execPath,['tools/play-slices.mjs','--list'],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,r.stderr);for(const g of games)assert.ok(r.stdout.includes(g.title));});

import {godotVersionSupported,requireGodot} from './native-demo.mjs';
test('native preflight accepts supported Godot 4.x and fails clearly before world generation',()=>{
 assert.ok(godotVersionSupported('4.8.stable.official.6b1d9928d'));
 assert.ok(godotVersionSupported('4.9.1.stable.official.abc'));
 assert.equal(godotVersionSupported('4.7.stable'),false);
 assert.equal(godotVersionSupported('5.0.stable'),false);
 assert.equal(godotVersionSupported('not Godot'),false);
 const missing=root+'/not-installed/godot-executable';
 assert.throws(()=>requireGodot(missing),/Godot 4\.8\+.*GODOT.*Browser mode/);
 for(const g of games){
  const r=spawnSync(process.execPath,['tools/play-slices.mjs',g.id,'godot'],{cwd:root,encoding:'utf8',env:{...process.env,GODOT:missing},timeout:8000});
  assert.equal(r.status,1,g.id+': '+r.stderr);
  assert.match(r.stderr,/Godot 4\.8\+.*GODOT.*Browser mode/);
  assert.doesNotMatch(r.stdout,/Preparing actual|Preparing the actual|Preparing recorded/);
 }
});
