// Reassemble the portable development-preview source archive, verifying every
// part and final SHA256. No network, external commands, or extraction.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.dirname(fileURLToPath(import.meta.url));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'parts-manifest.json'),'utf8'));
if(manifest.schema!=='blackwater.preview-parts.v1')throw Error('Unexpected manifest');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const chunks=[];
const seen=new Set();
for(const part of manifest.parts){
 if(!/^blackwater-preview\.zip\.part-[0-9]{3}$/.test(part.name)||seen.has(part.name))throw Error('Invalid or duplicate part name');
 seen.add(part.name);
 const f=path.join(root,'parts',part.name);
 const stat=fs.lstatSync(f);
 if(!stat.isFile()||stat.isSymbolicLink())throw Error('Not a plain part: '+part.name);
 const bytes=fs.readFileSync(f);
 if(bytes.length!==part.bytes||hash(bytes)!==part.sha256)throw Error('Part hash or length mismatch: '+part.name);
 chunks.push(bytes);
}
const archive=Buffer.concat(chunks);
if(archive.length!==manifest.archive.bytes||hash(archive)!==manifest.archive.sha256)throw Error('Final archive hash mismatch');
const output=path.resolve(process.argv[2]||path.join(root,manifest.archive.name));
fs.writeFileSync(output,archive,{flag:'wx'});
console.log('Verified and reconstructed '+archive.length+' bytes to '+output+'; SHA256 '+hash(archive));
