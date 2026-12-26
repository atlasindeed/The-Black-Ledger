import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from './campaign-start.mjs';
import { act, actWorkshop, advanceWorld, census } from './game.mjs';
import { potteryScenario } from './entry-scenario.mjs';
import { ordinaryCoarseCandidate } from './ordinary-opportunity.mjs';
import { offers, publishOrders } from './workshops.mjs';
import { save, load } from './save.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { employmentConflicts } from './employment.mjs';

function campaign(seed, workers = 1) {
  return startCampaign(seed, { extraIndustries: potteryScenario(workers), competitiveWorkshops: true });
}
function shopping(seed) {
  const s = campaign(seed),
    p = s.people[0];
  assert.equal(p.cash, 6);
  assert.throws(() => act(s, 'makers'));
  for (const cmd of ['go market', 'work 12', 'work 12']) act(s, cmd);
  for (let i = 0; i < 12; i++) {
    act(s, 'next');
    if (p.locationWard !== 3) act(s, 'go market');
    const goods = offers(s, p).filter((x) => x.stock);
    if (['footwear', 'earthenware'].every((k) => goods.some((x) => x.product === k))) return s;
  }
  assert.fail('No simultaneous funded offers');
}
for (const seed of [1851, 1853]) {
  test('real founding and same timed player and NPC counter in ' + seed, () => {
    const s = shopping(seed),
      p = s.people[0],
      money = census(s).money;
    act(s, 'idle 5h');
    const npc = s.people.find(
      (q) =>
        q !== p &&
        q.rep &&
        q.cash >= 10 &&
        offers(s, q).some((x) => x.product === 'earthenware' && x.stock) &&
        !q.schedule?.current,
    );
    assert.ok(npc);
    const before = s.clock.units;
    const shoe = offers(s, p).find((x) => x.product === 'footwear' && x.stock);
    assert.throws(() => act(s, 'buyfrom ' + shoe.facility + ' footwear'));
    act(s, 'makers');
    actWorkshop(s, npc, 'makers');
    const vessel = npc.makerVisit.list.find((x) => x.product === 'earthenware' && x.stock);
    // An ordinary legacy counter purchase must post to the same books.
    for (const command of ['buygear footwear', 'buyshoes']) {
      const branch = structuredClone(s);
      const sold = branch.industry.facilities[shoe.facility].workshop.sold;
      const r = act(branch, command);
      assert.equal(r.paid, shoe.price);
      assert.equal(branch.industry.facilities[shoe.facility].workshop.sold, sold + 1);
      assert.equal(census(branch).money, money);
    }
    const broke = structuredClone(s);
    broke.people[0].cash = 0;
    const beforeFailure = JSON.stringify(broke);
    assert.throws(() => act(broke, 'buyfrom ' + shoe.facility + ' footwear'), /funded/);
    assert.equal(JSON.stringify(broke), beforeFailure);
    // Both shoppers saw the same shelf. Let the NPC clear it first.
    const race = structuredClone(s),
      cmd = 'buyfrom ' + vessel.facility + ' ' + vessel.product;
    assert.ok(npc.cash >= vessel.price * vessel.stock);
    for (let i = 0; i < vessel.stock; i++) actWorkshop(race, race.people[npc.id], cmd);
    const settled = JSON.stringify(race);
    assert.throws(() => act(race, cmd), /funded/);
    assert.equal(JSON.stringify(race), settled);
    const file = mkdtempSync(join(tmpdir(), 'workshops-'));
    try {
      save(s, file + '/save');
      const copy = load(file + '/save');
      assert.equal(JSON.stringify(copy), JSON.stringify(s));
      for (const world of [s, copy]) {
        for (const [person, q] of [
          [p, shoe],
          [npc, vessel],
        ]) {
          const buyer = world.people[person.id],
            f = world.industry.facilities[q.facility],
            cash = buyer.cash,
            stock = f.stock[q.product],
            till = f.cash;
          const cmd = 'buyfrom ' + f.id + ' ' + q.product;
          const receipt = buyer === world.people[0] ? act(world, cmd) : actWorkshop(world, buyer, cmd);
          assert.equal(receipt.price, q.price);
          assert.equal(buyer.cash, cash - q.price);
          assert.equal(f.stock[q.product], stock - 1);
          assert.equal(f.cash, till + q.price);
          assert.equal(buyer.durables.at(-1).origin.facility, f.id);
        }
        assert.equal(census(world).money, money);
        assert.equal(world.clock.units, before + 6);
        console.log(seed, world.people[0].durables.at(-1).sellerName, npc.name, vessel.seller);
      }
      assert.equal(JSON.stringify(s), JSON.stringify(copy));
      const missing = offers(s, p).find((x) => !x.stock);
      assert.ok(missing);
      const snapshot = JSON.stringify(s);
      assert.throws(() => act(s, 'buyfrom ' + missing.facility + ' ' + missing.product));
      assert.equal(JSON.stringify(s), snapshot);
    } finally {
      rmSync(file, { recursive: true, force: true });
    }
  });
  test('competing funded production, refusal and reconciled input and output in ' + seed, () => {
    const s = campaign(seed),
      money = census(s).money;
    advanceWorld(s, 14);
    assert.equal(census(s).money, money);
    assert.deepEqual(employmentConflicts(s), []);
    assert.ok(s.workshops.decisions.some((q) => q.decision === 'declined' && q.worker));
    for (const k of ['footwear', 'earthenware']) {
      const firms = s.industry.facilities.filter((f) => f.workshop?.item === k);
      assert.ok(firms.filter((f) => f.workshop.sold && f.workshop.wages).length > 1, k);
      for (const f of firms) {
        const b = f.workshop;
        assert.equal(
          b.inputs - b.made / (f.footwear ? 2 : 1),
          f.stock[f.footwear ? 'leather' : 'pottery material lots'],
        );
        assert.equal(
          b.made - b.sold,
          Object.values(f.stock).reduce((a, n) => a + n, 0) -
            f.stock[f.footwear ? 'leather' : 'pottery material lots'],
        );
        assert.equal(
          b.wages,
          Object.values(b.paid).reduce((a, n) => a + n, 0),
        );
      }
    }
  });
}
test('ordinary ample clay processor does not trigger speculative competitors', () => {
  const s = campaign(1851, 5);
  advanceWorld(s, 5);
  assert.equal(s.workshops.board.earthenware.missed, 0);
  assert.ok(!s.industry.facilities.some((f) => f.workshop?.item === 'earthenware'));
});

