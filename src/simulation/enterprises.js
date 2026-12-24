(function(root) {
  'use strict';
  function createEnterprises({ initializeInventory, recipes, actions }) {
    const enterpriseDefinitions = [
      ['borough-services', 'Borough Services', 0, ['watch', 'sweep', 'messenger']],
      ['dock-company', 'Blackwater Dock Company', 1, ['work']],
      ['rookery-shops', 'Rookery Shopkeepers', 2, ['sweep']],
      ['market-traders', 'Market Traders', 3, ['porter', 'clerk', 'sweep', 'messenger']],
      ['ironworks', 'Pinfold Ironworks', 4, ['work', 'factory', 'watch']],
      ['west-end-services', 'West End Services', 5, ['clerk', 'tutor', 'messenger']]
    ];
    function initializeEnterprises(s) {
      if (s.enterprises)return;
      s.enterprises = enterpriseDefinitions.map(([id, name, district, jobs]) => ({ id, name, district, jobs, account: 'business:' + id, wages: 0, revenue: 0 }));
      for (const b of s.enterprises) {
        const capital = Math.min(4000, s.funds.employers);
        s.funds.employers -= capital;
        s.funds[b.account] = capital;
        initializeInventory(b);
        for (const [k, v] of Object.entries(recipes[b.id]?.inputs ?? {}))b.inventory[k] = v * 20;
      }
    }
    function employerFor(s, p, key) {
      return s.enterprises?.find(b => b.district === p.place && b.jobs.includes(key));
    }
    function wageAccount(s, p, key) {
      return employerFor(s, p, key)?.account ?? 'employers';
    }
    function distributeCommerce(s) {
      initializeEnterprises(s);
      for (const b of [...s.enterprises].sort((a, b) => s.funds[a.account] - s.funds[b.account])) {
        const amount = Math.min(s.funds.employers, Math.max(0, 4000 - s.funds[b.account]), s.day <= 30 ? 4000: 0);
        s.funds.employers -= amount;
        s.funds[b.account] += amount;
        b.revenue += amount;
        if (amount)s.ledger.push({ day: s.day, person: b.name, account: b.account, amount: - amount });
      }
    }
    function operatingCosts(s) {
      for (const b of s.enterprises) {
        const due = 6 + Math.floor((b.shifts ?? 0) - (b.lastShifts ?? 0));
        b.lastShifts = b.shifts ?? 0;
        const paid = Math.min(due, s.funds[b.account]);
        s.funds[b.account] -= paid;
        s.funds.market += paid;
        b.expenses = (b.expenses ?? 0) + paid;
        b.unpaidExpenses = (b.unpaidExpenses ?? 0) + due - paid;
      }
    }
    function enterpriseResults(b) {
      return {
        sales: b.sales ?? 0,
        purchases: b.purchases ?? 0,
        wages: b.wages ?? 0,
        expenses: b.expenses ?? 0,
        support: b.revenue ?? 0,
        operatingCashFlow: (b.sales ?? 0) - (b.purchases ?? 0) - (b.wages ?? 0) - (b.expenses ?? 0)
      };
    }
    function assessEnterprises(s) {
      for (const b of s.enterprises) {
        const reserve = s.funds[b.account];
        const payroll = Math.max(...b.jobs.map(k => actions[k].pay ?? 0));
        const prior = b.status ?? 'trading';
        b.distressDays = reserve < payroll * 3 ? (b.distressDays ?? 0) + 1: 0;
        b.status = b.distressDays >= 14 ? 'suspended': b.distressDays >= 3 ? 'distressed': 'trading';
        if (prior !== b.status)s.events.push({ day: s.day, text: b.name + ' is now ' + b.status + '.' });
      }
    }
    return {
      initializeEnterprises,
      employerFor,
      wageAccount,
      distributeCommerce,
      operatingCosts,
      enterpriseResults,
      assessEnterprises
    };
  }
  const api = { createEnterprises };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerEnterprises = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
