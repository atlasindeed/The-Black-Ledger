import { replay as act, scheduledCommands } from "./replay-timing.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { start } from "./game.mjs";
import { timeline, describe } from "./story.mjs";
import { view } from "./guide.mjs";
import { expand } from "./words.mjs";

test("the ordinary portfolio story separates the proprietor, manager, rival and partner from the books", (t) => {
  const s = start();
  for (const line of readFileSync(
    new URL("./campaign.txt", import.meta.url),
    "utf8",
  )
    .trim()
    .split("\n")
    .slice(0, 29))
    act(s, line);
  const before = structuredClone(s);
  const story = timeline(s);
  assert.match(
    story,
    /Kit Finch founded Finch’s Hashish Parlor in the Rookery/,
  );
  assert.match(
    story,
    /Caleb Finch founded Finch’s Hashish Parlor \(branch 2\) in the Rookery/,
  );
  assert.match(
    story,
    /Nell Hart invested 40d in Finch’s Hashish Parlor in East Docks/,
  );
  assert.match(story, /Rookery 95d and recorded a conviction against Kit Bell/);
  assert.match(story, /16 packets of hashish unsold/);
  assert.doesNotMatch(
    story,
    /dispatch|Last settlement|Finch hashish 14|undefined|NaN/,
  );
  const output = [];
  t.mock.method(console, "log", (...args) => output.push(args.join(" ")));
  for (const line of [
    "people",
    "market",
    "groups",
    "map",
    "record",
    "portfolio",
    ...s.firms.map((b) => "inspect " + b.id),
  ])
    assert.equal(view(s, line), true);
  const pages = output.join("\n");
  assert.match(pages, /Kit Finch 75%, Nell Hart 25%/);
  assert.match(pages, /Paid 20d · Staff wages/);
  assert.match(pages, /Nell Wade ordered .*packets of hashish/);
  assert.doesNotMatch(pages, /Finch hashish 1[45]|undefined|NaN/);
  assert.equal(
    expand(s, "Finch hashish 14 closed"),
    "Finch’s Hashish Parlor in the Rookery closed",
  );
  assert.deepEqual(s, before);
});
test("street encounters name victims, goods, institutions and outstanding fines", () => {
  const s = start();
  for (const line of [
    "pickpocket 1",
    "theft 0",
    "robbery 1",
    "wait 2",
    "heist",
  ])
    act(s, line);
  const story = timeline(s);
  assert.match(story, /12d from Nell Hart/);
  assert.match(
    story,
    /1 case of bootleg liquor from Night Jar \(bootleg liquor tavern in East Docks\)/,
  );
  assert.match(
    story,
    /Cloud Rooms \(opium den in the Rookery\), run by Ada Shaw/,
  );
  assert.match(story, /Blackwater Mutual Bank/);
  assert.match(story, /owed 18d/);
  for (const row of s.events)
    assert.doesNotMatch(describe(s, row), /undefined|NaN/);
});

test("syndicate receipts distinguish the payer, treasury and collector", () => {
  const s = start();
  for (const cmd of "work 0,work 0,join 1,apply 0,study,wait 5,claim,recruit 11,dues 45,branch hashish 1,hire 14,order 14 6,supply 14 on,grant 14 50,racket 10,wait 3".split(
    ",",
  ))
    act(s, cmd);
  const story = timeline(s);
  assert.match(story, /took over as leader from Nell Hart/);
  assert.match(story, /Sable Union’s Hashish Parlor in East Docks/);
  assert.match(
    story,
    /Fen Railway \(freight railway in Iron Quarter\) paid Sable Union 110d in total. Kit Finch received \d+d in commissions/,
  );
});
