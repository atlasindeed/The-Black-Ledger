import { event, bond } from "./actor-records.mjs";
import { clockUnits, isOccupied, forced } from "./action-time.mjs";
import { travelPlan } from "./mobility.mjs";
import { pay } from "./market.mjs";

const assigned = (c) => c.delegate ?? c.agent;
const active = (s, b, p) =>
  b &&
  !b.closed &&
  b.contract?.scheduled &&
  s.orgs[b.contract.org]?.active &&
  p?.rep &&
  !p.dead &&
  !p.departed &&
  p.age >= 18 &&
  p.house === b.contract.org;
function due(s, b, p) {
  return (
    active(s, b, p) &&
    assigned(b.contract) === p.id &&
    b.contract.served !== s.week &&
    !p.barred &&
    !p.sick
  );
}
const local = (s, b, p) => s.wards[p.locationWard]?.name === b.ward;
function duty(s, b) {
  return {
    action: "contract duty",
    units: b.contract.kind === "protect" ? 8 : 4,
    site: b.id,
    week: s.week,
    org: b.contract.org,
  };
}
export function chooseDuty(s, p) {
  if (!p.house || !s.criminalMarkets || p.barred || p.sick) return;
  const b = s.firms.find((b) => due(s, b, p));
  if (!b) return;
  if (local(s, b, p)) return duty(s, b);
  return travelPlan(
    s,
    p,
    s.wards.findIndex((w) => w.name === b.ward),
  );
}
export function contractOptions(s, p) {
  if (
    !p.house ||
    p.sick ||
    p.barred ||
    isOccupied(p, clockUnits(s)) ||
    p.schedule?.awake >= 6 ||
    p.schedule?.fatigue >= 8
  )
    return [];
  const out = [];
  for (const b of s.firms) {
    if (!active(s, b, p) || b.contract.served === s.week) continue;
    const c = b.contract,
      g = s.orgs[c.org];
    if (due(s, b, p) && local(s, b, p))
      out.push({
        command: "cover " + b.id,
        label:
          g.name +
          " · " +
          (c.kind === "protect" ? "protection duty" : "collection duty") +
          " at " +
          b.name +
          " (" +
          b.market +
          ", " +
          b.ward +
          ") · " +
          duty(s, b).units * 15 +
          " min",
      });
    if (g.leader === p.id || p.rank === 2 || c.agent === p.id)
      for (const q of s.people) {
        if (
          !active(s, b, q) ||
          q.id === assigned(c) ||
          q.sick ||
          q.barred ||
          (q !== p && !(g.leader === p.id || p.rank === 2))
        )
          continue;
        out.push({
          command: "assigncover " + b.id + " " + q.id,
          label:
            g.name +
            " · assign " +
            q.name +
            " to " +
            b.name +
            " in " +
            b.ward +
            " · 30 min",
        });
      }
  }
  return out;
}
export function prepareDuty(s, p, line) {
  const [cmd, id, person] = line.trim().split(/\s+/),
    b = s.firms[Number(id)];
  if (
    forced(p) ||
    !contractOptions(s, p).some((o) => o.command === line.trim())
  )
    throw Error("Choose an available duty or a member under your authority");
  return cmd === "cover"
    ? duty(s, b)
    : {
        ...duty(s, b),
        action: "assign duty",
        member: Number(person),
        units: 2,
      };
}
export function finishDuty(s, p, a) {
  const b = s.firms[a.site],
    c = b?.contract,
    g = s.orgs[a.org];
  if (
    a.week !== s.week ||
    !active(s, b, p) ||
    c.org !== a.org ||
    c.served === s.week
  )
    return;
  if (a.action === "assign duty") {
    const q = s.people[a.member];
    if (!active(s, b, q) || q.barred || q.sick) return;
    c.delegate = q.id;
    event(
      s,
      p.name + " assigned " + q.name + " to " + b.name + " for " + g.name + ".",
      "duty assignment",
      [p.id, q.id],
      { firm: b.id, org: g.id },
    );
    return;
  }
  if (!due(s, b, p) || !local(s, b, p)) return;
  c.served = s.week;
  c.worker = p.id;
  event(
    s,
    p.name +
      " completed " +
      (c.kind === "protect" ? "protection" : "collection") +
      " duty at " +
      b.name +
      " for " +
      g.name +
      ".",
    "duty completed",
    [p.id, b.owner],
    { firm: b.id, org: g.id },
  );
}
// Called at the weekly boundary, after the calendar week has advanced.
export function collectable(s, b, c, g) {
  if (!c.scheduled) return true;
  const q = s.people[assigned(c)],
    owner = s.people[b.owner];
  const served =
    c.served === s.week - 1 && c.worker === q?.id && active(s, b, q);
  const rival = s.orgs[g.rival];
  const contested =
    rival?.active &&
    s.firms.some((f) => !f.closed && f.org === rival.id && f.ward === b.ward);
  const challenge = contested && (g.standing || 0) < (rival.standing || 0) + 1;
  if (served && b.cash >= 6) {
    g.standing = (g.standing || 0) + 1;
    if (challenge) {
      const cost = pay(g, b, Math.min(4, g.cash), "contract compensation");
      event(
        s,
        g.name +
          " met a dispute with " +
          rival.name +
          " over " +
          b.name +
          " and paid " +
          cost +
          "d compensation.",
        "territory dispute",
        [q.id, b.owner],
        { firm: b.id, cost, rival: rival.id },
      );
    }
    return true;
  }
  c.misses = (c.misses || 0) + 1;
  g.standing = (g.standing || 0) - 1;
  if (!served && active(s, b, q)) bond(q, owner, -1);
  const refund =
    !served && c.kind === "protect"
      ? pay(g, b, Math.min(g.cash, 6), "broken promise")
      : 0;
  event(
    s,
    b.name +
      " withheld payment from " +
      g.name +
      (served ? " for lack of funds." : " after missed duty.") +
      (refund ? " The business received " + refund + "d compensation." : "") +
      (c.misses >= 2 ? " The arrangement ended." : ""),
    "contract refusal",
    [b.owner, c.agent],
    { firm: b.id, org: g.id, refund },
  );
  if (c.misses >= 2 || !--c.left) delete b.contract;
  return false;
}
