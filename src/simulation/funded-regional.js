/* Explicit, conserved regional trade; the original prototype remains opt-in legacy. */
(function(root) {
  'use strict';
  const nat = n => Number.isSafeInteger(n) && n >= 0;
  const record = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const countMap = x => record(x) && Object.values(x).every(nat);
  const sum = x => Object.values(x).reduce((a,b)=>a+b,0);
  function createFundedRegionalMarket({planRegionalTrade, regionalTradeOffers, commodities, total}) {
    function validRegionalFunding(s) {
      if (s.regionalFunding === undefined) return true;
      const f = s.regionalFunding;
      if (!record(f) || !countMap(f.balances) || !countMap(f.openingBalances) || !nat(sum(f.openingBalances)) || !nat(f.day) || f.day > s.day ||
          !Array.isArray(f.offers) || !nat(sum(f.balances)) || sum(f.balances) !== s.externalBalance) return false;
      let ids;
      try { ids = regionalTradeOffers(s).map(o=>o.region); } catch { return false; }
      if (new Set(ids).size !== ids.length || Object.keys(f.balances).length !== ids.length ||
          Object.keys(f.openingBalances).length !== ids.length || !ids.every(id=>Object.hasOwn(f.balances,id) && Object.hasOwn(f.openingBalances,id)) || f.offers.length !== ids.length) return false;
      const seen = new Set();
      for (const o of f.offers) {
        if (!record(o) || !Object.hasOwn(f.balances,o.region) || seen.has(o.region) ||
            !countMap(o.supply) || !countMap(o.demand)) return false;
        seen.add(o.region);
      }
      return true;
    }

    function configureRegionalFunding(s, balances) {
      // Only explicit starting endowments. Never silently erase legacy external debt.
      if (s.day !== 0 || s.regionalFunding !== undefined || (s.externalBalance ?? 0) !== 0 ||
          (s.externalTrade?.length ?? 0) !== 0 || !countMap(balances) || !nat(sum(balances)) ||
          !nat(total(s) + sum(balances))) return false;
      let offers;
      try { offers = regionalTradeOffers(s); } catch { return false; }
      const ids = offers.map(o=>o.region);
      if (new Set(ids).size !== ids.length || Object.keys(balances).length !== ids.length ||
          !ids.every(id=>Object.hasOwn(balances,id))) return false;
      s.regionalFunding = { openingBalances:{...balances}, balances:{...balances}, day:s.day, offers };
      s.externalBalance = sum(balances);
      return true;
    }

    function settleRegionalTrade(s, {direction,business,key,quantity,price} = {}) {
      if (!s.regionalFunding || !validRegionalFunding(s) || !['import','export'].includes(direction) ||
          !Object.hasOwn(commodities,key) || !nat(quantity) || quantity===0 || !nat(price) || price===0 ||
          !nat(quantity*price) || !Array.isArray(s.enterprises) || (s.externalTrade != null && !Array.isArray(s.externalTrade))) return null;
      const b = s.enterprises.find(e=>e.id===business);
      if (!b || !record(b.inventory) || !Object.hasOwn(s.funds,b.account)) return null;
      const stock = b.inventory[key] ?? 0, cash=s.funds[b.account];
      const counter = direction==='import'?'purchases':'sales';
      if (![stock,cash,b[counter]??0].every(nat)) return null;
      const amount = Math.min(quantity,direction==='import'?Math.max(0,200-stock):stock);
      if (!amount) return null;
      const f=s.regionalFunding, offers=f.day===s.day?f.offers:regionalTradeOffers(s);
      const plan=planRegionalTrade(offers,f.balances,{direction,key,quantity:amount,price,buyerBudget:cash});
      if (!plan?.filled) return null;
      const nextCash=cash+plan.domesticDelta;
      const nextStock=stock+(direction==='import'?plan.filled:-plan.filled);
      const nextCounter=(b[counter]??0)+plan.total, nextExternal=sum(plan.balances);
      if (![nextCash,nextStock,nextCounter,nextExternal].every(nat) ||
          nextExternal-s.externalBalance !== -plan.domesticDelta) return null;
      const rows=plan.lots.map(l=>({day:s.day,type:direction==='import'?'import':key==='services'?'service-sale':'export',
        region:l.region,business:b.id,key,quantity:l.quantity,cost:l.cost}));
      // All validation completed. Publish capacity, money, inventory and log together.
      s.regionalFunding={...f,balances:plan.balances,day:s.day,offers:plan.offers};
      s.externalBalance=nextExternal;
      s.funds[b.account]=nextCash;
      b.inventory[key]=nextStock;
      b[counter]=nextCounter;
      (s.externalTrade??=[]).push(...rows);
      return {lots:plan.lots,filled:plan.filled,unfilled:quantity-plan.filled,total:plan.total};
    }
    // Aggregate consumers buy directly at the regional market boundary; no
    // named person, fictional inventory, or unfunded payment is created.
    function settleRegionalHouseholdImport(s, {district,key,quantity,price,budget} = {}) {
      if (!s.householdMarket || !s.regionalFunding || !validRegionalFunding(s) ||
          (!Array.isArray(s.cohorts)||!s.cohorts.some(c=>c.district===district)) || !Object.hasOwn(commodities,key) ||
          !nat(quantity) || !quantity || !nat(price) || !price || !nat(quantity*price) ||
          !nat(budget) || (s.externalTrade != null && !Array.isArray(s.externalTrade))) return null;
      const account='households:'+district,cash=s.funds[account],f=s.regionalFunding;
      if (!nat(cash)) return null;
      const plan=planRegionalTrade(f.day===s.day?f.offers:regionalTradeOffers(s),f.balances,
        {direction:'import',key,quantity,price,buyerBudget:Math.min(cash,budget)});
      if (!plan?.filled) return null;
      const nextExternal=sum(plan.balances),nextCash=cash-plan.total;
      if (![nextCash,nextExternal].every(nat) || nextExternal-s.externalBalance!==plan.total) return null;
      const rows=plan.lots.map(l=>({day:s.day,type:'household-import',region:l.region,district,key,quantity:l.quantity,cost:l.cost}));
      s.regionalFunding={...f,balances:plan.balances,day:s.day,offers:plan.offers};
      s.externalBalance=nextExternal;
      s.funds[account]=nextCash;
      (s.externalTrade??=[]).push(...rows);
      return {filled:plan.filled,total:plan.total};
    }
    // On load, reconstruct individual wallet balances from the original endowment
    // and named receipts. Do not repeatedly rescan long history per market order.
    function validFundedHistory(s) {
      if (!s.regionalFunding) return true;
      if (!validRegionalFunding(s)) return false;
      const ledger={...s.regionalFunding.openingBalances};
      for (const r of s.externalTrade ?? []) {
        if (!record(r) || !Object.hasOwn(ledger,r.region) || !['import','export','service-sale','household-import'].includes(r.type) ||
            !nat(r.day) || r.day>s.day || !nat(r.quantity) || !r.quantity || !nat(r.cost) || !r.cost ||
            r.cost%r.quantity!==0 || !Object.hasOwn(commodities,r.key)) return false;
        if (r.type==='household-import' && (!s.householdMarket || (!Array.isArray(s.cohorts)||!s.cohorts.some(c=>c.district===r.district)))) return false;
        ledger[r.region]+=['import','household-import'].includes(r.type)?r.cost:-r.cost;
        if (!nat(ledger[r.region])) return false;
      }
      return Object.keys(ledger).every(id=>ledger[id]===s.regionalFunding.balances[id]);
    }
    return {configureRegionalFunding,settleRegionalTrade,settleRegionalHouseholdImport,validRegionalFunding,validFundedHistory};
  }
  const api={createFundedRegionalMarket};
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  else root.BlackLedgerFundedRegional=api;
})(typeof globalThis!=='undefined'?globalThis:this);
