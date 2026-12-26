// Developer tool: node tools/development-art-frame.mjs <raw-manifest.json>
// Manifest {parcelId, catalog:{file,sha256}, observations:[{label,file,sha256}]}.
// Input paths relative to manifest; original asset GLB paths relative to catalog.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {developmentArtFrame} from '../reboot/development-art-frame.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const loadExact=(path,sha)=>{const b=readFileSync(path);if(!/^[a-f0-9]{64}$/.test(sha)||hash(b)!==sha)throw Error('Exact input SHA mismatch: '+path);return b;};
if(process.argv.length!==3)throw Error('Need exact developer snapshot manifest');
const path=resolve(process.argv[2]),base=dirname(path),m=JSON.parse(readFileSync(path,'utf8'));
const cp=resolve(base,m.catalog.file),catalog=JSON.parse(loadExact(cp,m.catalog.sha256));
const frames=[];
for(const observation of m.observations){
 const raw=loadExact(resolve(base,observation.file),observation.sha256),s=JSON.parse(raw);
 const before=hash(JSON.stringify(s));const frame=developmentArtFrame(s,m.parcelId,catalog);
 if(hash(JSON.stringify(s))!==before)throw Error('Projection mutated source');
 if(frame.status!=='bound')throw Error(observation.label+': '+frame.reason);
 loadExact(resolve(dirname(cp),frame.asset.asset),frame.asset.sha256);
 frames.push({label:observation.label,rawStateSha256:observation.sha256,artCatalogSha256:m.catalog.sha256,assetBytesVerified:true,...frame});
}
for(let i=1;i<frames.length;i++)if(frames[i].week<frames[i-1].week||frames[i].week===frames[i-1].week&&frames[i].unit<=frames[i-1].unit)throw Error('Snapshot dates not strictly chronological');
console.log(JSON.stringify({scope:'Developer actual stage evidence, not live rendering or new economic actions',frames},null,2));
