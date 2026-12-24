const test=require('node:test');
const assert=require('node:assert/strict');
const {createSaveStore,saveErrorMessage}=require('../src/persistence/save-store.js');
const {fresh,freshCampaign,act,migrateSave}=require('../src/simulation/simulation.js');

function legacyStorage(initial=null){
  return {
    data:initial,writes:0,
    getItem(key){assert.equal(key,'vcs-v1');return this.data;},
    setItem(key,value){assert.equal(key,'vcs-v1');this.writes++;this.data=value;}
  };
}
// Minimal contract double with separately scheduled request and transaction events.
// It deliberately does not claim actual browser quota or IndexedDB conformance.
function database(){
  const f={value:undefined,abortNext:false,requestFailed:false,openFailed:false,blocked:false,committed:0,closed:0,upgrade:false,createdStores:[]};
  f.open=(name,version)=>{
    assert.equal(name,'vcs-campaigns');assert.equal(version,1);
    const r={};
    setImmediate(()=>{
      if(f.openFailed){r.error=new Error('open denied');r.onerror();return;}
      if(f.blocked){r.onblocked();return;}
      r.result={
        objectStoreNames:{contains:()=>!f.upgrade},
        createObjectStore(name){f.createdStores.push(name);f.upgrade=false;},
        close:()=>{f.closed++;},
        transaction(name,mode){
          assert.equal(name,'snapshots');
          const tx={};
          function request(write,value){
            assert.equal(mode,write?'readwrite':'readonly');
            const req={};
            setImmediate(()=>{
              if(f.requestFailed){f.requestFailed=false;req.error=new DOMException('Full','QuotaExceededError');req.onerror();tx.error=req.error;tx.onabort();return;}
              req.result=write?'primary':f.value;req.onsuccess();
              setImmediate(()=>{
                if(f.abortNext){f.abortNext=false;tx.error=new DOMException('Full','QuotaExceededError');tx.onabort();return;}
                if(write){f.value=value;f.committed++;}
                tx.oncomplete();
              });
            });
            return req;
          }
          tx.objectStore=name=>{
            assert.equal(name,'snapshots');
            return {
              get:key=>{assert.equal(key,'primary');return request(false);},
              put:(value,key)=>{assert.equal(key,'primary');return request(true,value);}
            };
          };
          return tx;
        }
      };
      f.db=r.result;if(f.upgrade)r.onupgradeneeded?.();
      r.onsuccess();
    });
    return r;
  };
  return f;
}

test('legacy save is read unchanged, then superseded by a committed larger store save',async()=>{
  const s=fresh(),old=JSON.stringify(s),legacy=legacyStorage(old),idb=database();
  const store=createSaveStore({indexedDB:idb,legacyStorage:legacy});
  assert.deepEqual(await store.read(),{json:old,source:'localstorage'});
  assert.ok(act(s,0,'shelter'));
  const next=JSON.stringify(s);
  assert.equal(await store.write(next),'indexeddb');
  assert.equal(idb.committed,1);
  assert.deepEqual(await store.read(),{json:next,source:'indexeddb'});
  assert.equal(legacy.data,old);
  assert.equal(legacy.writes,0);
  assert.equal(migrateSave(JSON.parse((await store.read()).json)).day,1);
});

test('transaction abort after request success preserves prior primary, never writes stale fallback',async()=>{
  const idb=database(),legacy=legacyStorage('old legacy');
  const store=createSaveStore({indexedDB:idb,legacyStorage:legacy});
  await store.write('first');
  idb.abortNext=true;
  await assert.rejects(store.write('second'),{name:'QuotaExceededError'});
  assert.equal(idb.value,'first');
  assert.equal(legacy.writes,0);
  assert.deepEqual(await store.read(),{json:'first',source:'indexeddb'});
  idb.requestFailed=true;
  await assert.rejects(store.write('third'),{name:'QuotaExceededError'});
  assert.equal(idb.value,'first');
  assert.match(saveErrorMessage(new DOMException('Full','QuotaExceededError')),/full/i);
});

test('database errors cannot silently replace or load the obsolete legacy snapshot',async()=>{
  const idb=database(),legacy=legacyStorage('legacy'),store=createSaveStore({indexedDB:idb,legacyStorage:legacy});
  idb.openFailed=true;
  await assert.rejects(store.write('next'),/open denied/);
  await assert.rejects(store.read(),/open denied/);
  assert.equal(legacy.writes,0);
  idb.openFailed=false;idb.blocked=true;
  await assert.rejects(store.write('next'),/another tab/);
});

test('empty primary, no IndexedDB, and invalid primary are distinguished',async()=>{
  const legacy=legacyStorage(),idb=database();
  const absent=createSaveStore({legacyStorage:()=>legacy});
  assert.equal(await absent.read(),null);
  assert.equal(await absent.write('small'),'localstorage');
  assert.deepEqual(await absent.read(),{json:'small',source:'localstorage'});
  const store=createSaveStore({indexedDB:idb,legacyStorage:legacy});
  idb.value={unexpected:true};
  await assert.rejects(store.read(),/Invalid.*campaign storage record/);
});

test('real one-year state exceeds typical localStorage quota and survives adapter round-trip',async()=>{
  const s=freshCampaign();
  for(let day=0;day<365;day++)assert.ok(act(s,0,'shelter'));
  const raw=JSON.stringify(s);
  assert.ok(Buffer.byteLength(raw)>5*1024*1024);
  const idb=database(),legacy=legacyStorage(JSON.stringify(fresh())),store=createSaveStore({indexedDB:idb,legacyStorage:legacy});
  await store.write(raw);
  const record=await store.read();
  assert.equal(record.json,raw);
  const restored=migrateSave(JSON.parse(record.json));
  assert.equal(restored.day,365);
  assert.equal(restored.people[0].cash,s.people[0].cash);
  assert.equal(restored.ledger.length,s.ledger.length);
  assert.equal(restored.events.length,s.events.length);
  assert.equal(legacy.writes,0);
});

