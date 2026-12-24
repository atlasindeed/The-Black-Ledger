/* Transport, delivered trade and procurement. */
(function(root) {
  'use strict';
  function createTransport({ facilityById, campaignFinished, districts, facilityAvailable, useFacility, wallet, commodities, resolveEntity, tradeCommodity, marketPrice, recipes }) {
    function registerTransportLink(s, { id, facility, from, to, fee, days = 1 }) {
      if (typeof id !== 'string' || !id || !facilityById(s, facility) || ![from, to].every(d => Number.isInteger(d) && d >= 0 && d < districts.length) || from === to || !Number.isSafeInteger(fee) || fee < 0 || !Number.isSafeInteger(days) || days < 1 || s.transportLinks?.some(l => l.id === id))return false;
      (s.transportLinks??=[]).push({ id, facility, from, to, fee, days });
      return true;
    }
    function transportOptions(s, from, to, units = 1) {
      if (!Number.isSafeInteger(units) || units < 1)return [];
      return (s.transportLinks ?? []).filter(l => (l.from === from && l.to === to || l.to === from && l.from === to) && facilityAvailable(s, l.facility) >= units && Number.isSafeInteger(l.fee * units)).map(l => ({ ...l, cost: l.fee * units })).sort((a, b) => a.cost - b.cost || a.days - b.days || a.id.localeCompare(b.id));
    }
    function purchaseTransport(s, id, actor, units = 1) {
      if (actor === "person:player" && campaignFinished?.(s)) return false;
      const l = s.transportLinks?.find(l => l.id === id);
      return !!l && useFacility(s, l.facility, actor, units, l.fee);
    }
// Bounded simple-path search across the canonical district network.
function planTransport(s, from, to, units = 1) {
      if (![from, to].every(d => Number.isInteger(d) && d >= 0 && d < districts.length) || !Number.isSafeInteger(units) || units < 1)return null;
      let best = null;
      function visit(at, seen, links, cost, days, usage) {
        if (at === to) {
          const candidate = { from, to, units, links, cost, days };
          if (!best || cost < best.cost || cost === best.cost && days < best.days)best = candidate;
          return;
        }
        for (const l of s.transportLinks ?? []) {
          const next = l.from === at ? l.to: l.to === at ? l.from: - 1;
          if (next < 0 || seen.has(next))continue;
          const used = (usage[l.facility] ?? 0) + units, price = cost + l.fee * units, time = days + l.days;
          if (!Number.isSafeInteger(price) || !Number.isSafeInteger(time) || used > facilityAvailable(s, l.facility) || best && price > best.cost)continue;
          visit(next, new Set([...seen, next]), [...links, l.id], price, time, { ...usage, [l.facility]: used });
        }
      }
      visit(from, new Set([from]), [], 0, 0, {});
      return best;
    }
// Transport settlement only mutates wallets, enterprise inventory, facility counters,
// and append-only settlement/trade logs. Keep unrelated history out of the trial copy.
// Do not publish any mutations or log rows until every leg has succeeded.
const transportTrialFields = ['people', 'funds', 'enterprises', 'facilities'];
    const transportTrialLogs = ['settlements', 'commodityTrades'];
    function transportTrial(s) {
      const trial = { ...s };
      for (const k of transportTrialFields)if (Object.hasOwn(s, k))trial[k] = JSON.parse(JSON.stringify(s[k]));
      for (const k of transportTrialLogs)if (Array.isArray(s[k]))trial[k] = [];
      return trial;
    }
    function commitTransportTrial(s, trial) {
      for (const k of transportTrialLogs)if (Array.isArray(s[k])) {
        for (const row of trial[k])s[k].push(row);
        trial[k] = s[k];
      }
      Object.assign(s, trial);
    }
    function purchaseJourney(s, actor, from, to, units = 1) {
      if (actor === "person:player" && campaignFinished?.(s)) return null;
      if (!wallet(s, actor))return null;
      const plan = planTransport(s, from, to, units);
      if (!plan)return null;
      const trial = transportTrial(s);
      for (const id of plan.links)if (!purchaseTransport(trial, id, actor, units))return null;
      commitTransportTrial(s, trial);
      return plan;
    }
// Delivered trade settles inventory, purchase and transport together or not at all.
function deliveredQuote(s, seller, buyer, key, quantity, price = commodities[key]) {
      const a = resolveEntity(s, seller), b = resolveEntity(s, buyer);
      if (typeof seller !== 'string' || typeof buyer !== 'string' || !seller.startsWith('enterprise:') || !buyer.startsWith('enterprise:') || !a || !b || a === b || !Object.hasOwn(commodities, key) || !Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger(price) || price < 1)return null;
      const route = planTransport(s, a.district, b.district, quantity), goods = quantity * price;
      if (!route || !Number.isSafeInteger(goods + route.cost))return null;
      return { goods, freight: route.cost, total: goods + route.cost, route };
    }
    function tradeDelivered(s, seller, buyer, key, quantity, price = commodities[key]) {
      const quote = deliveredQuote(s, seller, buyer, key, quantity, price);
      if (!quote)return null;
      const trial = transportTrial(s), a = resolveEntity(trial, seller), b = resolveEntity(trial, buyer);
      if (!tradeCommodity(trial, a, b, key, quantity, price))return null;
      for (const id of quote.route.links)if (!purchaseTransport(trial, id, buyer, quantity))return null;
      const record = trial.commodityTrades.at( - 1);
      record.freight = quote.freight;
      record.route = quote.route.links;
      commitTransportTrial(s, trial);
      return quote;
    }
// Buy bounded lots at the lowest feasible delivered unit cost.
function procureInputs(s, buyerId, key, need) {
      if (!Number.isSafeInteger(need) || need < 1 || !Object.hasOwn(commodities, key))return 0;
      let bought = 0;
      while (bought < need) {
        const b = s.enterprises.find(e => e.id === buyerId);
        if (!b)break;
        const price = marketPrice(s, key), options = [];
        for (const a of s.enterprises) {
          if (a.id === buyerId || !recipes[a.id]?.outputs[key])continue;
          const max = Math.min(need - bought, a.inventory?.[key] ?? 0, 200 - (b.inventory?.[key] ?? 0), Math.floor(s.funds[b.account] / price));
          for (let q = max; q > 0; q--) {
            const quote = deliveredQuote(s, 'enterprise:' + a.id, 'enterprise:' + b.id, key, q, price);
            if (quote && quote.total <= s.funds[b.account]) {
              options.push({ id: a.id, q, quote });
              break;
            }
          }
        }
        options.sort((a, b) => a.quote.total / a.q - b.quote.total / b.q || b.q - a.q || a.id.localeCompare(b.id));
        const choice = options[0];
        if (!choice || !tradeDelivered(s, 'enterprise:' + choice.id, 'enterprise:' + buyerId, key, choice.q, price))break;
        bought += choice.q;
      }
      return bought;
    }
    function validTransport(s) {
      if (!Array.isArray(s.transportLinks ?? []))return false;
      const ids = new Set();
      for (const l of s.transportLinks ?? []) {
        if (!l || typeof l.id !== 'string' || !l.id || ids.has(l.id) || !facilityById(s, l.facility) || ![l.from, l.to].every(d => Number.isInteger(d) && d >= 0 && d < districts.length) || l.from === l.to || !Number.isSafeInteger(l.fee) || l.fee < 0 || !Number.isSafeInteger(l.days) || l.days < 1)return false;
        ids.add(l.id);
      }
      return true;
    }
    return {
      registerTransportLink,
      transportOptions,
      purchaseTransport,
      planTransport,
      purchaseJourney,
      deliveredQuote,
      tradeDelivered,
      procureInputs,
      validTransport
    };
  }
  const api = { createTransport };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerTransport = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
