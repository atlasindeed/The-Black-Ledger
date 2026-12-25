import test from "node:test";
import assert from "node:assert/strict";
import { start, act, census, actProperty } from "./game.mjs";
import { observeSiteSigns } from "./information.mjs";
import {
  propertyOptions,
  prepareProperty,
  finishProperty,
} from "./property-trade.mjs";
import { save, load } from "./save.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { death } from "./lives.mjs";
function bakery() {
  const s = start(),
    p = s.people[0];
  assert.throws(() => act(s, "shoplifting 12"));
  act(s, "go market");
  observeSiteSigns(s, p);
  return s;
}
test("ordinary sixpence run: named victim, working receiver, reload, legal consequences", () => {
  const s = bakery(),
    p = s.people[0],
    b = s.firms[12],
    before = b.stock.grain,
    money = census(s).money;
  act(s, "shoplifting 12");
  assert.equal(b.stock.grain, before - 1);
  assert.equal(b.incidentImpacts.at(-1).id, s.stolenLots[0].id);
  assert.equal(p.stock.grain, 1);
  act(s, "work 1");
  act(s, "sleep 8h");
  assert.ok(propertyOptions(s, p).some((o) => o.command === "fence 1"));
  const dir = mkdtempSync(join(tmpdir(), "property-"));
  try {
    const file = join(dir, "save");
    save(s, file);
    const r = load(file);
    const cash = p.cash,
      buyer = s.firms[1].cash;
    for (const w of [s, r]) {
      act(w, "fence 1");
      assert.equal(w.people[0].cash, cash + 10);
      assert.equal(w.firms[1].cash, buyer - 10);
      assert.equal(w.people[0].stock.grain, 0);
      assert.equal(w.stolenLots[0].type, "firm");
      assert.throws(() => act(w, "fence 1"));
      act(w, "burglary 1");
      assert.ok(w.people[0].barred);
      assert.equal(census(w).money, money);
    }
    assert.equal(JSON.stringify(r), JSON.stringify(s));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("an empty shelf costs time but creates no phantom loss or RNG draw", () => {
  const s = bakery(),
    b = s.firms[12],
    u = s.clock.units,
    seed = s.crimeSeed;
  b.stock.grain = 0;
  act(s, "shoplifting 12");
  assert.equal(s.clock.units, u + 3);
  assert.equal(s.crimeSeed, seed);
  assert.equal(s.stolenLots, undefined);
});
test("estate transfer carries title history and a busy actor cannot steal", () => {
  const s = bakery(),
    p = s.people[0];
  act(s, "shoplifting 12");
  death(s, p, "illness");
  const l = s.stolenLots[0];
  assert.notEqual(l.holder, p.id);
  assert.ok(s.people[l.holder].stock.grain >= 1);
  assert.equal(l.history[0].id, p.id);
  assert.throws(() => actProperty(s, p, "shoplifting 12"));
});
test("a receiver leaving work invalidates the sale, and an NPC can recover on duty stock", () => {
  const s = bakery(),
    p = s.people[0];
  act(s, "shoplifting 12");
  act(s, "work 1");
  act(s, "sleep 8h");
  const a = prepareProperty(s, p, "fence 1"),
    q = s.people[s.firms[1].owner],
    shift = q.schedule.current;
  delete q.schedule.current;
  finishProperty(s, p, a);
  assert.equal(p.stock.grain, 1);
  q.schedule.current = shift;
  act(s, "fence 1");
  const b = s.firms[12],
    owner = s.people[b.owner],
    before = b.stock.grain,
    money = census(s).money;
  owner.locationWard = 2;
  owner.trust[q.id] = 1;
  owner.schedule.current = null;
  owner.schedule.busyUntil = s.clock.units;
  q.schedule.current.until = s.clock.units + 10;
  actProperty(s, owner, "reclaim 1");
  assert.equal(b.stock.grain, before + 1);
  assert.equal(s.stolenLots[0].type, "returned");
  assert.equal(census(s).money, money);
});
import { wagon, usableWagon } from "./operations.mjs";
test("a missing horse or carriage takes a purchased wagon out of freight service", () => {
  for (const [kind, part] of [
    ["horsetheft", "horse"],
    ["carriagetheft", "carriage"],
  ]) {
    const s = bakery(),
      p = s.people[0],
      b = s.firms[12],
      q = s.people[b.owner],
      money = census(s).money;
    wagon(s, q, b);
    assert.ok(usableWagon(b));
    act(s, kind + " 12");
    assert.equal(p.stock[part], 1);
    assert.equal(s.stolenLots[0].item, part);
    assert.equal(b.wagon.stock[part], 0);
    assert.equal(usableWagon(b), false);
    assert.throws(() => act(s, kind + " 12"));
    assert.equal(census(s).money, money);
  }
});
