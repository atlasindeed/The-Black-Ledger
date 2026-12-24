(function(root) {
  'use strict';
  function createLaw({ commodities }) {
// Jurisdictional rules are dated, commodity-specific and independent of ownership.
const lawStatuses = ['legal', 'licensed', 'restricted', 'prohibited'];
    function validLaw(l) {
      return !!l && typeof l.id === 'string' && !!l.id && typeof l.jurisdiction === 'string' && !!l.jurisdiction && Object.hasOwn(commodities, l.commodity) && ['sale', 'import', 'export', 'possession'].includes(l.activity) && lawStatuses.includes(l.status) && Number.isSafeInteger(l.effectiveDay) && l.effectiveDay >= 0 && Number.isSafeInteger(l.duty) && l.duty >= 0;
    }
    function enactLaw(s, l) {
      if (!validLaw(l) || (s.laws ?? []).some(x => x.id === l.id || x.jurisdiction === l.jurisdiction && x.commodity === l.commodity && x.activity === l.activity && x.effectiveDay === l.effectiveDay))return false;
      (s.laws??=[]).push({ ...l });
      return true;
    }
    function commodityLaw(s, jurisdiction, commodity, activity, day = s.day) {
      if (!Object.hasOwn(commodities, commodity) || !['sale', 'import', 'export', 'possession'].includes(activity))return null;
      const rule = (s.laws ?? []).filter(l => l.jurisdiction === jurisdiction && l.commodity === commodity && l.activity === activity && l.effectiveDay <= day).sort((a, b) => b.effectiveDay - a.effectiveDay)[0];
      return rule ? { ...rule }: { jurisdiction, commodity, activity, status: 'legal', duty: 0, effectiveDay: 0 };
    }
    function validLaws(s) {
      const seen = new Set(), slots = new Set();
      if (!Array.isArray(s.laws ?? []))return false;
      for (const l of s.laws ?? []) {
        if (!validLaw(l) || seen.has(l.id))return false;
        const k = JSON.stringify([l.jurisdiction, l.commodity, l.activity, l.effectiveDay]);
        if (slots.has(k))return false;
        seen.add(l.id);
        slots.add(k);
      }
      return true;
    }
    return { enactLaw, commodityLaw, validLaws };
  }
  const api = { createLaw };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerLaw = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
