// Ordinary commands only. No grants, clock jumps, actor edits or chosen deaths.
import { start, act, census } from "./game.mjs";
import { startCampaign } from "./campaign-start.mjs";
import { save, load } from "./save.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const digest = (s) =>
  createHash("sha256").update(JSON.stringify(s)).digest("hex");
let s = startCampaign();
const money = census(s).money,
  founder = s.playerId;
for (const cmd of [
  "loan",
  "purchase hashish 6",
  "sell hashish 6",
  "purchase hashish 10",
  "sell hashish 10",
  "sleep 8h",
  "found hashish 2",
  "hire 14",
  "order 14 6",
  "supply 14 on",
  "sleep 8h",
  "adopt",
])
  assert.ok(!act(s, cmd)?.forcedRest);
const ward = s.people[founder].children.at(-1),
  dir = mkdtempSync(join(tmpdir(), "dynasty-"));
console.log(
  s.people[founder].name,
  "adopted",
  s.people[ward].name,
  s.people[ward].age,
);
try {
  for (
    let year = 1;
    year <= 100 && !s.gameOver && s.playerId === founder;
    year++
  ) {
    act(s, "wait 52");
    assert.equal(census(s).money, money);
    if (year === 1 || year % 10 === 0) {
      const file = join(dir, "ledger.json");
      save(s, file);
      const hash = digest(s);
      s = load(file);
      assert.equal(digest(s), hash);
      console.log(
        "Year",
        year,
        "week",
        s.week,
        "owner",
        s.people[s.firms[14].owner].name,
        "money",
        money,
      );
    }
  }
  const events = s.events.filter(
    (e) =>
      e[2].actors?.includes(founder) &&
      ["estate", "player succession", "game over"].includes(e[2].kind),
  );
  console.log(
    events.map((e) => e[1]),
    "week",
    s.week,
    "owner",
    s.people[s.firms[14].owner].name,
    "game over",
    s.gameOver,
  );
  if (s.playerId !== founder) {
    act(s, "next");
    assert.equal(census(s).money, money);
    console.log("Continued as", s.people[s.playerId].name);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
