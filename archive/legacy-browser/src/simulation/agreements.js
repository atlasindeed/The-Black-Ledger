/* Contractual agreements and atomic acceptance. */
(function(root) {
  'use strict';
  function createAgreements({ resolveEntity, assetById, moveMoney, createObligation, transferTitle, transferCustody, grantAssetAccess }) {
// Offers are immutable proposals; acceptance applies all terms or none.
function validTerms(s, terms, parties) {
      return Array.isArray(terms) && terms.length > 0 && terms.every(t => t && parties.includes(t.from) && parties.includes(t.to) && t.from !== t.to && (t.kind === 'cash' ? Number.isSafeInteger(t.amount) && t.amount > 0: t.kind === 'debt' ? Number.isSafeInteger(t.amount) && t.amount > 0 && Number.isSafeInteger(t.dueDay) && t.dueDay >= 0: ['title', 'custody', 'access'].includes(t.kind) && typeof t.asset === 'string' && !!assetById(s, t.asset)));
    }
    function proposeAgreement(s, { id, from, to, terms, expires, parent = null }) {
      if (typeof id !== 'string' || !id || s.agreements?.some(a => a.id === id) || from === to || !resolveEntity(s, from) || !resolveEntity(s, to) || !Number.isSafeInteger(expires) || expires < s.day || !validTerms(s, terms, [from, to]))return false;
      if (parent !== null) {
        const p = s.agreements?.find(a => a.id === parent);
        if (!p || p.status !== 'open' || p.expires < s.day || p.to !== from || p.from !== to)return false;
        p.status = 'countered';
      }
      (s.agreements??=[]).push({ id, from, to, terms: JSON.parse(JSON.stringify(terms)), expires, parent, status: 'open', day: s.day });
      return true;
    }
    function respondAgreement(s, id, actor, accept) {
      const a = s.agreements?.find(a => a.id === id);
      if (!a || a.status !== 'open' || a.to !== actor || a.expires < s.day || typeof accept !== 'boolean')return false;
      if (!accept) {
        a.status = 'rejected';
        return true;
      }
      const trial = JSON.parse(JSON.stringify(s));
      for (const [i, t] of a.terms.entries()) {
        let ok = false;
        if (t.kind === 'cash')ok = moveMoney(trial, t.from, t.to, t.amount);
        if (t.kind === 'debt')ok = createObligation(trial, { id: 'agreement:' + id + ':' + i, debtor: t.from, creditor: t.to, amount: t.amount, dueDay: t.dueDay });
        if (t.kind === 'title')ok = transferTitle(trial, t.asset, t.from, t.to);
        if (t.kind === 'custody')ok = transferCustody(trial, t.asset, t.from, t.to);
        if (t.kind === 'access')ok = grantAssetAccess(trial, t.asset, t.from, t.to);
        if (!ok)return false;
      }
      trial.agreements.find(x => x.id === id).status = 'accepted';
      Object.assign(s, trial);
      return true;
    }
    function expireAgreements(s) {
      for (const a of s.agreements ?? [])if (a.status === 'open' && a.expires < s.day)a.status = 'expired';
    }
    function validAgreements(s) {
      if (s.agreements === undefined)return true;
      if (!Array.isArray(s.agreements))return false;
      const ids = new Set();
      return s.agreements.every(a => {
        if (!a || typeof a.id !== 'string' || !a.id || ids.has(a.id) || !resolveEntity(s, a.from) || !resolveEntity(s, a.to) || a.from === a.to || !validTerms(s, a.terms, [a.from, a.to]) || !Number.isSafeInteger(a.expires) || !Number.isSafeInteger(a.day) || a.day < 0 || a.expires < a.day || !['open', 'accepted', 'rejected', 'countered', 'expired'].includes(a.status))return false;
        ids.add(a.id);
        return true;
      });
    }
    return { validTerms, proposeAgreement, respondAgreement, expireAgreements, validAgreements };
  }
  const api = { createAgreements };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerAgreements = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
