/* Stable entity identity and asset ownership. */
(function(root) {
  'use strict';
// Stable typed references; legacy array indices remain an adapter until R02.
function entityRef(kind, id) {
    if (!['person', 'enterprise', 'crew'].includes(kind) || typeof id !== 'string' || !id || id.includes(':'))throw Error('Invalid entity reference');
    return kind + ':' + id;
  }
  function resolveEntity(s, ref) {
    if (typeof ref !== 'string')return null;
    const [kind, id, ...rest] = ref.split(':');
    if (rest.length || !id)return null;
    const list = kind === 'person' ? s.people: kind === 'enterprise' ? s.enterprises: kind === 'crew' ? s.crews: null;
    return Array.isArray(list) ? list.find(e => e.id === id) ?? null: null;
  }
  function validIdentities(s) {
    for (const [kind, list] of [['person', s.people], ['enterprise', s.enterprises], ['crew', s.crews]]) {
      if (list === undefined && kind !== 'person')continue;
      if (!Array.isArray(list))return false;
      const ids = new Set();
      for (const e of list) {
        if (!e || typeof e.id !== 'string' || !e.id || e.id.includes(':') || ids.has(e.id))return false;
        ids.add(e.id);
      }
    }
    return s.people[0]?.id === 'player' && (s.crews ?? []).every(c => Array.isArray(c.members) && c.members.includes(c.leader) && new Set(c.members).size === c.members.length && c.members.every(id => resolveEntity(s, 'person:' + id)));
  }
// Asset records separate title, custody and permission. No implied transfer of title.
function registerAsset(s, { id, kind, owner, custodian = owner, location = null, quantity = 1 }) {
    if (typeof id !== 'string' || !id || id.includes(':') || !['property', 'equipment', 'inventory'].includes(kind) || !resolveEntity(s, owner) || !resolveEntity(s, custodian) || !Number.isSafeInteger(quantity) || quantity < 1 || s.assets?.some(a => a.id === id))return false;
    (s.assets??=[]).push({ id, kind, owner, custodian, location, quantity, permissions: [] });
    return true;
  }
  function assetById(s, id) {
    return s.assets?.find(a => a.id === id) ?? null;
  }
  function grantAssetAccess(s, id, owner, recipient) {
    const a = assetById(s, id);
    if (!a || a.owner !== owner || !resolveEntity(s, recipient) || a.permissions.includes(recipient))return false;
    a.permissions.push(recipient);
    return true;
  }
  function revokeAssetAccess(s, id, owner, recipient) {
    const a = assetById(s, id);
    if (!a || a.owner !== owner || !a.permissions.includes(recipient))return false;
    a.permissions = a.permissions.filter(x => x !== recipient);
    return true;
  }
  function transferCustody(s, id, actor, recipient) {
    const a = assetById(s, id);
    if (!a || a.custodian !== actor || !resolveEntity(s, recipient) || (recipient !== a.owner && !a.permissions.includes(recipient)))return false;
    a.custodian = recipient;
    return true;
  }
  function transferTitle(s, id, owner, recipient) {
    const a = assetById(s, id);
    if (!a || a.owner !== owner || owner === recipient || !resolveEntity(s, recipient))return false;
    a.owner = recipient;
    return true;
  }
  function validAssets(s) {
    if (s.assets === undefined)return true;
    if (!Array.isArray(s.assets))return false;
    const ids = new Set();
    return s.assets.every(a => {
      if (!a || typeof a.id !== 'string' || !a.id || a.id.includes(':') || ids.has(a.id) || !['property', 'equipment', 'inventory'].includes(a.kind) || !resolveEntity(s, a.owner) || !resolveEntity(s, a.custodian) || !Number.isSafeInteger(a.quantity) || a.quantity < 1 || !Array.isArray(a.permissions) || new Set(a.permissions).size !== a.permissions.length || !a.permissions.every(p => resolveEntity(s, p)))return false;
      ids.add(a.id);
      return true;
    });
  }
  const api = {
    entityRef,
    resolveEntity,
    validIdentities,
    registerAsset,
    assetById,
    grantAssetAccess,
    revokeAssetAccess,
    transferCustody,
    transferTitle,
    validAssets
  };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerEntities = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
