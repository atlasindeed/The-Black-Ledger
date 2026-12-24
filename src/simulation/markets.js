(function(root) {
  'use strict';
  function createMarkets({ commodities, recipes, initializeInventory }) {
    function tradeCommodity(s, seller, buyer, key, quantity, price = commodities[key]) {
      if (!seller || !buyer || seller === buyer || seller.account === buyer.account || !Object.hasOwn(commodities, key) || !Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(price) || price <= 0)return false;
      if (s.commodityTrades != null && !Array.isArray(s.commodityTrades))return false;
      if ([seller.inventory, buyer.inventory].some(x => x != null && (typeof x !== 'object' || Array.isArray(x))))return false;
      const cost = quantity * price, stock = seller.inventory?.[key] ?? 0, destination = buyer.inventory?.[key] ?? 0;
      const sellerFunds = s.funds[seller.account], buyerFunds = s.funds[buyer.account], sales = seller.sales ?? 0, purchases = buyer.purchases ?? 0;
      const nat = n => Number.isSafeInteger(n) && n >= 0;
 // Validate every affected balance and counter before initializing or mutating either business.
 if (![cost, stock, destination, sellerFunds, buyerFunds, sales, purchases].every(nat) || stock < quantity || buyerFunds < cost ||
      !nat(destination + quantity) || destination + quantity > 200 || !nat(sellerFunds + cost) || !nat(sales + cost) || !nat(purchases + cost))return false;
      initializeInventory(seller);
      initializeInventory(buyer);
      seller.inventory[key] -= quantity;
      buyer.inventory[key] = destination + quantity;
      s.funds[seller.account] = sellerFunds + cost;
      s.funds[buyer.account] = buyerFunds - cost;
      seller.sales = sales + cost;
      buyer.purchases = purchases + cost;
      s.commodityTrades??=[];
      s.commodityTrades.push({ day: s.day, seller: seller.id, buyer: buyer.id, key, quantity, price });
      return true;
    }
    function marketPrice(s, key) {
      return s.prices?.[key] ?? commodities[key];
    }
    function updatePrices(s, {householdDemand={}, regionalSupply={}} = {}) {
      s.prices??={};
      for (const [key, base] of Object.entries(commodities)) {
        const producers = s.enterprises.filter(b => recipes[b.id]?.outputs[key]);
        const demand = s.enterprises.reduce((n, b) => n + Math.max(0, (recipes[b.id]?.inputs[key] ?? 0) * 10 - (b.inventory?.[key] ?? 0)), 0) + (key === 'bread' ? s.people.length - 1: 0) + (householdDemand[key] ?? 0);
        const supply = producers.reduce((n, b) => n + (b.inventory?.[key] ?? 0), 0) + (regionalSupply[key] ?? 0);
        const externalDemand = ({ freight: 100, tools: 60, services: 120, flour: 30 })[key] ?? 0;
        const target = Math.max(Math.ceil(base * .8), Math.min(base * 3, Math.round(base * (demand + externalDemand + 20) / (supply + externalDemand + 20))));
        const previous = marketPrice(s, key);
        s.prices[key] = previous + Math.sign(target - previous);
      }
    }
    return { tradeCommodity, marketPrice, updatePrices };
  }
  const api = { createMarkets };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerMarkets = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
