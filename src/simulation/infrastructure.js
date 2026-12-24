/* Infrastructure, maintenance and capital projects. */
(function(root) {
  'use strict';
  function createInfrastructure({ assetById, resolveEntity, moveMoney, wallet, commodities }) {
    function registerFacility(s, { id, asset, kind, capacity, upkeep = 0 }) {
      const a = assetById(s, asset);
      if (typeof id !== 'string' || !id || !a || a.kind !== 'property' || typeof kind !== 'string' || !kind || !Number.isSafeInteger(capacity) || capacity < 1 || !Number.isSafeInteger(upkeep) || upkeep < 0 || s.facilities?.some(f => f.id === id || f.asset === asset))return false;
      (s.facilities??=[]).push({ id, asset, kind, capacity, upkeep, condition: 100, used: 0, period: Math.floor(s.day / 30), unpaid: 0 });
      return true;
    }
    function facilityById(s, id) {
      return s.facilities?.find(f => f.id === id) ?? null;
    }
    function facilityAvailable(s, id) {
      const f = facilityById(s, id);
      if (!f)return 0;
      const used = f.period === Math.floor(s.day / 30) ? f.used: 0;
      return Math.max(0, Math.floor(f.capacity * f.condition / 100) - used);
    }
    function useFacility(s, id, actor, units, fee = 0) {
      const f = facilityById(s, id), a = f && assetById(s, f.asset);
      if (!a || !resolveEntity(s, actor) || !Number.isSafeInteger(units) || units < 1 || units > facilityAvailable(s, id) || !Number.isSafeInteger(fee) || fee < 0 || !Number.isSafeInteger(units * fee))return false;
      if (fee && actor !== a.owner && !moveMoney(s, actor, a.owner, units * fee))return false;
      const period = Math.floor(s.day / 30);
      if (f.period !== period) {
        f.period = period;
        f.used = 0;
      }
      f.used += units;
      return true;
    }
// Maintenance is paid to a real service provider; missed upkeep reduces capacity.
function setFacilityMaintenance(s, id, provider) {
      const f = facilityById(s, id), a = f && assetById(s, f.asset);
      if (!a || !wallet(s, provider) || provider === a.owner)return false;
      f.maintenanceProvider = provider;
      return true;
    }
    function settleFacilityMaintenance(s) {
      const period = Math.floor(s.day / 30);
      if (period < 1)return;
      for (const f of s.facilities ?? []) {
        if (!f.maintenanceProvider || f.lastMaintenancePeriod === period)continue;
        const a = assetById(s, f.asset);
        const paid = f.upkeep === 0 || moveMoney(s, a.owner, f.maintenanceProvider, f.upkeep);
        f.lastMaintenancePeriod = period;
        if (paid) {
          f.condition = Math.min(100, f.condition + 5);
          f.unpaid = 0;
        }else{
          f.condition = Math.max(0, f.condition - 10);
          f.unpaid++;
        }
      }
    }
    function validFacilities(s) {
      if (!Array.isArray(s.facilities ?? []))return false;
      const ids = new Set(), assets = new Set(), nat = n => Number.isSafeInteger(n) && n >= 0;
      for (const f of s.facilities ?? []) {
        if (!f || typeof f.id !== 'string' || !f.id || ids.has(f.id) || assets.has(f.asset) || assetById(s, f.asset)?.kind !== 'property' || typeof f.kind !== 'string' || !f.kind || ![f.capacity, f.upkeep, f.condition, f.used, f.period, f.unpaid].every(nat) || f.capacity < 1 || f.condition > 100 || f.used > f.capacity || f.period > Math.floor(s.day / 30) || (f.maintenanceProvider !== undefined && !wallet(s, f.maintenanceProvider)) || (f.lastMaintenancePeriod !== undefined && (!nat(f.lastMaintenancePeriod) || f.lastMaintenancePeriod > Math.floor(s.day / 30))))return false;
        ids.add(f.id);
        assets.add(f.asset);
      }
      return true;
    }
    function validStageResources(x) {
      return (x.materials === undefined || x.materials && typeof x.materials === 'object' && !Array.isArray(x.materials) && Object.entries(x.materials).every(([k, v]) => Object.hasOwn(commodities, k) && Number.isSafeInteger(v) && v > 0)) && (x.workers === undefined || Number.isSafeInteger(x.workers) && x.workers >= 0);
    }
    function projectResourcesReady(s, p, x) {
      const b = resolveEntity(s, p.contractor), materials = Object.entries(x.materials ?? {});
      if (!materials.length && !x.workers)return true;
      if (!p.contractor.startsWith('enterprise:') || !b)return false;
      const allocated = (s.projects ?? []).filter(q => q !== p && q.contractor === p.contractor && q.status === 'building' && q.dueDay > s.day).reduce((n, q) => n + (q.stages[q.stage].workers ?? 0), 0);
      const staff = s.staffing?.find(q => q.enterprise === b.id);
      return materials.every(([k, v]) => (b.inventory?.[k] ?? 0) >= v) && (!x.workers || allocated + x.workers <= (staff?.paidWorkers ?? 0));
    }
    function consumeProjectMaterials(s, p, x) {
      const b = resolveEntity(s, p.contractor);
      for (const [k, v] of Object.entries(x.materials ?? {})) {
        b.inventory[k] -= v;
        (b.consumption??={})[k] = (b.consumption[k] ?? 0) + v;
      }
    }
// Capital projects use existing property, counterparties and conserved payments.
function validProjectFacility(s, asset, f) {
      return f == null || typeof f.id === 'string' && !!f.id && typeof f.kind === 'string' && !!f.kind && Number.isSafeInteger(f.capacity) && f.capacity > 0 && Number.isSafeInteger(f.upkeep ?? 0) && (f.upkeep ?? 0) >= 0 && !s.facilities?.some(x => x.id === f.id || x.asset === asset);
    }
    function startProject(s, { id, asset, sponsor, contractor, name, stages, facility = null }) {
      const a = assetById(s, asset);
      if (typeof id !== 'string' || !id || typeof name !== 'string' || !name || a?.kind !== 'property' || a.owner !== sponsor || !wallet(s, sponsor) || !wallet(s, contractor) || sponsor === contractor || !Array.isArray(stages) || !stages.length || !stages.every(x => x && typeof x.name === 'string' && Number.isSafeInteger(x.cost) && x.cost > 0 && Number.isSafeInteger(x.days) && x.days > 0 && validStageResources(x)) || !validProjectFacility(s, asset, facility) || s.projects?.some(p => p.id === id || p.asset === asset && p.status !== 'complete' || facility && p.facility?.id === facility.id))return false;
      (s.projects??=[]).push({
        id,
        asset,
        sponsor,
        contractor,
        name,
        stages: JSON.parse(JSON.stringify(stages)),
        stage: 0,
        spent: 0,
        status: 'pending',
        dueDay: null,
        facility: facility ? { ...facility }: null
      });
      return true;
    }
    function advanceProjects(s) {
      for (const p of s.projects ?? []) {
        if (p.status === 'complete')continue;
        if (p.status === 'activation') {
          if (activateProject(s, p))continue; else continue;
        }
        if (p.status === 'building') {
          if (s.day < p.dueDay)continue;
          p.stage++;
          p.dueDay = null;
          if (p.stage === p.stages.length) {
            p.status = 'activation';
            activateProject(s, p);
            continue;
          }
          p.status = 'pending';
        }
        const x = p.stages[p.stage];
        if (assetById(s, p.asset)?.owner !== p.sponsor || !projectResourcesReady(s, p, x) || !moveMoney(s, p.sponsor, p.contractor, x.cost))continue;
        consumeProjectMaterials(s, p, x);
        p.spent += x.cost;
        p.status = 'building';
        p.dueDay = s.day + x.days;
      }
    }
    function activateProject(s, p) {
      if (p.facility && !registerFacility(s, { ...p.facility, asset: p.asset }))return false;
      p.status = 'complete';
      s.events.push({ day: s.day, text: p.name + ' completed.' });
      return true;
    }
    function validProjects(s) {
      if (!Array.isArray(s.projects ?? []))return false;
      const ids = new Set();
      for (const p of s.projects ?? []) {
        if (!p || typeof p.id !== 'string' || !p.id || ids.has(p.id) || assetById(s, p.asset)?.kind !== 'property' || !wallet(s, p.sponsor) || !wallet(s, p.contractor) || p.sponsor === p.contractor || typeof p.name !== 'string' || !Array.isArray(p.stages) || !p.stages.length || !p.stages.every(x => x && typeof x.name === 'string' && Number.isSafeInteger(x.cost) && x.cost > 0 && Number.isSafeInteger(x.days) && x.days > 0 && validStageResources(x)) || !Number.isSafeInteger(p.stage) || p.stage < 0 || p.stage > p.stages.length || !['pending', 'building', 'activation', 'complete'].includes(p.status) || (['complete', 'activation'].includes(p.status)) !== (p.stage === p.stages.length) || (p.facility != null && (p.status === 'complete' ? !s.facilities?.some(f => f.id === p.facility.id && f.asset === p.asset): !validProjectFacility({ ...s, facilities: [] }, p.asset, p.facility))) || (p.status === 'building' ? !Number.isSafeInteger(p.dueDay) || p.dueDay < 0: p.dueDay !== null) || p.spent !== p.stages.slice(0, p.stage + (p.status === 'building' ? 1: 0)).reduce((n, x) => n + x.cost, 0))return false;
        ids.add(p.id);
      }
      return true;
    }
    return {
      registerFacility,
      facilityById,
      facilityAvailable,
      useFacility,
      setFacilityMaintenance,
      settleFacilityMaintenance,
      validFacilities,
      startProject,
      advanceProjects,
      validProjects
    };
  }
  const api = { createInfrastructure };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerInfrastructure = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
