import test from "node:test";
import assert from "node:assert/strict";
import { start, act, census } from "./game.mjs";
import { publicDeskSlot } from "./public-desk.mjs";
import { encounter } from "./encounters.mjs";
function account() {
  const s = start(),
    p = s.people[0];
  s.criminalMarkets = true;
  for (const cmd of [
    "loan",
    "purchase hashish 6",
    "sell hashish 6",
    "found hashish 2",
    "go reading-room",
    "sleep 8h",
  ])
    act(s, cmd);
  for (let i = 0; i < 100 && !publicDeskSlot(s, p); i++) act(s, "idle 15m");
  assert.ok(publicDeskSlot(s, p));
  return s;
}
test("one actual municipal policy pays against one settled damage loss; repairs reduce capacity", () => {
  const s = account(),
    b = s.firms[14],
    g = s.government,
    cash = g.cash,
    money = census(s).money;
  const policy = act(s, "insure 14");
  assert.equal(g.cash, cash + 8);
  assert.throws(() => act(s, "indemnity 14"));
  encounter(s, s.people[1], "damage", 14);
  assert.equal(b.damageWeeks, 1);
  const result = act(s, "indemnity 14");
  assert.equal(result.official, policy.official);
  assert.equal(result.amount, 12);
  assert.equal(g.cash, cash - 4);
  assert.throws(() => act(s, "indemnity 14"));
  assert.equal(census(s).money, money);
});
test("a fraudulent grant creates an actual liability, and restitution reverses the treasury loss", () => {
  const s = account(),
    b = s.firms[14],
    money = census(s).money;
  act(s, "insure 14");
  const cash = s.government.cash;
  const receipt = act(s, "insurancefraud 14");
  assert.equal(receipt.balance, 32);
  assert.equal(s.government.cash, cash - 32);
  assert.throws(() => act(s, "insurancefraud 14"));
  act(s, "repayclaim 14");
  assert.equal(receipt.balance, 0);
  assert.equal(s.government.cash, cash);
  assert.equal(census(s).money, money);
  assert.equal(b.filings.length, 3);
});
