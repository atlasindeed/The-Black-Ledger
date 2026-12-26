// Copy this observer unchanged into the comparison checkout. No player
// commands, state mutations or random draws outside the campaign itself.
import assert from "node:assert/strict";
import { startCampaign } from "./campaign-start.mjs";
import { advanceWorld, census } from "./game.mjs";
import { customersFor } from "./consumption.mjs";
import { goods, keyOf } from "./commerce.mjs";
import { ownWorth } from "./social.mjs";

const [policy, limit = "52", seed = "1851"] = process.argv.slice(2);
assert(["ordinary", "full"].includes(policy));
assert(Number.isSafeInteger(+limit) && +limit > 0 && Number.isSafeInteger(+seed));
const s = startCampaign(+seed, { fullWorld: policy === "full" });
const initial = census(s).money;
const firms = {};

function add(target, entries) {
  for (const [key, value] of Object.entries(entries))
    target[key] = (target[key] || 0) + value;
}

function observeFirm(b) {
  const row = firms[b.id] ??= {
    market: b.market, received: {}, spent: {}, open: 0, staffed: 0,
    empty: 0, closures: {}, reopens: 0,
  };
  const key = keyOf(b);
  if (goods[key]) {
    row.firstDemand ??= s.demand[key];
    if (!b.closed && !s.demand[key]) add(row, { exhausted: 1 });
    if (!b.closed && b.plan && s.people[b.plan.manager]?.job !== b.id)
      add(row, { vacantManager: 1 });
    if (b.lastSale?.week === s.week && !b.lastSale.qty) add(row, { zeroUnits: 1 });
  }
  if (!b.closed) row.open++;
  if (s.people.some(p => p.job === b.id)) row.staffed++;
  if (!Object.values(b.stock).some(Boolean)) row.empty++;
  assert.equal(b.statement.week, s.week);
  add(row.received, b.statement.received);
  add(row.spent, b.statement.spent);
}

function observeEvent(e, weeks) {
  const row = firms[e.firm];
  if (e.kind === "founding") {
    const b = s.firms[e.firm];
    row.entry = {
      staff: s.people.filter(p => p.job === b.id).length,
      stock: b.stock[b.market] || 0,
      buyers: s.criminalMarkets ? customersFor(s, b.market, b.price, b).length : null,
    };
  }
  if (e.kind === "closure") {
    const b = s.firms[e.firm];
    const { payroll = 0, shift = 0 } = b.statement.spent;
    add(row.closures, { [e.reason]: 1 });
    (row.failures ??= []).push({
      weeks, receipts: e.receipts, expenses: e.expenses, stock: b.stock[b.market],
      labor: payroll + shift, remaining: s.demand[keyOf(b)],
    });
  }
  if (e.kind === "reopening") row.reopens++;
}

function balances() {
  const cash = list => list.reduce((n, a) => n + a.cash, 0);
  const accounts = {
    people: cash(s.people), wards: cash(s.wards), firms: cash(s.firms),
    industry: cash([...s.industry.facilities, ...(s.industry.forwardOrders ?? [])]),
    routes: cash(s.transport.routes), organizations: cash(s.orgs.slice(1)),
    savings: s.bank.savings?.cash ?? 0,
  };
  for (const k of ["government", "town", "region", "federal", "bank", "court"])
    accounts[k] = s[k].cash;
  assert.equal(Object.values(accounts).reduce((a, b) => a + b), initial);
  return accounts;
}

function summary() {
  const totals = { closures: 0, reopens: 0, staffed: 0, received: {}, spent: {} };
  for (const row of Object.values(firms)) {
    totals.closures += row.failures?.length ?? 0;
    totals.reopens += row.reopens;
    totals.staffed += row.staffed;
    add(totals.received, row.received);
    add(totals.spent, row.spent);
  }
  totals.wages = (totals.spent.payroll || 0) + (totals.spent.shift || 0);
  return totals;
}

for (let weeks = 0; weeks <= +limit; weeks++) {
  if (weeks) {
    const index = s.events.length;
    advanceWorld(s, 1);
    for (const b of s.firms) observeFirm(b);
    for (const [,, e] of s.events.slice(index)) observeEvent(e, weeks);
  }
  const c = census(s);
  assert.equal(c.money, initial);
  if (![0, 13, 52, 260, +limit].includes(weeks)) continue;
  const living = s.people.filter(p => !p.dead && !p.departed);
  const worth = living.filter(p => p.age >= 18).map(p => ownWorth(s, p)).sort((a, b) => a - b);
  console.log(JSON.stringify({
    policy, seed: +seed, weeks, ...c,
    hungry: living.filter(p => p.hungry).length, living: living.length,
    worth: [0, .5, .9, 1].map(q => worth[Math.floor(q * (worth.length - 1))]),
    accounts: balances(), totals: summary(), firms,
  }));
}
