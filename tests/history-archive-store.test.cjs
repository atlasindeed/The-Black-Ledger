const test=require('node:test'),assert=require('node:assert/strict');
const {partitionHistory}=require('../src/persistence/history-archive.js');
const {createHistoryArchiveStore}=require('../src/persistence/history-archive-store.js');
// Transaction/event contract double; not a browser conformance implementation.
function factory(){
 const state={data:new Map(),lateAbort:false,failAt:0,closed:0};
 state.open=(name,v)=>{
  assert.ok(name.startsWith('vcs-history-archive-'));assert.equal(v,1);
  const r={};setImmediate(()=>{
   r.result={objectStoreNames:{contains:()=>true},close(){state.closed++},transaction(name,mode){
    assert.equal(name,'generations');
    const staged=new Map(state.data),tx={};let pending=0,finished=false,count=0;
    const abort=()=>{if(finished)return;finished=true;tx.error=Error('Injected abort');tx.onabort()};
    tx.abort=abort;
    const req=(type,value,key)=>{
     assert.ok(!finished);if(type!=='get')assert.equal(mode,'readwrite');
     const request={};pending++;
     setImmediate(()=>{
      if(finished)return;
      const k=JSON.stringify(key);
      if(++count===state.failAt||(type==='add'&&staged.has(k))){
       request.error=Error('Injected request failure');request.onerror?.();abort();return;
      }
      if(type==='get')request.result=structuredClone(staged.get(k));
      else staged.set(k,structuredClone(value));
      request.onsuccess?.();pending--;
      if(!pending&&!finished)setImmediate(()=>{
       if(finished||pending)return;
       if(state.lateAbort){state.lateAbort=false;abort();return}
       finished=true;if(mode==='readwrite')state.data=staged;tx.oncomplete();
      });
     });
     return request;
    };
    tx.objectStore=()=>({get:k=>req('get',null,k),add:(v,k)=>req('add',v,k),put:(v,k)=>req('put',v,k)});
    return tx;
   }};
   r.onsuccess();
  });return r;
 };
 return state;
}
const snap=day=>({day,ledger:Array.from({length:day+1},(_,day)=>({day,amount:day})),events:Array.from({length:day+1},(_,day)=>({day,text:'event '+day})),people:[{name:'Boswick'}]});
async function bundle(day){return partitionHistory(snap(day),{keepDays:2,chunkRows:2})}
function store(idb){let index=0;return createHistoryArchiveStore({indexedDB:idb,databaseName:'vcs-history-archive-test',generationId:()=>String(++index)})}
test('committed generations restore precisely and remain addressable after replacement',async()=>{
 const idb=factory(),s=store(idb);assert.equal(await s.read(),null);
 const a=await s.write(await bundle(5)),b=await s.write(await bundle(8));
 assert.deepEqual(await s.read(),{generation:b,snapshot:snap(8)});
 assert.deepEqual(await s.read(a),{generation:a,snapshot:snap(5)});
 assert.notEqual(a,b);assert.equal(idb.closed,5);
});
test('late transaction abort or middle request failure leaves complete previous generation',async()=>{
 const idb=factory(),s=store(idb),a=await s.write(await bundle(5)),before=new Map(idb.data);
 idb.lateAbort=true;await assert.rejects(s.write(await bundle(9)),/abort/i);
 assert.deepEqual(idb.data,before);
 idb.failAt=3;await assert.rejects(s.write(await bundle(10)),/failure/i);
 idb.failAt=0;assert.deepEqual(idb.data,before);assert.deepEqual(await s.read(),{generation:a,snapshot:snap(5)});
});
test('invalid input, unknown generations, duplicates and corrupted chunks do not degrade to another generation',async()=>{
 const idb=factory(),s=store(idb),a=await s.write(await bundle(6)),before=new Map(idb.data);
 const bad=await bundle(7);bad.chunks.ledger[0].rows[0].amount=999;
 await assert.rejects(s.write(bad),/chunk/i);assert.deepEqual(idb.data,before);
 await assert.rejects(s.read('missing'),/header/i);
 await assert.rejects(store(idb).write(await bundle(9)),/failure/i);assert.deepEqual(idb.data,before);
 idb.data.delete(JSON.stringify(['chunk',a,'ledger',0]));
 await assert.rejects(s.read(),/missing archive chunk/i);
});

test('live session compaction uses actual generation store and transaction abort preserves hot state',async()=>{
 const {createHistorySession}=require('../src/persistence/history-session.js');
 const sim=require('../src/simulation/simulation.js'),idb=factory(),backend=store(idb);
 const session=createHistorySession({store:()=>backend,keepDays:2});
 const s=sim.fresh();for(let i=0;i<7;i++)sim.act(s,0,'shelter');
 const exact=JSON.stringify(s);
 idb.lateAbort=true;
 await assert.rejects(session.compact(s),/abort/i);assert.equal(JSON.stringify(s),exact);
 assert.ok((await session.compact(s)).ledger>0);assert.equal(JSON.stringify(await session.materialize(s)),exact);
 for(let i=0;i<4;i++)sim.act(s,0,'shelter');
 const full=JSON.stringify(await session.materialize(s));
 await session.compact(s);assert.equal(JSON.stringify(await session.materialize(s)),full);
});