test('no opening without both a shell and another consenting adult', () => {
  const original = campaign(1851);
  const full = structuredClone(original);
  for (const site of full.propertySites.sites.filter(
    (x) => x.ward === full.wards[3].name && x.occupant == null,
  ))
    site.project = 'reserved';
  const short = structuredClone(original);
  const pool = short.people.filter((p) => p.homeWard === 3 && ordinaryCoarseCandidate(short, p));
  for (const p of pool.slice(1)) p.sick = true;
  for (const s of [full, short]) {
    const cash = s.people.map((p) => p.cash);
    publishOrders(s, 'footwear', 10, 10);
    assert.deepEqual(
      s.people.map((p) => p.cash),
      cash,
    );
    assert.equal(s.workshops.history.length, 0);
  }
  const willing = structuredClone(original);
  publishOrders(willing, 'footwear', 10, 10);
  assert.ok(willing.workshops.history.length);
  for (const f of willing.industry.facilities.filter((f) => f.workshop)) {
    assert.equal(f.workers.length, 1);
    assert.notEqual(f.workers[0], f.owner);
    const owner = willing.people[f.owner];
    assert.equal(original.people[f.owner].cash - owner.cash, 40);
    assert.equal(f.cash, 40);
    assert.ok(owner.workshopTime.units >= 5);
  }
});
