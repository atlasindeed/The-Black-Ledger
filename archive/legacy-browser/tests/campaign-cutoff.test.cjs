const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../src/simulation/simulation.js');

test('1-6.1.3, 3-3.3.3, 4-6.3, 5-15.4: terminal player commands reject without mutation', () => {
  const s = sim.freshCampaign();
  s.campaignEndDay = 1;
  assert.ok(sim.travel(s, 0, 1));
  assert.ok(sim.purchaseJourney(s, "person:player", 1, 0));
  s.people[1].place = s.people[0].place;
  s.relationships['0:1'] = { familiarity: 1, trust: 5, respect: 0, obligation: 12, lastDay: 0, debts: { 0: 12 } };
  assert.ok(sim.act(s, 0, 'shelter'));
  assert.equal(s.day, 1);
  assert.ok(sim.campaignFinished(s));
  // Existing notice and a payable loan exercise real mutating entrypoints.
  s.people[1].place = s.people[0].place;
  s.personalEvents.push({ id: 'qa-notice', day: s.day, type: 'confidence', person: 1, text: 'Test notice', status: 'open' });
  const saved = sim.migrateSave(s);
  const before = JSON.stringify(saved);
  for (const action of [
    () => sim.travel(saved, 0, 2),
    () => sim.travel(saved, 0, saved.people[0].place),
    () => sim.act(saved, 0, 'shelter'),
    () => sim.socialAct(saved, 0, 1, 'talk'),
    () => sim.repay(saved, 0, 1),
    () => sim.resolvePersonalEvent(saved, 'qa-notice'),
    () => sim.purchaseTransport(saved, 'public-road-0-1', 'person:player')
  ]) {
    assert.equal(action(), false);
    assert.equal(JSON.stringify(saved), before);
  }
  assert.equal(sim.purchaseJourney(saved, 'person:player', 1, 0), null);
  assert.equal(JSON.stringify(saved), before);
  assert.equal(sim.available(saved, 0, 'shelter'), false);
  assert.equal(sim.socialAvailable(saved, 0, 1, 'talk'), false);
});
