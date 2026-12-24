(function(root) {
  'use strict';
  function createPopulation({ resolveEntity, districts }) {
// Calendar uses fixed 365-day years; dates are alternate-history labels.
function campaignEnd(s) {
      return s.campaignEndDay ?? 73000;
    }
    function campaignFinished(s) {
      return s.day >= campaignEnd(s);
    }
    function personAge(s, ref) {
      const p = resolveEntity(s, ref);
      return p && ref.startsWith('person:') ? Math.floor((s.day - (p.birthDay ?? - 25 * 365)) / 365): null;
    }
    function ancestors(s, ref) {
      const seen = new Set(), pending = [ref];
      while (pending.length) {
        const child = pending.pop();
        for (const e of s.kinship ?? [])if (e.child === child && !seen.has(e.parent)) {
          seen.add(e.parent);
          pending.push(e.parent);
        }
      }
      return [...seen];
    }
    function linkParent(s, parent, child, kind) {
      const p = resolveEntity(s, parent), c = resolveEntity(s, child);
      if (!p || !c || !parent.startsWith('person:') || !child.startsWith('person:') || parent === child || !['biological', 'adoptive'].includes(kind) || personAge(s, parent) < 18 || personAge(s, parent) - personAge(s, child) < 16 || ancestors(s, parent).includes(child) || s.kinship?.some(e => e.parent === parent && e.child === child))return false;
      (s.kinship??=[]).push({ parent, child, kind, day: s.day });
      return true;
    }
    function marry(s, a, b, consentA, consentB) {
      if (consentA !== true || consentB !== true || a === b || !a.startsWith('person:') || !b.startsWith('person:') || !resolveEntity(s, a) || !resolveEntity(s, b) || personAge(s, a) < 18 || personAge(s, b) < 18 || ancestors(s, a).includes(b) || ancestors(s, b).includes(a) || ancestors(s, a).some(x => ancestors(s, b).includes(x)) || s.marriages?.some(m => m.endDay === null && [m.a, m.b].some(x => x === a || x === b)))return false;
      (s.marriages??=[]).push({ a, b, day: s.day, endDay: null });
      return true;
    }
    function descendants(s, ref) {
      return s.people.filter(p => ancestors(s, 'person:' + p.id).includes(ref)).map(p => 'person:' + p.id);
    }
    function validFamily(s) {
      if (!Number.isSafeInteger(campaignEnd(s)) || campaignEnd(s) < 1 || s.day > campaignEnd(s) || !Array.isArray(s.kinship ?? []) || !Array.isArray(s.marriages ?? []))return false;
      if (!s.people.every(p => p.birthDay === undefined || Number.isSafeInteger(p.birthDay) && p.birthDay <= s.day))return false;
      const pairs = new Set();
      for (const e of s.kinship ?? []) {
        if (!e || !e.parent?.startsWith('person:') || !e.child?.startsWith('person:') || !resolveEntity(s, e.parent) || !resolveEntity(s, e.child) || !['biological', 'adoptive'].includes(e.kind) || pairs.has(e.parent + '|' + e.child) || ancestors(s, e.parent).includes(e.parent) || !Number.isSafeInteger(e.day) || e.day < 0 || e.day > s.day)return false;
        pairs.add(e.parent + '|' + e.child);
      }
      const married = new Set();
      for (const m of s.marriages ?? []) {
        if (!m || !m.a?.startsWith('person:') || !m.b?.startsWith('person:') || !resolveEntity(s, m.a) || !resolveEntity(s, m.b) || m.a === m.b || !Number.isSafeInteger(m.day) || m.day < 0 || m.day > s.day)return false;
        if (m.endDay === null) {
          if (married.has(m.a) || married.has(m.b))return false;
          married.add(m.a);
          married.add(m.b);
        }else if (!Number.isSafeInteger(m.endDay) || m.endDay < m.day || m.endDay > s.day)return false;
      }
      return true;
    }
// Named cast is bounded independently of aggregate workforce.
function isDetailedPerson(p) {
      return !!p && p.tier !== 'background' && p.tier !== 'archive';
    }
    function activeCast(s) {
      return s.people.filter(isDetailedPerson);
    }
    function backgroundCast(s) {
      return s.people.filter(p => p.tier === 'background');
    }
    function addBackgroundPerson(s, { name, birthDay, place }) {
      if (typeof name !== 'string' || !name.trim() || name.length > 60 || !Number.isSafeInteger(birthDay) || birthDay > s.day || !Number.isInteger(place) || place < 0 || place >= districts.length || backgroundCast(s).length >= 300)return null;
      let n = s.nextPersonId ?? 1;
      while (resolveEntity(s, 'person:generated-' + n))n++;
      s.nextPersonId = n + 1;
      const p = {
        id: 'generated-' + n,
        name: name.trim(),
        birthDay,
        place,
        home: place,
        cash: 0,
        energy: 100,
        contacts: 0,
        tier: 'background',
        personality: 'cautious'
      };
      s.people.push(p);
      return 'person:' + p.id;
    }
    function promotePerson(s, ref, replace = null) {
      const p = resolveEntity(s, ref);
      if (!p || !ref.startsWith('person:') || p.tier !== 'background' || personAge(s, ref) < 18)return false;
      if (activeCast(s).length >= 50) {
        const q = resolveEntity(s, replace);
        if (!q || !replace.startsWith('person:') || q.id === 'player' || q.tier === 'background' || q.tier === 'archive')return false;
        q.tier = 'background';
      }
      p.tier = 'active';
      return true;
    }
    function validCast(s) {
      return activeCast(s).length <= 50 && backgroundCast(s).length <= 300 && s.people.every(p => p.tier === undefined || ['active', 'background', 'archive'].includes(p.tier)) && (s.nextPersonId === undefined || Number.isSafeInteger(s.nextPersonId) && s.nextPersonId > 0);
    }
    return {
      campaignEnd,
      campaignFinished,
      personAge,
      ancestors,
      linkParent,
      marry,
      descendants,
      validFamily,
      isDetailedPerson,
      activeCast,
      backgroundCast,
      addBackgroundPerson,
      promotePerson,
      validCast
    };
  }
  const api = { createPopulation };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerPopulation = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
