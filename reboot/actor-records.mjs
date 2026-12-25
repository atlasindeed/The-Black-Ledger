// Shared actor record helpers. No imports of career, clock or lifecycle domains.
export function event(s, msg, kind = "news", actors = [], facts = {}) {
  s.events.push([s.week, msg, { kind, actors, ...(s.clock ? { block: s.clock.elapsed, unit:s.clock.units??s.clock.elapsed*16 } : {}), ...facts }]);
}
// Neighborly LifeEvent.get_probability: zero veto, negative abstention.
export function chance(base, ...scores) {
  if (scores.includes(0)) return 0;
  const votes = [base, ...scores.filter((v) => v > 0)];
  return votes.reduce((a, b) => a + b) / votes.length;
}
export function bond(p, q, d) {
  if (p === q) return;
  p.trust??={};q.trust??={};
  for (const [a, b] of [
    [p, q],
    [q, p],
  ])
    a.trust[b.id] = (a.trust[b.id] || 0) + d;
}
