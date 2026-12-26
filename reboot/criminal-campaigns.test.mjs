import test from "node:test";
import assert from "node:assert/strict";
import { start, act, census } from "./game.mjs";
import { enableAssociationWorld } from "./association-world.mjs";
import { enablePremiseWorld } from "./premise-world.mjs";
import { contractOptions } from "./obligations.mjs";
function campaign() {
  const s = start();
  s.criminalMarkets = s.incidentResponsePolicy = true;
  enableAssociationWorld(s);
  enablePremiseWorld(s);
  const money = census(s).money;
  function play(commands) {
    for (const cmd of commands.split(",")) {
      const result = act(s, cmd);
      assert.ok(!result?.forcedRest, cmd);
      assert.equal(census(s).money, money, cmd);
    }
  }
  return { s, p: s.people[0], play };
}
test("from no cash after bread to lieutenant, syndicate control and a staffed corporate parlor", () => {
  const { s, p, play } = campaign();
  play("go market,buybread 2");
  assert.equal(p.cash, 0);
  play("work 0,work 0,join 1,apply 0,sleep 8h,study,wait 5");
  assert.equal(p.rank, 2);
  assert.equal(p.service, 5);
  play("claim,recruit 11");
  // A newly founded venue must occupy an actual site and its founder must
  // visit that ward; remote founding was an accidental bypass.
  assert.throws(() => act(s, "branch hashish 1"), /Visit the selected ward/);
  while (p.locationWard !== 1) play("walk 1");
  play("branch hashish 1,hire 14,order 14 6,supply 14 on,wait 4");
  const g = s.orgs[1],
    b = s.firms[14];
  assert.equal(g.leader, p.id);
  assert.equal(b.org, g.id);
  assert.ok(b.corporate);
  assert.ok(b.statement.spent.payroll > 0 && b.sales > 0);
  console.log(
    g.name,
    b.name,
    b.sales,
    b.statement.spent.payroll,
    g.cash,
    p.cash,
  );
});
test("a hashish trader buys an omnibus stake, then suffers a real closure", () => {
  const { s, p, play } = campaign();
  play(
    "loan,purchase hashish 6,sell hashish 6,purchase hashish 10,sell hashish 10,sleep 8h,found hashish 2,hire 14,order 14 6,supply 14 on,next",
  );
  const b = s.firms[14];
  assert.equal(b.owner, p.id);
  assert.ok(b.sales);
  assert.throws(() => act(s, "transitbuy 0"), /adequate funds/);
  play("purchase hashish 8,sell hashish 8,transitbuy 0");
  assert.equal(s.transport.routes[0].shares[p.id], 25);
  play("wait 10");
  assert.ok(b.closed);
  console.log(b.name, b.closureReason, p.cash, s.transport.routes[0].name);
});
test("a collector spends time, a rival disputes the claim and the railway pays", () => {
  const { s, p, play } = campaign();
  play("work 0,work 0,join 1,protect 10");
  while (p.locationWard !== 4) play("walk 4");
  const u = s.clock.units;
  play("cover 10");
  assert.equal(s.clock.units - u, 8);
  assert.throws(() => act(s, "cover 10"));
  play("next");
  assert.ok(s.events.some((e) => e[2].kind === "territory dispute"));
  assert.ok(s.events.some((e) => e[2].kind === "collection" && e[2].cut === 2));
});
test("two missed obligations cost the syndicate compensation and the contract", () => {
  const { s, play } = campaign();
  play("work 0,work 0,join 1,protect 10,idle 168h,idle 168h");
  assert.equal(s.firms[10].contract, undefined);
  assert.equal(
    s.events.filter(
      (e) => e[2].kind === "contract refusal" && e[2].refund === 6,
    ).length,
    2,
  );
});
test("an officer can delegate and the member actually travels and earns commission", () => {
  const { s, p, play } = campaign();
  play(
    "work 0,work 0,join 1,apply 0,sleep 8h,study,wait 5,claim,recruit 11,protect 10",
  );
  assert.ok(
    contractOptions(s, p).some((o) => o.command === "assigncover 10 11"),
  );
  play("assigncover 10 11,next");
  assert.ok(
    s.events.some(
      (e) => e[2].kind === "duty completed" && e[2].actors[0] === 11,
    ),
  );
  assert.ok(
    s.events.some(
      (e) =>
        e[2].kind === "collection" && e[2].actors[0] === 11 && e[2].cut === 2,
    ),
  );
});