test('restricted storage getter is deferred until an action, not game startup',async()=>{
 const legacy=legacyStorage('legacy');
 const s=createSaveStore({indexedDB:()=>{throw new DOMException('Denied','SecurityError')},legacyStorage:()=>legacy});
 await assert.rejects(s.read(),{name:'SecurityError'});
 await assert.rejects(s.write('new'),{name:'SecurityError'});
 assert.equal(legacy.writes,0);
});

test('localStorage quota failure preserves the old slot and gives a specific notice',async()=>{
 const legacy=legacyStorage('good');
 legacy.setItem=()=>{throw new DOMException('Full','QuotaExceededError')};
 const s=createSaveStore({legacyStorage:legacy});
 await assert.rejects(s.write('new'),{name:'QuotaExceededError'});
 assert.equal((await s.read()).json,'good');
 assert.match(saveErrorMessage(new DOMException('Full','QuotaExceededError')),/previous save was not replaced/);
});

test('primary codec gracefully reads existing text and compresses a new snapshot losslessly',async()=>{
  const {createPrimaryCodec}=require('../src/persistence/save-backup.js');
  const legacy=legacyStorage('old legacy'),idb=database(),codec=createPrimaryCodec();
  const old=JSON.stringify(fresh());
  idb.value=old;
  const store=createSaveStore({indexedDB:idb,legacyStorage:legacy,primaryCodec:codec});
  assert.deepEqual(await store.read(),{json:old,source:'indexeddb'});
  const s=freshCampaign();for(let i=0;i<10;i++)assert.ok(act(s,0,'shelter'));
  const json=JSON.stringify(s);
  assert.equal(await store.write(json),'indexeddb');
  assert.equal(idb.value.format,'vcs-json-gzip/1');
  assert.ok(idb.value.blob.size<Buffer.byteLength(json));
  assert.deepEqual(await store.read(),{json,source:'indexeddb'});
  assert.equal(legacy.writes,0);
});

test('failed compressed overwrite preserves previous record and legacy bytes',async()=>{
 const {createPrimaryCodec}=require('../src/persistence/save-backup.js');
 const idb=database(),legacy=legacyStorage('legacy');
 const store=createSaveStore({indexedDB:idb,legacyStorage:legacy,primaryCodec:createPrimaryCodec()});
 await store.write(JSON.stringify({text:'a'.repeat(5000)}));
 const prior=idb.value;
 idb.abortNext=true;
 await assert.rejects(store.write(JSON.stringify({text:'b'.repeat(5000)})),{name:'QuotaExceededError'});
 assert.equal(idb.value,prior);
 assert.equal((await store.read()).json,JSON.stringify({text:'a'.repeat(5000)}));
 assert.equal(legacy.writes,0);
});

test('codec absence or unusable compression does not prevent plain primary save',async()=>{
 const {createPrimaryCodec}=require('../src/persistence/save-backup.js');
 assert.equal(createPrimaryCodec({CompressionStream:null}),null);
 assert.equal(createPrimaryCodec({DecompressionStream:null}),null);
 const idb=database(),legacy=legacyStorage();
 const codec=createPrimaryCodec({CompressionStream:class {constructor(){throw Error('failed')}}});
 const store=createSaveStore({indexedDB:idb,legacyStorage:legacy,primaryCodec:codec});
 await store.write('small');
 assert.equal(idb.value,'small');
 assert.deepEqual(await store.read(),{json:'small',source:'indexeddb'});
});

test('corrupt compressed or unknown primary never regresses to older legacy',async()=>{
 const {createPrimaryCodec}=require('../src/persistence/save-backup.js');
 const idb=database(),legacy=legacyStorage('old');
 const store=createSaveStore({indexedDB:idb,legacyStorage:legacy,primaryCodec:createPrimaryCodec()});
 idb.value={format:'vcs-json-gzip/1',blob:new Blob([Uint8Array.of(0x1f,0x8b,0xff)])};
 await assert.rejects(store.read());
 idb.value={format:'vcs-json-gzip/2',blob:new Blob(['data'])};
 await assert.rejects(store.read(),/unsupported/i);
 const noCodec=createSaveStore({indexedDB:idb,legacyStorage:legacy});
 await assert.rejects(noCodec.read(),/unsupported/i);
});

// R00-WBS-02: explicit adapter-contract tests; browser conformance is separate.
test('1-5.1.1.1: opening an empty database creates the snapshots store',async()=>{
 const idb=database();idb.upgrade=true;
 const store=createSaveStore({indexedDB:idb,legacyStorage:legacyStorage()});
 await store.write('new');assert.deepEqual(idb.createdStores,['snapshots']);
 assert.deepEqual(await store.read(),{json:'new',source:'indexeddb'});
});
test('1-5.1.1.2: version change closes the connection',async()=>{
 const idb=database(),store=createSaveStore({indexedDB:idb,legacyStorage:legacyStorage()});
 await store.read();const before=idb.closed;idb.db.onversionchange();assert.equal(idb.closed,before+1);
});
test('1-5.1.2.3: successful and aborted transactions close their connections',async()=>{
 const idb=database(),store=createSaveStore({indexedDB:idb,legacyStorage:legacyStorage()});
 await store.write('old');assert.equal(idb.closed,1);idb.abortNext=true;
 await assert.rejects(store.write('next'));assert.equal(idb.closed,2);
 await store.read();assert.equal(idb.closed,3);
});
