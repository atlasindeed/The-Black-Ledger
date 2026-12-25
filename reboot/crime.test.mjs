import { replay as act, scheduledCommands } from "./replay-timing.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { load } from "./save.mjs";
import { start, census, staff } from "./game.mjs";

const cash = census(start()).money;
// Launch the normal terminal against a new file, close it, then use the same file.
function play(...sessions) {
  const dir = mkdtempSync(tmpdir() + "/blackwater-"),
    file = dir + "/ledger";
  try {
    return sessions.map((commands) => {
      const output = execFileSync(
        process.execPath,
        [fileURLToPath(new URL("play.mjs", import.meta.url)), file, "--seed", "1851"],
        {
          input: scheduledCommands(commands.split(",")).join("\n") + "\nquit\n",
          encoding: "utf8",
        },
      );
      assert.doesNotMatch(output, /Rejected:/);
      const s = load(file);
      assert.equal(census(s).money, cash);
      for (const a of [...s.firms, ...s.people, s.region, s.town])
        for (const qty of Object.values(a.stock || {}))
          assert.ok(Number.isInteger(qty) && qty >= 0);
      return s;
    });
  } finally {
    rmSync(dir, { recursive: true });
  }
}
const events = (s, k) =>
  s.events.map((e) => e[2]).filter((e) => e.kind === k && e.actors.includes(0));

test("Street offender takes a case, loses in court and sells the same case after restart", () => {
  const [a, b, c] = play(
    "pickpocket 1,theft 0",
    "robbery 1,wait 2,heist,wait 2,sell liquor 1,record",
    "wait 2,heist,wait 2,heist,wait 2,heist,wait 2,heist",
  );
  assert.equal(events(a, "pickpocket")[0].amount, 12);
  assert.equal(a.people[0].stock["bootleg liquor"], 1);
  assert.ok(a.people[1].trust[0] < 0);
  assert.equal(b.people[0].stock["bootleg liquor"], 0);
  assert.deepEqual(
    b.people[0].cases.map((e) => e.offence),
    ["robbery", "heist"],
  );
  assert.equal(b.people[0].debt, 14);
  const observed=events(c,"heist");assert.ok(observed.length>0);
  const actualLoss=observed.reduce((n,e)=>n+(e.amount||0),0);
  assert.equal(c.bank.cash,2000-actualLoss);
});
const trading =
  "loan,purchase hashish 6,sell hashish 6,purchase opium 8,sell opium 8";
test("Merchant hires, stocks two competing lines, reinvests and adds staff", () => {
  const [a, b] = play(
    trading +
      ",found hashish 2,hire 14,order 14 8,price 14 19,supply 14 on,found opium 3,hire 15,order 15 5,price 15 24,supply 15 on,wait 2",
    "invest 15 65,wait 4,invest 15 100,hire 15,order 15 5,wait 1,market",
  );
  assert.ok(staff(a,a.firms[14]).length>0 && (a.firms[14].statement?.spent?.payroll||0)>0);
  assert.ok(staff(b,b.firms[15]).some(p=>!staff(a,a.firms[15]).some(q=>q.id===p.id)));
  for (const id of [14, 15]) {
    const f = b.firms[id];
    assert.equal(f.owner, 0);
    assert.ok(!f.closed && f.stock[f.market] > 0);
    assert.ok(events(b, "retail").some((e) => e.firm === id && e.amount > 0));
  }
  // The finer shared clock changes when autonomous entrants actually have
  // time and opportunity. Observe ordinary settlements for a bounded additional
  // quarter; do not create a rival or grant it assets to force the fixture.
  let weeks=0;
  while(weeks<13&&!b.firms.some(f=>f.owner!==0&&f.market==="hashish")&&!b.gameOver){act(b,"next");weeks++;}
  assert.equal(census(b).money,cash);
  assert.ok(b.firms.some((f) => f.owner !== 0 && f.market === "hashish"));
});
test("House officer takes leadership, deploys treasury, collects from the railway and leaves", () => {
  const [a, b, c] = play(
    "work 0,work 0,join 1,apply 0,study,wait 5,claim,recruit 11,dues 45",
    "branch hashish 1,hire 14,order 14 6,supply 14 on,grant 14 50,racket 10,wait 3,groups",
    "leave,wait 1",
  );
  assert.equal(a.orgs[1].leader, 0);
  assert.equal(a.people[11].house, 1);
  assert.equal(b.firms[14].corporate, true);
  assert.equal(
    events(b, "collection").reduce((n, e) => n + e.fee, 0),
    110,
  );
  assert.ok(b.orgs[1].cash > 0);
  assert.equal(c.people[0].house, 0);
  assert.notEqual(c.orgs[1].leader, 0);
  assert.equal(c.firms[14].owner, c.orgs[1].leader);
});
test("Mixed company, breakaway and dissolution keep title and cash accounted for", () => {
  const [a, b] = play(
    trading +
      ",purchase liquor 12,sell liquor 12,charter company FenCo,dues 40,branch freight 4,found hashish 2",
    "split Vale,leave",
  );
  assert.equal(a.firms[14].org, a.firms[15].org);
  assert.notEqual(a.firms[14].illicit, a.firms[15].illicit);
  assert.ok(events(b, "split").length);
  assert.equal(b.orgs.at(-1).active, false);
  assert.equal(b.firms[15].owner, 0);
});
test("One die determines the wager and rejected orders do not consume a turn or RNG", () => {
  const s = start(),
    copy = structuredClone(s);
  for (const cmd of [
    "bet 3 odd 7",
    "bet 3 red 1",
    "order 1 4",
    "pickpocket 0",
    "fraud 5",
    "heist",
    "purchase hashish -1",
  ]) {
    assert.throws(() => act(s, cmd));
    assert.deepEqual(s, copy);
  }
  act(s, "bet 3 even 3");
  const e = events(s, "wager")[0];
  assert.equal(e.won, e.die % 2 === 0);
  assert.equal(s.people[0].cash, e.won ? 9 : 3);
  assert.equal(census(s).money, cash);
});
test("Protection, extortion, directed fraud and the six-week limit settle against named parties", () => {
  const [a, b] = play("work 0,work 0,join 1,protect 10", "wait 6");
  assert.equal(a.firms[10].contract.kind, "protect");
  assert.equal(b.firms[10].contract, undefined);
  assert.equal(
    events(b, "collection").reduce((v, e) => v + e.fee, 0),
    36,
  );
  const [c] = play("work 0,work 0,study,fraud 11");
  assert.equal(events(c, "fraud")[0].amount, 45);
  const [d] = play("extort 10");
  assert.equal(events(d, "extort")[0].amount, 36);
  const [e] = play(
    "work 0,work 0,join 1,apply 0,study,wait 5,claim,assign 5 12,wait 4",
  );
  assert.ok(
    e.events.some(
      ([, m, f]) =>
        f.kind === "racket revenue" && f.customer === 12 && f.amount > 0,
    ),
  );
});
