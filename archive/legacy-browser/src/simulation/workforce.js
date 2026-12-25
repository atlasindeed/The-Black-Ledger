(function(root) {
  'use strict';
  function createWorkforce({ districts, produce }) {
    function configureCohort(s, { district, population, labor, housing }) {
      if (!Number.isInteger(district) || district < 0 || district >= districts.length || ![population, labor, housing].every(n => Number.isSafeInteger(n) && n >= 0) || labor > population)return false;
      const old = s.cohorts?.find(c => c.district === district);
      if (old && labor < aggregateEmployment(s, district))return false;
      if (!old) {
        (s.cohorts??=[]).push({ district, population, labor, housing, income: 0, consumption: 0 });
        s.funds['households:' + district] = 0;
      }else Object.assign(old, { population, labor, housing });
      return true;
    }
    function aggregateEmployment(s, district) {
      return (s.staffing ?? []).filter(x => x.district === district).reduce((n, x) => n + x.workers, 0);
    }
    function setStaffing(s, { enterprise, district, workers, wage }) {
      const b = s.enterprises?.find(x => x.id === enterprise), c = s.cohorts?.find(x => x.district === district);
      if (!b || !c || b.district !== district || !Number.isSafeInteger(workers) || workers < 0 || !Number.isSafeInteger(wage) || wage < 1 || !Number.isSafeInteger(workers * wage))return false;
      const old = s.staffing?.find(x => x.enterprise === enterprise);
      if (aggregateEmployment(s, district) - (old?.workers ?? 0) + workers > c.labor)return false;
      if (old)Object.assign(old, { workers, wage }); else(s.staffing??=[]).push({ enterprise, district, workers, wage, paidWorkers: 0 });
      return true;
    }
// One recipe batch per available paid worker per day, bounded by inventory.
function produceWorkforce(s) {
      let batches = 0;
      for (const x of s.staffing ?? []) {
        if (x.lastProductionDay === s.day)continue;
        x.lastProductionDay = s.day;
        const b = s.enterprises.find(e => e.id === x.enterprise);
        if (!b)continue;
        const reserved = (s.projects ?? []).filter(p => p.contractor === 'enterprise:' + b.id && p.status === 'building' && p.dueDay > s.day).reduce((n, p) => n + (p.stages[p.stage].workers ?? 0), 0);
        const available = Math.max(0, Math.min(x.workers, x.paidWorkers) - reserved);
        for (let i = 0; i < available; i++) {
          if (!produce(b))break;
          batches++;
          b.shifts++;
        }
      }
      return batches;
    }
    function settleCohorts(s) {
      for (const c of s.cohorts ?? []) {
        const account = 'households:' + c.district;
        c.income = 0;
        c.consumption = 0;
        for (const x of s.staffing ?? []) {
          if (x.district !== c.district)continue;
          const b = s.enterprises.find(b => b.id === x.enterprise);
          const paid = Math.min(x.workers, Math.floor(s.funds[b.account] / x.wage));
          const amount = paid * x.wage;
          s.funds[b.account] -= amount;
          s.funds[account] += amount;
          b.wages += amount;
          x.paidWorkers = paid;
          c.income += amount;
        }
        // The funded commodity profile settles actual purchases in marketDay.
        if (s.householdMarket) continue;
        const spend = Math.min(s.funds[account], Math.floor(c.income * 0.8));
        s.funds[account] -= spend;
        s.funds.market += spend;
        c.consumption = spend;
      }
    }
    function cohortMetrics(s, district) {
      const c = s.cohorts?.find(x => x.district === district);
      if (!c)return null;
      const employed = aggregateEmployment(s, district);
      return {
        ...c,
        employed,
        unemployed: c.labor - employed,
        housingShortfall: Math.max(0, c.population - c.housing),
        savings: s.funds['households:' + district]
      };
    }
    function validCohorts(s) {
      if (!Array.isArray(s.cohorts ?? []) || !Array.isArray(s.staffing ?? []))return false;
      const ids = new Set(), jobs = new Set(), nat = n => Number.isSafeInteger(n) && n >= 0;
      for (const c of s.cohorts ?? []) {
        if (!c || !nat(c.district) || c.district >= districts.length || ids.has(c.district) || ![c.population, c.labor, c.housing, c.income, c.consumption, s.funds['households:' + c.district]].every(nat) || c.labor > c.population || aggregateEmployment(s, c.district) > c.labor)return false;
        ids.add(c.district);
      }
      for (const x of s.staffing ?? []) {
        if (!x || jobs.has(x.enterprise) || !ids.has(x.district) || !s.enterprises?.some(b => b.id === x.enterprise && b.district === x.district) || !nat(x.workers) || !nat(x.wage) || x.wage === 0 || !nat(x.workers * x.wage) || !nat(x.paidWorkers))return false;
        jobs.add(x.enterprise);
      }
      return true;
    }
    return { configureCohort, aggregateEmployment, setStaffing, produceWorkforce, settleCohorts, cohortMetrics, validCohorts };
  }
  const api = { createWorkforce };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerWorkforce = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
