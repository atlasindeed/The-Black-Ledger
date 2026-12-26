// No arguments uses disposable evidence. Explicit paths keep the older proof
// command lines intact. Never point the harness at a player's existing save.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const living = join(root, 'presentation', 'living');
const [profile, ...args] = process.argv.slice(2);
if (!['unified', 'legacy'].includes(profile)) throw Error('Choose unified or legacy');
const legacy = profile === 'legacy';
const proof = join(living, legacy ? 'ledger-proof.mjs' : 'ledger-unified-proof.mjs');
const native = ['--smoke', '--record'].includes(args[0]);
function run(bin, argv, stdio='inherit') {
  const r = spawnSync(bin, argv, {stdio});
  if (r.error) throw r.error;
  if (r.status !== 0) throw Error('Failed '+bin+' '+argv[0]+' '+(r.signal || r.status));
}
function verify() {
  if (!native && args.length) {
    if (args.length !== (legacy ? 1 : 2)) throw Error('Supply the original proof paths or use --record NEW_DIRECTORY');
    run(process.execPath, [proof, ...args]);
    return;
  }
  if (args.length > 2) throw Error('Expected an optional new evidence directory');
  const keep = native && args.length === 2;
  const base = keep ? resolve(args[1]) : mkdtempSync(join(tmpdir(), 'ledger-check-'));
  if (keep) mkdirSync(base);
  const reference = join(base, 'terminal');
  const bridge = join(base, 'bridge');
  const capture = join(base, 'native');
  const years = join(base, 'years');
  try {
    if (!legacy) run(process.execPath,[join(root,'tools','replay-prototype-day.mjs'),reference],['ignore','ignore','inherit']);
    run(process.execPath, [proof,bridge,...(legacy ? [] : [reference])]);
    if (native) {
      if (!existsSync(join(living,'.godot','imported'))) throw Error('Prepare the art and import the Living project first');
      const graphics = args[0] === '--record' ? ['--audio-driver','Dummy','--resolution','1280x720'] : ['--headless'];
      run(process.env.GODOT || 'godot', ['--path',living,...graphics,'--','--ledger',...(legacy ? ['--legacy-itinerary'] : []),args[0],capture]);
      if (legacy) run(process.execPath, [join(living,'ledger-years.mjs'),years]);
      run(process.execPath,[join(living,legacy ? 'verify-capture.mjs' : 'verify-unified-capture.mjs'),bridge,capture,...(legacy ? [years] : [])]);
    }
  } catch (e) {
    console.error('Inspect failed disposable proof at',base);
    throw e;
  }
  if (!keep) rmSync(base,{recursive:true});
}
verify();
