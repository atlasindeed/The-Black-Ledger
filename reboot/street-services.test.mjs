import test from "node:test";
import assert from "node:assert/strict";
import { start, act, census, advanceWorld } from "./game.mjs";
import { prepareProperty, propertyOptions } from "./property-trade.mjs";
import { volunteer } from "./street-services.mjs";
import { consume, unmetDemand } from "./consumption.mjs";
import { post } from "./careers.mjs";
import { reserveActor } from "./action-time.mjs";
import { enableAssociationWorld } from "./association-world.mjs";
import { enablePremiseWorld } from "./premise-world.mjs";
function world() {
  const s = start();
  s.criminalMarkets = s.incidentResponsePolicy = true;
  enableAssociationWorld(s);
  enablePremiseWorld(s);
  return s;
}
test("real table shift, paid dice draw, no ghost receipts after closing", () => {
  const s = world(),
    p = s.people[0],
    b = s.firms[3],
    money = census(s).money;
  act(s, "work 3");
  assert.throws(() => act(s, "dice 3"));
  act(s, "sleep 4h");
  const before = p.cash,
    till = b.cash;
  act(s, "dice 3");
  const f = s.events.findLast(
    (e) => e[2].kind === "street service" && e[2].actors[0] === 0,
  )[2];
  assert.equal(p.cash - before, f.won ? 6 : -3);
  assert.equal(b.cash - till, before - p.cash);
  assert.throws(() => act(s, "bookie 3"));
  advanceWorld(s, 2);
  assert.equal(census(s).money, money);
  assert.equal(
    b.sales,
    (b.statement.received["table stakes"] || 0) +
      (b.statement.received["bet collections"] || 0),
  );
});
test("adult booking requires personal consent and rechecks real staff, till and age", () => {
  const s = world(),
    p = s.people[0],
    b = s.firms[4],
    q = s.people.find(
      (x) =>
        x.id >= 10 &&
        x.rep &&
        !x.dead &&
        !x.job &&
        !x.house &&
        x.age >= 18 &&
        !s.firms.some((f) => f.owner === x.id),
    );
  post(s, b, q, true);
  p.locationWard = q.locationWard = 0;
  p.trust[b.owner] = 1;
  act(s, "loan");
  q.locationWard = 0;
  q.schedule.current = null;
  q.schedule.busyUntil = s.clock.units;
  reserveActor(q, { action: "work", firm: b.id }, s.clock.units, 16);
  assert.throws(() => prepareProperty(s, p, "intimacy 4"));
  volunteer(s, q, true);
  const age = q.age;
  q.age = 17;
  assert.throws(() => prepareProperty(s, p, "intimacy 4"));
  q.age = age;
  assert.ok(propertyOptions(s, p).some((o) => o.command === "intimacy 4"));
  volunteer(s, q, false);
  assert.throws(() => prepareProperty(s, p, "intimacy 4"));
  volunteer(s, q, true);
  const cash = p.cash,
    till = b.cash,
    wage = q.cash;
  act(s, "intimacy 4");
  assert.equal(cash - p.cash, 26);
  assert.equal(b.cash - till, 8);
  assert.equal(q.cash - wage, 18);
});
test("funded sales reduce finite stock and charge named households; absence affects health", () => {
  const s = world(),
    money = census(s).money;
  act(s, "loan");
  act(s, "purchase hashish 4");
  act(s, "sell hashish 4");
  const buyers = s.people.filter((p) => p.consumption?.hashish);
  assert.equal(buyers.length, 4);
  assert.equal(census(s).money, money);
  const p = buyers[0];
  for (let i = 0; i < 2; i++) {
    s.week++;
    consume(s, p, "hashish", 0);
  }
  const before = p.health.wear;
  s.week++;
  unmetDemand(s);
  assert.ok(p.health.wear > before);
  assert.equal(p.consumption.hashish.missed, 1);
});
