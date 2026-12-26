import { startCampaign } from './campaign-start.mjs';
import { advanceWorld, census } from './game.mjs';
import { potteryScenario } from './entry-scenario.mjs';
import { measureEntry } from './entry-meter.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { save, load } from './save.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const hash = (s) => createHash('sha256').update(JSON.stringify(s)).digest('hex');
const seed = Number(process.argv[2]),
  pilot = process.argv[3] === 'pilot';
const s = startCampaign(seed, { extraIndustries: potteryScenario(), competitiveWorkshops: pilot });
const money = census(s).money;
const totals = {
  hunger: 0,
  footwear: { requests: 0, filled: 0 },
  earthenware: { requests: 0, filled: 0 },
};
const requests = {};
let twin,
  decision = 0,
  history = 0;
const payroll = {};
measureEntry(s, (item, ids) => (requests[item] = ids));
for (let step = 1; step <= Number(process.argv[4] || 104); step++) {
  const w = s.week + 1;
  advanceWorld(s, 1);
  assert.equal(census(s).money, money);
  if (twin) {
    advanceWorld(twin, 1);
    assert.equal(hash(twin), hash(s));
    twin = null;
  }
  if (step === 52 && pilot) {
    const dir = mkdtempSync(join(tmpdir(), 'pilot-'));
    try {
      save(s, join(dir, 'check'));
      twin = load(join(dir, 'check'));
      assert.equal(hash(twin), hash(s));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  for (const [item, ids] of Object.entries(requests)) {
    totals[item].requests += ids.length;
    for (const id of ids)
      if (
        s.people[id].durables?.some(
          (d) =>
            d.boughtWeek === w &&
            (item === d.item || (item === 'footwear' && d.fittedFor === id && d.slot === 'feet')),
        )
      )
        totals[item].filled++;
  }
  const living = s.people.filter((p) => !p.dead && !p.departed);
  totals.hunger += living.filter(
    (p) => p.wardProvision?.week === w && !p.wardProvision.fulfilled,
  ).length;
  const shops = s.industry.facilities.filter(
    (f) => f.footwear || f.workshop || (f.chain === 'pottery' && f.stage === 2),
  );
  for (const f of shops) {
    const b = f.workshop;
    for (const p of s.people) {
      const rows = p.namedWageEvidence?.find((r) => r.week === w)?.sources || [];
      for (const r of rows)
        if (r.channel === 'industrial' && r.employer === f.id)
          payroll[f.id] = (payroll[f.id] || 0) + r.paid;
    }
    if (!b) continue;
    const input = f.stock[f.footwear ? 'leather' : 'pottery material lots'];
    assert.equal(b.inputs - b.made / (f.footwear ? 2 : 1), input);
    assert.equal(b.made - b.sold, Object.values(f.stock).reduce((a, n) => a + n, 0) - input);
    assert.equal(b.wages, payroll[f.id] || 0);
  }
  const row = {
    hash: step % 52 ? undefined : hash(s),
    regional: s.region.stock.earthenware,
    events: s.workshops?.history.slice(history),
    considered: s.workshops?.decisions.slice(decision),
    step,
    seed,
    pilot,
    money,
    totals,
    people: living.length,
    poor: living.filter((p) => p.cash < 4).length,
    shops: shops.map((f) => ({
      name: f.name,
      wages: payroll[f.id] || 0,
      paid: Object.keys(f.workshop?.paid || {}).map((i) => s.people[i].name),
      owner: s.people[f.owner]?.name,
      cash: f.cash,
      stock: f.stock,
      workers: f.workers.map((i) => s.people[i].name),
      closed: f.closed,
      books: f.workshop || f.footwear,
    })),
    board: s.workshops?.board,
  };
  history = s.workshops?.history.length;
  decision = s.workshops?.decisions.length;
  console.log(JSON.stringify(row));
}
