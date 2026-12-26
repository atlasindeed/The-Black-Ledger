import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, copyFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

test('native runner validates configuration, runs real discovered files with bounded concurrency and forwards failures', () => {
  const dir=mkdtempSync(join(tmpdir(),'ledger-native-runner-'));
  const runner=join(dir,'test-runner.mjs');
  const env={...process.env};delete env.LEDGER_TEST_CONCURRENCY;delete env.LEDGER_LONG;delete env.NODE_TEST_CONTEXT;
  const run=(args=[],extra={})=>spawnSync(process.execPath,[runner,...args],{cwd:dir,env:{...env,...extra},encoding:'utf8',timeout:20000});
  try {
    copyFileSync(fileURLToPath(new URL('./test-runner.mjs',import.meta.url)),runner);
    assert.notEqual(run().status,0);assert.match(run().stderr,/No native regression tests/);
    writeFileSync(join(dir,'witness.test.mjs'),"import test from 'node:test';test('witness',()=>{console.log('WITNESS '+JSON.stringify({long:process.env.LEDGER_LONG||null}));});\n");
    for (const [args,extra] of [[['--typo'],{}],[['--long','--long'],{}],[[],{LEDGER_TEST_CONCURRENCY:'0'}],[[],{LEDGER_TEST_CONCURRENCY:'bad'}]]) {
      const r=run(args,extra);assert.notEqual(r.status,0);assert.doesNotMatch(r.stdout,/WITNESS/);
    }
    const normal=run();assert.equal(normal.status,0,normal.stderr);assert.match(normal.stdout,/concurrency [12]/);assert.match(normal.stdout,/"long":null/);
    const longer=run(['--long'],{LEDGER_TEST_CONCURRENCY:'1'});assert.equal(longer.status,0,longer.stderr);assert.match(longer.stdout,/concurrency 1/);assert.match(longer.stdout,/"long":"1"/);
    writeFileSync(join(dir,'failure.test.mjs'),"import test from 'node:test';test('failure',()=>{throw Error('intentional failed check')});\n");
    const fail=run([],{LEDGER_TEST_CONCURRENCY:'1'});assert.notEqual(fail.status,0);assert.match(fail.stdout,/intentional failed check/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
