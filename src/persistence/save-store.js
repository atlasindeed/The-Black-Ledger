/* Browser persistence only; the version-1 simulation save schema is unchanged. */
(function(root) {
  'use strict';
  const LEGACY_KEY = 'vcs-v1', DB_NAME = 'vcs-campaigns', STORE = 'snapshots', SLOT = 'primary';
  function openDatabase(factory) {
    return new Promise((resolve, reject) => {
      let abandoned = false;
      const request = factory.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE))
        request.result.createObjectStore(STORE);
      };
      request.onblocked = () => {
        abandoned = true;
        reject(new Error('Campaign storage is busy in another tab.'));
      };
      request.onerror = () => reject(request.error || new Error('Could not open campaign storage.'));
      request.onsuccess = () => {
        const db = request.result;
        if (abandoned) {
          db.close();
          return;
        }
        db.onversionchange = () => db.close();
        resolve(db);
      };
    });
  }
  async function transaction(factory, mode, operation) {
    const db = await openDatabase(factory);
    try{
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        let result;
      // A request succeeding is not a committed save. Only publish success at transaction completion.
      tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(tx.error || new Error('Campaign storage transaction aborted.'));
        tx.onerror = () => reject(tx.error || new Error('Campaign storage transaction failed.'));
        const request = operation(tx.objectStore(STORE));
        request.onsuccess = () => {
          result = request.result;
        };
        request.onerror = () => reject(request.error || new Error('Campaign storage request failed.'));
      });
    }finally{
      db.close();
    }
  }
  function createSaveStore({ indexedDB, legacyStorage, primaryCodec = null }) {
    const factory = () => typeof indexedDB === 'function' ? indexedDB(): indexedDB;
    const legacy = () => typeof legacyStorage === 'function' ? legacyStorage(): legacyStorage;
    return {
      async write(json) {
        if (typeof json !== 'string')throw new TypeError('Campaign snapshot must be JSON text.');
        const db = factory();
        if (db) {
        // Compression completes before starting the transaction, avoiding an idle transaction.
        const record = primaryCodec ? await primaryCodec.pack(json): json;
          await transaction(db, 'readwrite', store => store.put(record, SLOT));
          return 'indexeddb';
        }
      // On browsers without IndexedDB keep the original small-save behavior.
      // Never fall back after an IndexedDB failure: that could hide the last good save.
      const storage = legacy();
        if (!storage)throw new Error('No browser storage available.');
        storage.setItem(LEGACY_KEY, json);
        return 'localstorage';
      },
      async read() {
        const db = factory();
        if (db) {
          const json = await transaction(db, 'readonly', store => store.get(SLOT));
          if (json !== undefined) {
            if (typeof json === 'string')return { json, source: 'indexeddb' };
            if (json?.format === 'vcs-json-gzip/1' && json.blob && primaryCodec) {
              const decoded = await primaryCodec.unpack(json);
              if (typeof decoded === 'string')return { json: decoded, source: 'indexeddb' };
            }
          // Do not load an older legacy slot after an unreadable primary.
          throw new Error('Invalid or unsupported campaign storage record.');
          }
        }
      // Existing localStorage saves remain readable. Do not delete or mutate them.
      const storage = legacy();
        const json = storage ? storage.getItem(LEGACY_KEY): null;
        return json === null ? null: { json, source: 'localstorage' };
      }
    };
  }
  function saveErrorMessage(error) {
    if (error && error.name === 'QuotaExceededError')
    return 'Campaign storage is full. Your previous save was not replaced.';
    return 'Campaign could not be saved. Check browser storage access. Your previous save was not replaced.';
  }
  const api = { createSaveStore, saveErrorMessage };
  if (typeof module !== 'undefined' && module.exports)module.exports = api;
  else root.BlackLedgerSaves = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
