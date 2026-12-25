import test from "node:test";
import assert from "node:assert/strict";
import { start, act, census } from "./game.mjs";
function shop(line) {
  const s = start();
  s.criminalMarkets = true;
  for (const cmd of [
    "loan",
    "purchase hashish 6",
    "sell hashish 6",
    "found " + line + " 1",
    "walk 1",
  ])
    act(s, cmd);
  return s;
}
test("dutied import uses the existing carrier and conversion preserves chain balances", () => {
  const s = shop("opium"),
    b = s.firms[14],
    c = s.industry.chains.find((c) => c.id === "apothecary");
  const carrier = s.industry.facilities[c.facilities.at(-2)],
    money = census(s).money,
    before = carrier.stock[c.raw],
    tax = s.government.taxes;
  assert.throws(() => act(s, "refine 14"));
  act(s, "importlot 14");
  assert.equal(carrier.stock[c.raw], before - 1);
  assert.equal(c.rawExports, 1);
  assert.equal(s.government.taxes, tax + 2);
  act(s, "refine 14");
  assert.equal(b.stock.opium, 1);
  assert.equal(c.rawExports, 0);
  assert.equal(
    c.opening + c.created,
    c.converted +
      c.facilities.reduce(
        (n, id) => n + (s.industry.facilities[id].stock[c.raw] || 0),
        0,
      ),
  );
  assert.equal(census(s).money, money);
});
test("an undutied import creates exposure and a finite laudanum stock", () => {
  const s = shop("laudanum"),
    p = s.people[0],
    heat = p.heat,
    tax = s.government.taxes;
  act(s, "smuggle 14");
  assert.ok(p.heat > heat);
  assert.equal(s.government.taxes, tax);
  act(s, "compound 14");
  assert.equal(s.firms[14].stock.laudanum, 1);
  assert.ok(p.cases.length > 0);
});
test("same named commodity in a licensed district avoids a criminal charge", () => {
  const s = start();
  s.criminalMarkets = true;
  act(s, "purchase laudanum 1");
  act(s, "go reading-room");
  act(s, "sell laudanum 1");
  assert.equal(s.people[0].heat, 0);
  assert.equal(s.people.filter((p) => p.consumption?.laudanum).length, 1);
});
