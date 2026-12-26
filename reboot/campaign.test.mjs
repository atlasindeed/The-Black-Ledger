import { replay as act, scheduledCommands } from "./replay-timing.mjs";
import { business } from "./words.mjs";
import {pay} from "./market.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { start, census, staff, advanceWorld, act as directAct } from "./game.mjs";
import { save, load } from "./save.mjs";
import {calendar} from "./clock.mjs";
import {available} from "./social.mjs";
function campaign(path) {
  const s = start(),
    p = s.people[0],
    b = s.firms[0];
  const opening = census(s);
  assert.equal(p.cash, 6);
  assert.ok(s.events.some(([, m]) => m.includes("opium")));
  act(s, "work 0");
  assert.equal(p.cash, 18);
  assert.equal(b.lastShift.opening - b.lastShift.closing, 12);
  assert.ok(
    s.events.some(
      ([, m]) => m === "Night Jar paid Kit Finch 12d for bootleg liquor",
    ),
  );
  for (const cmd of [
    "work 0",
    "join 1",
    "work 0",
    "buy 0",
    "work 0",
    "wait 52",
  ])
    act(s, cmd);
  assert.equal(p.record, 1);
  assert.equal(b.shares[0], 25);
  assert.ok(s.events.some(([, m]) => m.includes("dividend")));
  save(s, path);
  const restored = load(path);
  assert.deepEqual(restored, s);
  for (const cmd of ["buy 0", "buy 0", "hire 0", "wait 1"]) {
    act(s, cmd);
    act(restored, cmd);
  }
  assert.deepEqual(restored, s);
  assert.equal(b.owner, 0);
  assert.ok(staff(s, b).length);
  assert.equal(census(s).money, opening.money);
  console.log(
    `Week ${s.week} · ${p.name} controls ${b.shares[0]}% of ${business(s, b)} and has ${p.cash}d in personal savings. The court has recorded ${p.record} convictions.`,
  );
  return restored;
}
test("ordinary career repeats across disk reload and continuation", () => {
  const dir = mkdtempSync(tmpdir() + "/ledger-");
  try {
    assert.deepEqual(campaign(dir + "/a"), campaign(dir + "/b"));
  } finally {
    rmSync(dir, { recursive: true });
  }
});
test("failed firms leave other jobs and funded reopening intact", () => {
  const s = start(),
    before = census(s);
  for (const b of s.firms.slice(0, 3)) {
    pay(b,s.court,b.cash,"controlled failure shock");
    b.stock = {};
  }
  act(s, "wait 1");
  assert.equal(census(s).open, 11);
  act(s, "work 3");
  act(s, "wait 52");
  assert.ok(s.firms.slice(0, 3).every((b) => !b.closed));
  for (const firm of s.firms.slice(0, 3))
    assert.ok(
      s.events.some(([, msg]) => msg.endsWith("reopened " + firm.name)),
    );
  assert.equal(census(s).money, before.money);
  assert.ok(census(s).employed >= 17400);
});
test("allegiance constrains work, study unlocks fraud and credit is collected", () => {
  const s = start();
  for (const cmd of ["work 0", "work 0", "join 1"]) act(s, cmd);
  const snapshot = structuredClone(s);
  assert.throws(() => act(s, "work 1"));
  assert.throws(() => act(s, "work 5"));
  assert.deepEqual(s, snapshot);
  for (const cmd of ["leave", "loan", "study", "work 5", "wait 10"])
    act(s, cmd);
  assert.equal(s.people[0].debt, 0);
  assert.equal(s.people[0].house, 0);
});

