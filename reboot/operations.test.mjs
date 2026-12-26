import { replay as act, scheduledCommands } from "./replay-timing.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import test from "node:test";
import { start, census } from "./game.mjs";
import { load } from "./save.mjs";
import { incoming } from "./operations.mjs";
const commands = readFileSync(new URL("campaign.txt", import.meta.url), "utf8")
  .trim()
  .split("\n");
const total = (ledger) => Object.values(ledger).reduce((a, b) => a + b, 0);
function verify(s) {
  assert.equal(census(s).money, 6033006);
  for (const b of s.firms) {
    if (b.pending)
      assert.equal(
        b.pending.opening + total(b.pending.received) - total(b.pending.spent),
        b.cash,
      );
    if (!b.statement) {
      assert.ok(b.pending);
      continue;
    }
    const { opening, received, spent, closing } = b.statement;
    assert.equal(opening + total(received) - total(spent), closing);
    assert.ok(total(b.stock) + incoming(b) <= b.capacity);
    assert.ok(b.cash >= 0);
  }
}
test("One ordinary campaign from wages to two managed venues, with rail, wagon, competition and restart", () => {
  const dir = mkdtempSync(tmpdir() + "/portfolio-");
  const file = dir + "/campaign.json";
  function session(lines) {
    const output = execFileSync(
      process.execPath,
      [fileURLToPath(new URL("play.mjs", import.meta.url)), file, "--seed", "1851"],
      {
        input: [...scheduledCommands(lines), "map", "portfolio", "books 14", "quit", ""].join(
          "\n",
        ),
        encoding: "utf8",
      },
    );
    assert.doesNotMatch(output, /Rejected:/);
    assert.match(output, /Last settlement/);
    const s = load(file);
    verify(s);
    return s;
  }
  try {
    const early = session(commands.slice(0, 20));
    assert.equal(early.week, 12);
    assert.equal(early.people[0].record, 1);
    assert.equal(incoming(early.firms[14]), 12);
    assert.equal(incoming(early.firms[15]), 6);
    const decision = session(commands.slice(20, -4));
    assert.equal(decision.week, 20);
    const [a, b, c] = decision.firms.slice(14);
    // This exact seed now has an actual paid casual hire after the named
    // manager leaves. Test the causal contract instead of the old no-sale bug.
    assert.equal(a.stock.hashish, 11);
    assert.equal(a.lastSale.week, decision.week);
    assert.equal(a.lastSale.qty, 1);
    assert.equal(a.sales, a.lastSale.qty * a.lastSale.price);
    assert.equal(a.statement.received.sales, a.sales);
    assert.ok(a.lastShift.worker !== a.plan.manager);
    assert.equal(a.statement.spent.shift, a.lastShift.wage);
    assert.equal(decision.demand.hashish, 0);
    assert.ok(c && c.owner !== 0);
    assert.ok(b.lastSale.qty > 0);
    assert.equal(b.shares[1], 25);
    assert.equal(decision.people[a.plan.manager].job, null);
    const end = session(commands.slice(-4));
    assert.equal(end.week, decision.week + 1);
    for (const f of end.firms.slice(14,16)) {
      assert.equal(f.owner, 0);
      if(end.people[f.plan.manager].job!==f.id){
        // A real competitor can cause a named manager to quit; the plan must
        // surface the vacancy rather than granting invisible labour.
        assert.equal(end.people[f.plan.manager].job,null);
        assert.match(f.plan.status,/manager left/);
      }else assert.equal(end.people[f.plan.manager].job,f.id);
      assert.ok(f.statement.spent.payroll > 0);
      if(f.statement.spent.freight)assert.equal(f.statement.spent.management, 3);
      else assert.match(f.plan.status,/stock target covered|awaiting|manager/);
      assert.ok(f.cash >= 0);
    }
    assert.notEqual(end.firms[14].plan.manager, a.plan.manager);
    const continuous = start();
    for (const cmd of commands) {
      act(continuous, cmd);
      verify(continuous);
    }
    assert.deepEqual(end, continuous);
    for(const f of end.firms.slice(14,16)){
      if(end.people[f.plan.manager].job!==f.id){
        const repair=["hire "+f.id,"manage "+f.id+" margin"];
        const recovered=session(repair);
        for(const action of repair)act(continuous,action);
        assert.equal(recovered.people[recovered.firms[f.id].plan.manager].job,f.id);
        assert.deepEqual(recovered,continuous);
      }
    }
  } finally {
    rmSync(dir, { recursive: true });
  }
});
test("A legal mill uses the same reserved freight even when its order is cancelled", () => {
  const s = start();
  for (const cmd of [
    ...commands.slice(0, 9),
    "found cloth 4",
    "hire 14",
    "invest 14 80",
    "manage 14 volume",
    "wait 1",
  ])
    act(s, cmd);
  const mill = s.firms[14];
  assert.equal(mill.freight[0].item, "flax");
  const qty = incoming(mill);
  assert.equal(qty, 6);
  act(s, "manage 14 off");
  act(s, "wait 1");
  assert.equal(incoming(mill), qty);
  act(s, "wait 1");
  assert.equal(incoming(mill), 0);
  assert.ok(mill.sales > 0);
  verify(s);
});
