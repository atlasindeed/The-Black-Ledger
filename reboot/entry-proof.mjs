// Run from the repository checkout. The control hashes come from the
// uninstrumented 1a29a3eb tree with the same authored pottery scenario.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const controls = readFileSync(
  new URL('./evidence/competitive-entry/pinned.txt', import.meta.url),
  'utf8',
)
  .trim()
  .split('\n');
function summarize(rows) {
  const last = rows.at(-1);
  const events = rows.flatMap((r) => r.events || []);
  const prices = new Set();
  for (const row of rows)
    for (const f of row.shops) {
      if (f.closed) continue;
      const shoes = f.stock.footwear != null;
      prices.add((shoes ? 'S' : 'P') + (f.books?.ask ?? (shoes ? 7 : 3)));
    }
  function stats(item) {
    const { filled, requests } = last.totals[item];
    const shops = last.shops.filter((f) => f.stock[item] != null);
    const sum = (fn) => shops.reduce((a, f) => a + fn(f), 0);
    const stock = sum((f) => f.stock[item]) + (item === 'earthenware' ? last.regional : 0);
    return [filled, requests - filled, stock, sum((f) => f.wages)].join('/');
  }
  return [
    last.seed,
    last.pilot ? 'pilot' : 'control',
    last.step,
    stats('footwear'),
    stats('earthenware'),
    [...prices].sort().join(' '),
    ['closed', 'reopened'].map((t) => events.filter((e) => e.type === t).length).join('/'),
    last.totals.hunger,
    last.poor + '/' + last.people,
  ];
}
console.log(
  '| Seed | Policy | Week | Shoes | Vessels | Quotes | Closed/reopened | Missed food | Under 4d/living |',
);
console.log('|---|---|---|---|---|---|---|---|---|');
for (const seed of [1851, 1853]) {
  for (const mode of ['baseline', 'pilot']) {
    const raw = execFileSync(
      process.execPath,
      [fileURLToPath(new URL('./entry-audit.mjs', import.meta.url)), String(seed), mode, '104'],
      { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
    );
    const rows = raw
      .trim()
      .split('\n')
      .map((x) => JSON.parse(x));
    assert.equal(rows.length, 104);
    for (const step of [52, 104]) {
      const last = rows[step - 1];
      if (!last.pilot)
        assert.ok(
          controls.includes([seed, step, last.hash].join(' ')),
          'Control diverged from pinned state',
        );
      console.log('| ' + summarize(rows.slice(0, step)).join(' | ') + ' |');
    }
  }
}
