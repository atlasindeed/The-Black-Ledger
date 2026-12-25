const test=require('node:test'),assert=require('node:assert/strict'),{partitionHistory,restoreHistory}=require('../src/persistence/history-archive.js');
const s={day:100,seed:123,ledger:[{day:1,text:'early'},{day:3,text:'more'},{day:70,text:'cutoff-1'},{day:71,text:'cutoff'},{day:100,text:'now'}],events:[{day:1,text:'important'},{day:71,text:'recent'},{day:2,text:'out of order'}],other:{x:1}};
test('chunking preserves original order, every row and exact JSON after restoration',async()=>{
 const before=JSON.stringify(s),p=await partitionHistory(s,{keepDays:30,chunkRows:2});
 assert.equal(JSON.stringify(s),before);
 assert.equal(p.manifest.cutoff,71);
 assert.equal(p.manifest.fields.ledger.archived,3);
 assert.equal(p.manifest.fields.ledger.blocks,2);
 assert.equal(p.hot.state.ledger.length,2);
 assert.equal(p.hot.state.events.length,2);
 assert.equal(JSON.stringify(await restoreHistory(p)),before);
 assert.equal(p.hot.version,undefined);
});
test('missing, altered, reordered or mismatched chunks reject',async()=>{
 const make=()=>partitionHistory(structuredClone(s),{keepDays:30,chunkRows:2});
 let p=await make();p.chunks.ledger.pop();await assert.rejects(restoreHistory(p),/counts mismatch/);
 p=await make();p.chunks.ledger[0].rows[0].text='damaged';await assert.rejects(restoreHistory(p),/damaged/);
 p=await make();p.chunks.ledger.reverse();await assert.rejects(restoreHistory(p),/damaged/);
 p=await make();p.hot.state.seed=456;await assert.rejects(restoreHistory(p),/integrity/);
 p=await make();delete p.manifest.fields.events;await assert.rejects(restoreHistory(p),/manifest/);
 p=await make();const dropped=p.chunks.ledger.pop().count;p.manifest.fields.ledger.archived-=dropped;p.manifest.fields.ledger.total-=dropped;p.manifest.fields.ledger.blocks--;await assert.rejects(restoreHistory(p),/Full snapshot integrity/);
});
test('empty or nearly new histories round-trip, malformed inputs reject',async()=>{
 for(const snapshot of [{day:0,ledger:[],events:[]},{day:1},{day:1,events:[{day:0,text:'fresh'}]}]){
  const p=await partitionHistory(snapshot);assert.deepEqual(await restoreHistory(p),snapshot);
 }
 await assert.rejects(partitionHistory({day:1,ledger:[{day:-1}]}),/Invalid history/);
 await assert.rejects(partitionHistory({day:1,ledger:[]},{keepDays:0}),/Invalid archive parameters/);
});
