// Usage: node tools/registered-site-evolution.mjs <manifest.json>
// Manifest [{label, file, sha256}], paths relative to manifest, chronologically ordered.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {registeredSiteEvolutionSequence} from '../reboot/registered-site-evolution.mjs';
if(process.argv.length!==3)throw Error('Need raw snapshot manifest JSON');
const file=resolve(process.argv[2]),entries=JSON.parse(readFileSync(file,'utf8'));
const observations=entries.map(({label,file:relative,sha256})=>{
 if(typeof sha256!=='string'||!(/^[a-f0-9]{64}$/.test(sha256)))throw Error('Expected exact raw state SHA256');
 const bytes=readFileSync(resolve(dirname(file),relative)),actual=createHash('sha256').update(bytes).digest('hex');
 if(actual!==sha256)throw Error('Raw archive SHA mismatch: '+label);
 return {label,state:JSON.parse(bytes),stateSha256:actual};
});
console.log(JSON.stringify(registeredSiteEvolutionSequence(observations),null,2));
