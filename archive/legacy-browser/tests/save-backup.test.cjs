const test=require('node:test'),assert=require('node:assert/strict');
const {encode,decode}=require('../src/persistence/save-backup.js');
const {fresh,freshCampaign,act,migrateSave}=require('../src/simulation/simulation.js');

test('plain backup round trips exact text and old version-1 format',async()=>{
 const s=fresh();const raw=JSON.stringify(s);
 const {blob,extension}=await encode(raw,{CompressionStream:null});
 assert.equal(extension,'.json');
 assert.equal(await decode(blob),raw);
 assert.deepEqual(migrateSave(JSON.parse(await decode(blob))),migrateSave(s));
});
test('native gzip round trip is exact and restores a real seeded snapshot',async()=>{
 const s=freshCampaign();
 for(let i=0;i<10;i++)assert.ok(act(s,0,'shelter'));
 const raw=JSON.stringify(s),{blob,extension}=await encode(raw);
 assert.equal(extension,'.json.gz');
 assert.ok(blob.size<Buffer.byteLength(raw));
 assert.equal(await decode(blob),raw);
 const restored=migrateSave(JSON.parse(await decode(blob)));
 assert.equal(restored.day,10);
 assert.equal(restored.ledger.length,s.ledger.length);
});
test('damaged gzip and invalid UTF-8 reject instead of changing current session',async()=>{
 await assert.rejects(decode(new Blob([Uint8Array.of(0x1f,0x8b,0,0)])));
 await assert.rejects(decode(new Blob([Uint8Array.of(0xff,0xff,0xff)])));
});
test('decompression is limited by uncompressed bytes, not just input size',async()=>{
 const raw='x'.repeat(10000),{blob}=await encode(raw);
 assert.ok(blob.size<1000);
 await assert.rejects(decode(blob,{maxBytes:1000}),/exceeds supported uncompressed size/);
 await assert.rejects(decode(new Blob([raw]),{maxBytes:1000}),/exceeds supported size/);
 await assert.rejects(encode(raw,{maxBytes:1000}),/exceeds supported uncompressed size/);
});
test('compression failure falls back to portable plain JSON',async()=>{
 function Failing(){throw Error('Unsupported')}
 const raw=JSON.stringify(fresh()),{blob,extension}=await encode(raw,{CompressionStream:Failing});
 assert.equal(extension,'.json');
 assert.equal(await decode(blob),raw);
});