function play(s, ...commands) {
  for (const cmd of commands) act(s, cmd);
}
test("Cargo conviction costs a post. Kit can change career and return after suspension", () => {
  const s = start(),
    p = s.people[0],
    before = census(s);
  play(s, "work 0", "work 0", "join 1", "apply 0");
  assert.throws(() => act(s, "ship"));
  play(s, "wait 2");
  assert.equal(p.rank, 1);
  assert.throws(() => act(s, "host"));
  play(s, "ship", "ship", "ship");
  assert.equal(p.job, null);
  assert.equal(p.barred, 2);
  assert.equal(s.firms[0].shipped, 6);
  assert.throws(() => act(s, "apply 0"));
  play(s, "leave", "work 10", "work 10", "apply 10", "wait 2");
  assert.equal(p.job, 10);
  assert.equal(p.rank, 1);
  play(s, "resign", "work 0", "join 1", "apply 0");
  assert.equal(p.job, 0);
  assert.equal(census(s).money, before.money);
});
test("A qualified tables worker can host but cannot dispatch stock", () => {
  const s = start(),
    money = census(s).money;
  play(s, "work 3", "work 3", "join 1", "apply 3", "wait 2");
  assert.throws(() => act(s, "host"));
  assert.throws(() => act(s, "ship"));
  play(s, "study", "host");
  const match = s.events.find(
    (e) => e[2].kind === "tournament" && e[2].actors.includes(0),
  );
  assert.ok([-70, 90].includes(match[2].net));
  assert.equal(census(s).money, money);
});
test("Family, delegated management and commercial crossings share the normal ledger", () => {
  const s = start(),
    money = census(s).money;
  play(s, "work 0", "work 0", "join 1", "apply 0", "wait 2", "study", "wait 3");
  assert.equal(s.firms[0].deputy, 0);
  // A real meeting is necessary; prior trust does not imply co-location.
  const partner=s.people[1],p=s.people[s.playerId],places=['market','garden','reading-room'];
  for(let i=0;i<300&&!available(s,partner);i++){
    const d=calendar(s);
    if(d.dayUnit<24||d.dayUnit>=88||p.schedule.awake>=5)directAct(s,'sleep 4h');
    else if(i%2===0)directAct(s,'idle 1h');
    else directAct(s,'go '+places[Math.floor(i/2)%3]);
  }
  assert.ok(available(s,partner));assert.equal(partner.locationWard,p.locationWard);
  play(s, "marry 1", "adopt", "wait 52");
  const ward = s.people[s.people[0].children[0]];
  assert.equal(ward.school, 1);
  assert.deepEqual(ward.parents, [0, 1]);
  play(s, "buy 0", "buy 0", "buy 0", "hire 0", "expand 0", "wait 5");
  for(let i=0;i<8&&s.firms[0].asset.project;i++)play(s,"wait 1");
  assert.equal(s.firms[0].asset.level, 2);
  assert.throws(() => act(s, "harbour 0"));
  play(s, "wait 52", "central 0", "wait 32", "harbour 0", "wait 52");
  for(let i=0;i<52&&s.crossings.length<3;i++)play(s,"wait 1");
  assert.equal(s.crossings.length, 3);
  const dir = mkdtempSync(tmpdir() + "/bridges-");
  try {
    save(s, dir + "/save");
    const copy = load(dir + "/save");
    for (const world of [s, copy]) {
      play(world, "toll harbour 10", "wait 1");
      assert.equal(world.crossings[2].used, 0);
      play(world, "toll harbour 1", "wait 1");
      assert.equal(world.crossings[2].used, 48);
      assert.equal(census(world).money, money);
    }
    assert.deepEqual(s, copy);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("Years of ordinary waiting preserve accounts, jobs, living titles and archived estates", () => {
  const s = start(),
    money = census(s).money;
  for (let year = 1; year <= (process.env.LEDGER_LONG ? 200 : 20); year++) {
    advanceWorld(s,52);
    assert.equal(census(s).money, money);
    for(const route of s.transport.routes){
      assert.equal(Object.values(route.shares).reduce((x,y)=>x+y,0),100);
      for(const id of Object.keys(route.shares))if(id!=='public')assert.ok(s.people[id]&&!s.people[id].dead,'No dead transit titleholder');
    }
    for (const b of s.firms) {
      assert.equal(
        Object.values(b.shares).reduce((x, y) => x + y, 0),
        100,
      );
      assert.ok(s.people[b.owner].rep);
      for (const id of Object.keys(b.shares)) assert.ok(s.people[id].rep);
      if (b.deputy != null) assert.equal(s.people[b.deputy].job, b.id);
    }
  }
  if(s.government)console.log("Civic audit "+JSON.stringify({week:s.week,localTreasury:s.government.cash,town:s.town.cash,outside:s.federal.cash+s.region.cash,paid:s.government.paid,taxes:s.government.taxes,subsidies:s.government.subsidies,aid:s.government.aid,debt:s.government.loans,foreignTaxes:s.government.foreignTaxes||0,order:s.government.history.at(-1)?.order,publicJobs:s.people.filter(p=>!p.dead&&!p.departed&&p.civicJob).length,deadCash:s.people.filter(p=>p.dead).reduce((n,p)=>n+p.cash,0),money:census(s).money}));
  const count = (kind) => s.events.filter((e) => e[2].kind === kind).length;
  assert.ok(count("birth") && count("estate") && count("reopening"));
  assert.ok(census(s).named > 0);
  console.log(
    `By week ${s.week}, Blackwater recorded ${count("birth")} births, ${count("estate")} deaths and ${count("marriage")} marriages. Businesses reopened ${count("reopening")} times. The town treasury holds ${s.town.cash}d.`,
  );
});
