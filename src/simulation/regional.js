(function(root) {
  'use strict';
  function createRegional() {
    const regionDefinitions = [
      ['uplands', 'The Uplands', { coal: 90, iron: 65 }, { tools: 30, freight: 25 }],
      ['grain-country', 'The Grain Country', { grain: 100 }, { tools: 20, freight: 20 }],
      ['coastal-towns', 'The Coastal Towns', {}, { freight: 45, tools: 15, flour: 55, services: 30 }],
      ['inland-centres', 'The Inland Centres', {}, { services: 80 }]
    ];
    const foreignDefinitions = [
      ['continental-league', 'Continental League', { iron: 30, grain: 40 }, { tools: 25, freight: 30 }],
      ['northern-kingdoms', 'Northern Kingdoms', { coal: 40, timber: 60 }, { tools: 15, freight: 20 }],
      ['southern-republics', 'Southern Republics', { grain: 50, tea: 30 }, { flour: 25, freight: 20 }]
    ];
    function initializeForeign(w) {
      w.foreign??=foreignDefinitions.map(([id, name, supply, demand]) => ({ id, name, supply, demand, relations: 60, tariff: 10, access: 100, activity: 100, transport: 100 }));
      return w.foreign;
    }
    function initializeWorld(s) {
      s.world??={
        regions: regionDefinitions.map(([id, name, supply, demand]) => ({ id, name, supply: { ...supply }, demand: { ...demand }, activity: 100, transport: 100, treasury: 0 })),
        conditions: [],
        news: []
      };
      initializeForeign(s.world);
      return s.world;
    }
// Regional offers keep explicit counterparties available for a future funded market.
// This is a projection only; no budgets, price changes or trade settlement are introduced.
function regionOfferRows(w, day, shock) {
      const season = [100, 90, 110, 80][Math.floor(day / 30) % 4];
      const active = w.conditions.filter(c => c.start <= day && day < c.end);
      return [...w.regions, ...w.foreign].map(r => {
        let activity = 100, transport = 100;
        for (const c of active.filter(c => c.region === r.id)) {
          activity = Math.floor(activity * (c.activity ?? 100) / 100);
          transport = Math.floor(transport * (c.transport ?? 100) / 100);
        }
        const access = r.access ?? 100, tariff = r.tariff ?? 0, supply = {}, demand = {};
        for (const [k, v] of Object.entries(r.supply))supply[k] = Math.floor(v * activity * transport * access / (10000 * (100 + tariff)));
        for (const [k, v] of Object.entries(r.demand))demand[k] = Math.floor(v * activity * transport * season * shock * access / (100000000 * (100 + tariff)));
        return { region: r.id, activity, transport, supply, demand };
      });
    }
    function regionalTradeOffers(s) {
 // initializeWorld may add a missing world or foreign list; use a shallow wrapper
 // and copy the world object, never write projected values to the source state.
 const scratch = { world: s.world ? { ...s.world }: undefined };
      return regionOfferRows(initializeWorld(scratch), s.day, s.tradeShock ?? 100);
    }
    function worldDay(s) {
      const w = initializeWorld(s), regions = [...w.regions, ...w.foreign];
      const rows = regionOfferRows(w, s.day, s.tradeShock ?? 100), supply = {}, demand = {};
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i], r = regions[i];
        r.activity = row.activity;
        r.transport = row.transport;
        for (const [k, v] of Object.entries(row.supply))supply[k] = (supply[k] ?? 0) + v;
        for (const [k, v] of Object.entries(row.demand))demand[k] = (demand[k] ?? 0) + v;
      }
      return { supply, demand };
    }
    function addWorldCondition(s, c) {
      const w = initializeWorld(s);
      if (![...w.regions, ...w.foreign].some(r => r.id === c.region) || !Number.isInteger(c.start) || !Number.isInteger(c.end) || c.end <= c.start || typeof c.reason !== 'string' || !['activity', 'transport'].every(k => c[k] === undefined || (Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= 200)))return false;
      w.conditions.push({ ...c });
      return true;
    }
    function setForeignPolicy(s, id, policy) {
      const w = initializeWorld(s), f = w.foreign.find(x => x.id === id);
      if (!f || !policy || !Object.keys(policy).every(k => ['relations', 'tariff', 'access'].includes(k) && Number.isInteger(policy[k]) && policy[k] >= 0 && policy[k] <= 100))return false;
      Object.assign(f, policy);
      const text = f.name + ' revises its commercial policy toward Blackwater.';
      w.news.push({ day: s.day, text });
      s.events.push({ day: s.day, text });
      return true;
    }
    function worldNews(s) {
      const w = initializeWorld(s);
      for (const c of w.conditions) {
        for (const [day, phase] of [[c.start, 'begins'], [c.end, 'ends']])if (s.day === day) {
          const text = [...w.regions, ...w.foreign].find(r => r.id === c.region).name + ': ' + c.reason + ' ' + phase + '.';
          w.news.push({ day, text });
          s.events.push({ day, text });
        }
      }
    }
    return {
      regionDefinitions,
      foreignDefinitions,
      initializeForeign,
      initializeWorld,
      regionOfferRows,
      regionalTradeOffers,
      worldDay,
      addWorldCondition,
      setForeignPolicy,
      worldNews
    };
  }
  const api = { createRegional };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerRegional = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
