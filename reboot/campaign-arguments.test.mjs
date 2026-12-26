import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readdirSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {campaignSeed, parseCampaignArguments} from './campaign-arguments.mjs';
import {startCampaign} from './campaign-start.mjs';
import {load} from './save.mjs';

const cli = fileURLToPath(new URL('./play.mjs', import.meta.url));
const run = (dir, args) => spawnSync(process.execPath, [cli, ...args], {cwd:dir, input:'quit\n', encoding:'utf8', timeout:60000});

test('campaign options accept either order, retain all existing selectors and support a literal dash-prefixed save path', () => {
  const args = ['--full-world', '--association-world', '--premise-world', '--physical-provisions', '--voluntary-work', '--teacher-development', '--proprietor-choice', '--durable-repair', '--workshop-pilot', '--ordinary-tools', '--seed', '1853'];
  const a=parseCampaignArguments(['a file.save', ...args]);
  assert.deepEqual(a,parseCampaignArguments([...args, 'a file.save']));
  assert.equal(a.seed,1853);assert.equal(a.path,'a file.save');
  for (const key of ['assoc','pw','fullWorld','monthlyProvisionPolicy','appointmentExitAutonomy','teacherDevelopment','ordinaryProprietorChoice','ordinaryDurableRepair','competitiveWorkshops','ordinaryTools']) assert.equal(a[key],true);
  assert.equal(parseCampaignArguments(['--prototype']).prototype,true);
  assert.equal(parseCampaignArguments([]).path,'blackwater.save.json');
  assert.equal(parseCampaignArguments(['--','-named.save']).path,'-named.save');
  assert.equal(campaignSeed('4294967295'),4294967295);
  assert.equal(campaignSeed(0),0);
  for(const x of [-1, 4294967296, '', '0x10', '1e2', '3.5', undefined]) assert.throws(()=>campaignSeed(x),/unsigned 32-bit/);
});

test('malformed launch arguments fail with actionable usage and create or overwrite no files', () => {
  const dir=mkdtempSync(join(tmpdir(),'ledger-invalid-args-'));
  try {
    for (const args of [['--prototpye','intended.save'],['first.save','second.save'],['--seed'],['--seed','1851','--seed','1853'],['--seed','1e2'],['--prototype','--prototype'],['--bad']]) {
      const result=run(dir,args); assert.notEqual(result.status,0,JSON.stringify(args));
      assert.match(result.stderr,/Usage: node reboot\/play.mjs/);assert.deepEqual(readdirSync(dir),[]);
    }
    const help=run(dir,['--help']);assert.equal(help.status,0);assert.match(help.stdout,/Usage:/);assert.deepEqual(readdirSync(dir),[]);
    const first=run(dir,['--full-world','--seed','1853','valid.save']);assert.equal(first.status,0,first.stderr);
    assert.deepEqual(load(join(dir,'valid.save')),startCampaign(1853));
    const old=readFileSync(join(dir,'valid.save'));
    const wrong=run(dir,['valid.save','--bad']);assert.notEqual(wrong.status,0);assert.deepEqual(readFileSync(join(dir,'valid.save')),old);assert.deepEqual(readdirSync(dir),['valid.save']);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
