/* Experimental archive persistence. Separate database; never touches live game saves.
   All chunks, manifest, hot envelope and current pointer commit in one transaction.
   Previous generations are retained. There is intentionally no deletion API. */
(function(root) {
  'use strict';
  const archive = typeof module !== 'undefined' && module.exports ? require('./history-archive.js'): root.BlackLedgerHistoryArchive;
  const STORE = 'generations', CURRENT = 'current';
  const generationOK = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
  function open(factory, name) {
    return new Promise((resolve, reject) => {
      let blocked = false;
      const r = factory.open(name, 1);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)
      };
      r.onblocked = () => {
        blocked = true;
        reject(Error('Archive database blocked.'))
      };
      r.onerror = () => reject(r.error || Error('Archive database unavailable.'));
      r.onsuccess = () => {
        const db = r.result;
        if (blocked) {
          db.close();
          return
        }
        db.onversionchange = () => db.close();
        resolve(db)
      };
    });
  }
  async function transact(factory, name, mode, work) {
    const db = await open(factory, name);
    try{
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode), store = tx.objectStore(STORE);
        let result, failure;
        const fail = error => {
          failure = error;
          try{
            tx.abort()
          }catch {
            reject(error)
          }
        };
        tx.oncomplete = () => failure ? reject(failure): resolve(result);
        tx.onabort = () => reject(failure || tx.error || Error('Archive transaction aborted.'));
        tx.onerror = () => { /* Default request error aborts the whole transaction. */ };
        const request = (r, callback) => {
          r.onerror = () => {
            failure = r.error || Error('Archive request failed.')
          };
          r.onsuccess = () => {
            try{
              callback?.(r.result)
            }catch (e) {
              fail(e)
            }
          }
        };
        try{
          work(store, request, x => {
            result = x
          }, fail)
        }catch (e) {
          fail(e)
        }
      })
    }finally{
      db.close()
    }
  }
  const headerKey = id => ['header', id], chunkKey = (id, key, index) => ['chunk', id, key, index];
  function createHistoryArchiveStore({ indexedDB, databaseName, generationId = () => root.crypto.randomUUID() }) {
    if (!indexedDB || typeof databaseName !== 'string' || !databaseName.startsWith('vcs-history-archive-'))throw Error('Explicit isolated archive database required.');
    return {
      async write(bundle) {
   // Stable copy before async validation: caller must not change records after hashing.
   const copy = structuredClone(bundle);
        await archive.restoreHistory(copy);
        const id = generationId();
        if (!generationOK(id))throw Error('Invalid archive generation ID.');
        await transact(indexedDB, databaseName, 'readwrite', (store, request) => {
          request(store.add({ hot: copy.hot, manifest: copy.manifest }, headerKey(id)));
          for (const [key, blocks] of Object.entries(copy.chunks))blocks.forEach((block, i) => request(store.add(block, chunkKey(id, key, i))));
          request(store.put(id, CURRENT));
        });
        return id;
      },
      async read(id) {
        if (id !== undefined && !generationOK(id))throw Error('Invalid archive generation ID.');
        const saved = await transact(indexedDB, databaseName, 'readonly', (store, request, done) => {
          const load = generation => {
            if (!generationOK(generation))throw Error('Invalid archive pointer.');
            request(store.get(headerKey(generation)), header => {
              if (!header?.manifest?.fields || !header.hot)throw Error('Missing archive generation header.');
              const chunks = {};
              const saved = { generation, hot: header.hot, manifest: header.manifest, chunks };
              for (const [key, field] of Object.entries(header.manifest.fields)) {
                if (!['ledger', 'events'].includes(key) || !Number.isSafeInteger(field?.blocks) || field.blocks < 0 || field.blocks > 1000000)throw Error('Invalid archive block count.');
                chunks[key] = [];
                for (let i = 0; i < field.blocks; i++)request(store.get(chunkKey(generation, key, i)), block => {
                  if (block === undefined)throw Error('Missing archive chunk.');
                  chunks[key][i] = block;
                });
              }
              done(saved);
            });
          };
          if (id !== undefined)load(id);
          else request(store.get(CURRENT), generation => {
            if (generation === undefined)done(null); else load(generation)
          });
        });
        if (saved === null)return null;
   // IndexedDB transaction is complete; expensive hashing happens outside it.
   const snapshot = await archive.restoreHistory(saved);
        return { generation: saved.generation, snapshot };
      }
    };
  }
  const api = { createHistoryArchiveStore };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerHistoryArchiveStore = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
