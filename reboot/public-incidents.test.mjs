import { death } from "./lives.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { start, act, census, actPublicIncident } from "./game.mjs";
import { publicOptions } from "./public-incidents.mjs";
import { sceneFrame } from "./scene-presence.mjs";

function sunday() {
  const s = start();
  for (const cmd of ["work 0", "go market", "idle 569u", "sleep 8h"])
    act(s, cmd);
  return s;
}
test("ordinary Sunday encounter takes both calendars, records unresolved death and settles title once", () => {
  const s = sunday(),
    money = census(s).money,
    q = s.people[1],
    p = s.people[0],
    u = s.clock.units;
  assert.ok(publicOptions(s, p).some((x) => x.command === "murder 1"));
  const record = act(s, "murder 1");
  assert.equal(s.clock.units - u, 12);
  assert.equal(q.schedule.last.unit, p.schedule.last.unit);
  assert.equal(record.status, "unresolved");
  assert.ok(s.people[1].dead);
  assert.notEqual(s.firms[0].owner, 1);
  assert.equal(s.firms[0].shares[1], undefined);
  assert.throws(() => act(s, "murder 1"));
  act(s, "next");
  assert.equal(census(s).money, money);
  assert.equal(
    s.events.filter((e) => e[2].kind === "estate" && e[2].actors[0] === q.id)
      .length,
    1,
  );
});
test("a sentence occupies time, an injury persists and the clinic receives real payment", () => {
  const s = sunday(),
    p = s.people[0],
    q = s.people[1],
    money = census(s).money;
  p.heat = 5;
  const before = s.town.cash;
  const r = act(s, "grievousharm 1");
  assert.equal(r.status, "convicted");
  assert.equal(p.justiceCases.at(-1).custodyWeeks, 8);
  assert.ok(q.health.conditions.includes("lasting injury"));
  assert.ok(q.sick);
  assert.ok(s.town.cash > before);
  assert.throws(() => act(s, "work 0"), /imprisonment/);
  assert.equal(census(s).money, money);
  act(s, "wait 9");
  assert.ok(!(p.restrictedUntil > s.clock.units));
});
test("an NPC uses the same encounter and Godot sees only known, present, posed subjects", () => {
  const s = sunday(),
    p = s.people[1],
    q = s.people.find(
      (x) => x !== p && x.schedule?.current?.venue === "market",
    );
  p.trust[q.id] = 1;
  const before = JSON.stringify(s);
  const frame = sceneFrame(s, {
    mode: "player",
    ward: 3,
    venue: "market",
    viewerId: p.id,
    focusActorId: q.id,
  });
  assert.equal(JSON.stringify(s), before);
  const visible = frame.personActions;
  assert.ok(visible.some((a) => a.command === "mugging " + q.id));
  assert.ok(
    visible.every((a) =>
      frame.layout.posed.some(
        (x) => x.actorId === Number(a.command.split(" ")[1]),
      ),
    ),
  );
  actPublicIncident(s, p, "mugging " + q.id);
  assert.equal(s.publicIncidents.at(-1).actor, p.id);
  assert.equal(s.playerId, 0);
});
test("private borrowing moves principal from a named lender and instalments survive succession", () => {
  const s = sunday(),
    money = census(s).money,
    p = s.people[0],
    lender = s.people[1],
    cash = lender.cash;
  const n = act(s, "streetloan 1");
  assert.equal(n.balance, 16);
  assert.equal(lender.cash, cash - 12);
  act(s, "next");
  assert.equal(n.history[0].paid, 4);
  assert.equal(n.balance, 12);
  const { lender: original } = n;
  death(s, lender, "illness");
  assert.notEqual(n.lender, original);
  assert.equal(census(s).money, money);
});
test("a real investigation consumes paid office capacity and survives an unsolved outcome", () => {
  const s = sunday(),
    record = act(s, "mugging 1"),
    money = census(s).money;
  act(s, "next");
  assert.equal(record.status, "investigation");
  assert.equal(s.people[record.proceedings[0].person].civicJob, "constable");
  act(s, "wait 2");
  assert.equal(record.proceedings[1].role, "attorney");
  assert.ok(["acquitted", "unsolved", "convicted"].includes(record.status));
  assert.equal(census(s).money, money);
});
