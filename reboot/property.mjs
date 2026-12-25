import { pay } from "./market.mjs";
import { event } from "./lives.mjs";

// Project spending is paid on commission. Title and upkeep stay with the firm.
const plans = {
  expand: { cost: 120, materials: 4, weeks: 4, upkeep: 4 },
  central: { cost: 1200, materials: 12, weeks: 12, upkeep: 12, capacity: 24 },
  harbour: { cost: 2400, materials: 20, weeks: 20, upkeep: 20, capacity: 48 },
};
export function commission(s, b, kind) {
  const plan = plans[kind];
  if (!b || b.closed || b.owner !== s.playerId || b.asset.project)
    throw Error("Need operating control and a free building crew");
  const crossing = kind !== "expand";
  if (
    crossing &&
    (s.crossings.some((c) => c.kind === kind) ||
      s.firms.some((f) => f.asset.project?.kind === kind) ||
      (kind === "harbour" && s.crossings.length < 2))
  )
    throw Error(
      "Build the central bridge first. Each site can be claimed once",
    );
  if (!crossing && b.asset.level >= 3) throw Error("Site at capacity");
  const treasury = crossing
    ? Math.min(300, Math.max(0, b.cash - 100))
    : plan.cost;
  const equity = plan.cost - treasury;
  if (
    b.cash < treasury ||
    s.people[s.playerId].cash < equity ||
    (s.region.stock.timber || 0) < plan.materials
  )
    throw Error(
      "Need " +
        plan.cost +
        "d including " +
        equity +
        "d personal capital and " +
        plan.materials +
        " timber",
    );
  pay(s.people[s.playerId], b, equity);
  pay(b, s.region, plan.materials * 10);
  s.region.stock.timber -= plan.materials;
  pay(
    b,
    s.wards.find((w) => w.name === b.ward),
    plan.cost - plan.materials * 10,
  );
  b.asset.project = { kind, weeks: plan.weeks };
  event(
    s,
    b.name + " commissioned " + kind + " works for " + plan.cost + "d",
    "project",
    [b.owner],
    { firm: b.id, equity, kindOfWork: kind },
  );
}
export function build(s, b, working) {
  const project = b.asset.project;
  if (!project || !working || --project.weeks) return;
  const { kind } = project;
  if (kind === "expand") b.asset.level++;
  else
    s.crossings.push({
      kind,
      firm: b.id,
      capacity: plans[kind].capacity,
      toll: 2,
    });
  b.rent += plans[kind].upkeep;
  b.asset.project = null;
  event(
    s,
    b.name + " completed " + kind + " works",
    "construction",
    [b.owner],
    { firm: b.id },
  );
}
export function route(s) {
  // Ward traffic chooses the cheapest combination of delay and toll.
  let demand = 60;
  for (const c of s.crossings) c.used = 0;
  const delay = { crown: 7, central: 3, harbour: 1 };
  const cost = (c) => delay[c.kind] + c.toll;
  for (const c of [...s.crossings].sort((a, b) => cost(a) - cost(b))) {
    const b = s.firms[c.firm];
    if (b?.closed) continue;
    c.used = Math.min(
      demand,
      c.capacity,
      Math.floor(s.town.cash / (c.toll || 1)),
    );
    if (b) pay(s.town, b, c.used * c.toll);
    demand -= c.used;
  }
}
