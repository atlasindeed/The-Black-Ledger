/* Pure funded counterparty allocator. Not connected to marketDay or default balances. */
(function(root) {
  'use strict';
  const nat = n => Number.isSafeInteger(n) && n >= 0;
  const positive = n => nat(n) && n > 0;
  function planRegionalTrade(offers, balances, request) {
    if (!Array.isArray(offers) || !balances || typeof balances !== 'object' || Array.isArray(balances) || !request)return null;
    const { direction, key, quantity, price, buyerBudget } = request;
    if (!['import', 'export'].includes(direction) || typeof key !== 'string' || !key || !positive(quantity) || !positive(price) ||
    !nat(quantity * price) || (direction === 'import' && !nat(buyerBudget)))return null;
    const ids = new Set();
    for (const offer of offers) {
      if (!offer || typeof offer.region !== 'string' || !offer.region || ids.has(offer.region) ||
      !Object.hasOwn(balances, offer.region) || !nat(balances[offer.region]) ||
      !offer.supply || !offer.demand || typeof offer.supply !== 'object' || typeof offer.demand !== 'object' ||
      Array.isArray(offer.supply) || Array.isArray(offer.demand) ||
      !Object.values(offer.supply).every(nat) || !Object.values(offer.demand).every(nat))return null;
      ids.add(offer.region);
    }
    if (Object.keys(balances).some(id => !ids.has(id)))return null;
 // A bounded plan uses the provided order. Caller can choose a disclosed ordering
 // policy later; no hidden price preference or regional endowment is invented.
 const nextOffers = offers.map(offer => ({ ...offer, supply: { ...offer.supply }, demand: { ...offer.demand } }));
    const nextBalances = { ...balances }, lots = [];
    let remaining = quantity, total = 0, buyerRemaining = direction === 'import' ? buyerBudget: null;
    for (const offer of nextOffers) {
      if (remaining === 0)break;
      const inventory = direction === 'import' ? offer.supply: offer.demand;
      const available = Object.hasOwn(inventory, key) ? inventory[key]: 0;
      if (available === 0)continue;
      const wallet = nextBalances[offer.region];
      const affordable = direction === 'export' ? Math.floor(wallet / price): Math.min(Math.floor(buyerRemaining / price), Math.floor((Number.MAX_SAFE_INTEGER - wallet) / price));
      const units = Math.min(remaining, available, affordable);
      if (!units)continue;
      const cost = units * price;
      inventory[key] -= units;
      if (direction === 'export')nextBalances[offer.region] -= cost;
      else{
        nextBalances[offer.region] += cost;
        buyerRemaining -= cost;
      }
      lots.push({ region: offer.region, direction, key, quantity: units, price, cost });
      remaining -= units;
      total += cost;
    }
    return {
      lots,
      filled: quantity - remaining,
      unfilled: remaining,
      total,
      domesticDelta: direction === 'export' ? total: - total,
      offers: nextOffers,
      balances: nextBalances,
      buyerRemaining
    };
  }
  const api = { planRegionalTrade };
  if (typeof module !== 'undefined' && module.exports)module.exports = api;
  else root.BlackLedgerRegionalBudget = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
