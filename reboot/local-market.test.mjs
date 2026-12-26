import test from "node:test";
import assert from "node:assert/strict";
import { startCampaign } from "./campaign-start.mjs";
import { act, actLocalMarket, census } from "./game.mjs";
import { marketView } from "./local-market.mjs";
import { save, load } from "./save.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
function opening() {
  const s = startCampaign();
  act(s, "go market");
  act(s, "sleep 8h");
  return s;
}
test("sixpenny customer and detailed NPC use the same local posted price and ledger", () => {
  for (const id of [0, 18]) {
    const s = opening(),
      p = s.people[id],
      cash = p.cash,
      b = s.firms[12],
      n = b.loaves,
      till = b.cash,
      u = s.clock.units,
      money = census(s).money;
    const use = (line) => actLocalMarket(s, p, line);
    const before = JSON.stringify(s);
    assert.ok(!marketView(s, p).counters[0].offer);
    assert.throws(() => use("localbuy 12 1"));
    assert.equal(JSON.stringify(s), before);
    use("inspectcounter 12");
    use("localbuy 12 2");
    use("localsell 12 1");
    assert.equal(s.clock.units, u + 5);
    assert.equal(p.cash, cash - 4);
    assert.equal(p.foodStockKinds.bread, 1);
    assert.equal(b.cash, till + 4);
    assert.equal(b.loaves, n - 1);
    assert.equal(census(s).money, money);
    assert.equal(p.marketReceipt.customer, id);
    assert.equal(s.playerId, 0);
  }
});
test("rejection is atomic for unavailable, remote, unfunded, overdrawn and stale offers", () => {
  const s = opening(),
    p = s.people[0],
    b = s.firms[12];
  act(s, "inspectcounter 12");
  function reject(cmd) {
    const before = JSON.stringify(s);
    assert.throws(() => act(s, cmd));
    assert.equal(JSON.stringify(s), before);
  }
  for (const x of ["3", "0", "1.5", "2 more", "-1", "9007199254740992"])
    reject("localbuy 12 " + x);
  reject("localsell 12 1");
  b.loaves = 0;
  reject("localbuy 12 1");
  b.loaves = 16;
  b.closed = 1;
  reject("localbuy 12 1");
  b.closed = 0;
  act(s, "idle 4h");
  reject("localbuy 12 1");
  act(s, "walk 2");
  reject("inspectcounter 12");
  assert.deepEqual(marketView(s, p).counters, []);
});
test("earned contact and real staffed counter transfer opium, heat and carrying space through exact disk replay", () => {
  const s = startCampaign(),
    p = s.people[0],
    b = s.firms[1],
    money = census(s).money;
  for (const line of ["work 1", "work 1", "idle 15m", "inspectcounter 1"])
    act(s, line);
  const file = mkdtempSync(join(tmpdir(), "local-"));
  try {
    save(s, file + "/life");
    const t = load(file + "/life");
    assert.equal(JSON.stringify(s), JSON.stringify(t));
    const stock = b.stock.opium,
      cash = p.cash;
    for (const w of [s, t]) {
      act(w, "localbuy 1 1");
      assert.equal(w.people[0].stock.opium, 1);
      act(w, "localsell 1 1");
    }
    assert.equal(JSON.stringify(s), JSON.stringify(t));
    assert.equal(p.cash, cash - b.quote + 10 - 18);
    assert.equal(b.stock.opium, stock);
    assert.equal(census(s).money, money);
    assert.equal(p.heat, 0);
    assert.equal(p.barred, 3);
    assert.equal(p.justiceCases.at(-1).paidAtEntry, 18);
  } finally {
    rmSync(file, { recursive: true, force: true });
  }
});

test("Night Jar serves earned liquor and rejects a full bag, empty till or full shop", () => {
  const s = startCampaign(), p = s.people[0], b = s.firms[0];
  for (const cmd of ["work 0", "work 0", "idle 15m", "inspectcounter 0"])
    act(s, cmd);
  const offer = () => marketView(s, p).counters[0].offer;
  assert.equal(offer().law, "unlicensed liquor sales");
  const full = structuredClone(s);
  full.people[0].stock = { hashish: 16 };
  assert.throws(() => act(full, "localbuy 0 1"), /carrying space/);
  act(s, "localbuy 0 1");
  assert.equal(p.stock["bootleg liquor"], 1);
  assert.equal(b.stock["bootleg liquor"], 5);
  for (const restriction of [{ cash: 0 }, { capacity: 5 }]) {
    const limited = structuredClone(s);
    Object.assign(limited.firms[0], restriction);
    assert.throws(() => act(limited, "localsell 0 1"), /Inspect/);
    act(limited, "inspectcounter 0");
    assert.throws(() => act(limited, "localsell 0 1"), /posted order/);
  }
});

test("conditional product contracts use the actual jurisdiction and stock key", () => {
  // Isolate the product mapping. These are not opening storefronts.
  for (const [id, item, law] of [
    [9, "laudanum", "licensed"],
    [1, "laudanum", "unlicensed laudanum trading"],
    [1, "hashish", "illicit sale"],
  ]) {
    const s = startCampaign(), b = s.firms[id];
    for (const cmd of ["work " + id, "work " + id, "idle 15m"]) act(s, cmd);
    b.market = item;
    b.stock = { [item]: 1 };
    act(s, "inspectcounter " + id);
    act(s, "localbuy " + id + " 1");
    assert.equal(s.people[0].marketReceipt.law, law);
    assert.equal(s.people[0].stock[item], 1);
    assert.equal(b.stock[item], 0);
  }
});
