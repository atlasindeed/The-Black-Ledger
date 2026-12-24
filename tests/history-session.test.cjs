const test=require('node:test'),assert=require('node:assert/strict');
const sim=require('../src/simulation/simulation.js');
const archive=require('../src/persistence/history-archive.js');
const {createHistorySession}=require('../src/persistence/history-session.js');
function fakeStore(){
 const records=new Map();let n=0;
 return {records,fail:false,corrupt:false,
 async write(bundle){if(this.fail)throw Error('quota');const id=String(++n);records.set(id,structuredClone(bundle));return id},
 async read(id){if(this.corrupt)throw Error('bad archive');return {generation:id,snapshot:await archive.restoreHistory(records.get(id))}}};
}
test('incremental durable compaction keeps hot history small and materializes exact campaign through continuing play',async()=>{
 const store=fakeStore(),session=createHistorySession({store:()=>store,keepDays:30});
 const full=sim.freshCampaign({name:'Boswick',background:'dockhand'}),hot=structuredClone(full);
 for(let day=1;day<=120;day++){
  assert.ok(sim.act(full,0,'shelter'));assert.ok(sim.act(hot,0,'shelter'));
  if(day===60||day===90||day===120){
   const before=JSON.stringify(full),result=await session.compact(hot);
   assert.ok(result.ledger>0);assert.ok(hot.ledger.length<full.ledger.length);
   assert.equal(JSON.stringify(await session.materialize(hot)),before);
   assert.ok(sim.validSave(hot));
  }
 }
 assert.equal(store.records.size,3);
 assert.equal(JSON.stringify(sim.migrateSave(await session.materialize(hot))),JSON.stringify(full));
 assert.equal(sim.total(hot),sim.total(full));
 const count=[...store.records.values()].reduce((n,b)=>n+b.manifest.fields.ledger.total,0);
 assert.equal(count+hot.ledger.length,full.ledger.length);
});
test('failed archival write, integrity check, or stale state never trims live rows',async()=>{
 const store=fakeStore(),session=createHistorySession({store:()=>store,keepDays:1});
 const s=sim.fresh();for(let i=0;i<4;i++)sim.act(s,0,'shelter');
 const before=JSON.stringify(s);store.fail=true;await assert.rejects(session.compact(s),/quota/);assert.equal(JSON.stringify(s),before);
 store.fail=false;store.corrupt=true;await assert.rejects(session.compact(s),/archive/);assert.equal(JSON.stringify(s),before);
 store.corrupt=false;const original=store.read.bind(store);store.read=async id=>{s.ledger.push({day:s.day,person:'Extra',account:'market',amount:0});return original(id)};
 await assert.rejects(session.compact(s),/changed/);assert.equal(s.ledger.length,JSON.parse(before).ledger.length+1);
});
test('new campaign and primary load do not inherit another session; old recent player rows remain available',async()=>{
 const store=fakeStore(),session=createHistorySession({store:()=>store,keepDays:1});
 const s=sim.fresh({name:'Boswick',background:'dockhand'});sim.act(s,0,'work');for(let i=0;i<4;i++)sim.act(s,0,'shelter');
 const all=s.ledger.filter(e=>e.person==='Boswick').slice(-5);await session.compact(s);
 const recent=[...session.priorPlayerLedger(s),...s.ledger.filter(e=>e.person==='Boswick')].slice(-5);
 assert.deepEqual(recent,all);
 const fresh=sim.fresh({name:'Other',background:'clerk'});assert.deepEqual(await session.materialize(fresh),fresh);assert.deepEqual(session.priorPlayerLedger(fresh),[]);
 assert.equal(session.reset(s),false);assert.equal(session.reset(fresh),true);assert.deepEqual(session.priorPlayerLedger(s),[]);
});
