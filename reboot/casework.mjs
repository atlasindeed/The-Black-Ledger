// Blackwater public docket. A paid office can take one case during its
// existing working week. Vacancies and unpaid roles leave a waiting list.
import { event, bond } from "./actor-records.mjs";
import { exposure } from "./careers.mjs";
import { roll } from "./encounters.mjs";
import { clockUnits, UNITS_PER_WEEK } from "./action-time.mjs";
import { pay } from "./market.mjs";
const live = (p) => p && !p.dead && !p.departed;
export function restrict(s, p, weeks, reason) {
  p.restrictedUntil = Math.max(
    p.restrictedUntil || 0,
    clockUnits(s) + weeks * UNITS_PER_WEEK,
  );
  p.restriction = reason;
  p.barred = Math.max(p.barred || 0, weeks);
  event(
    s,
    p.name +
      " entered " +
      reason +
      " for " +
      weeks +
      (weeks === 1 ? " week." : " weeks."),
    reason,
    [p.id],
    { weeks, until: p.restrictedUntil },
  );
}
export function sentence(s, p, record) {
  const judgment = p.justiceCases.at(-1);
  record.status = "convicted";
  record.judgment = judgment.id;
  judgment.custodyWeeks = record.term;
  restrict(s, p, record.term, "imprisonment");
}
export function hearCases(s, staff) {
  if (!s.publicIncidents) return;
  const roles = {
    unresolved: "constable",
    investigation: "attorney",
    charged: "magistrate",
  };
  for (const c of s.publicIncidents) {
    const role = roles[c.status];
    if (!role) continue;
    const p = s.people[c.actor],
      victim = s.people[c.subject];
    if (!live(p)) {
      c.status = "closed without judgment";
      continue;
    }
    const i = staff.findIndex(
      (r) => r.civicJob === role && r !== p && r !== victim && live(r),
    );
    if (i === -1) continue;
    const official = staff.splice(i, 1)[0];
    (c.proceedings ??= []).push({ role, person: official.id, week: s.week });
    if (role === "constable") c.status = "investigation";
    else if (role === "attorney")
      c.status = roll(s, 2) === 1 ? "charged" : "unsolved";
    else if (roll(s, 2) === 1) {
      exposure(s, p, 8, c.charge, s.wards[c.ward].name);
      sentence(s, p, c);
      if (c.amount && live(victim)) {
        c.restitution = pay(p, victim, Math.min(c.amount, p.cash));
        p.justiceCases.at(-1).restitution = c.restitution;
      }
    } else c.status = "acquitted";
    const named = ["charged", "convicted", "acquitted"].includes(c.status);
    event(
      s,
      official.name +
        " (" +
        role +
        ") · " +
        c.charge +
        " involving " +
        victim.name +
        " · " +
        c.status +
        (named ? " · " + p.name : "") +
        ".",
      "proceeding",
      [official.id, c.subject, ...(named ? [p.id] : [])],
      { status: c.status, charge: c.charge },
    );
  }
}
export const pleas = { perjury: "perjury", obstruct: "obstruction of justice" };
export function pleaOptions(s, p, clerk) {
  if (!clerk) return [];
  return Object.entries(pleas)
    .filter(([k]) =>
      s.publicIncidents?.some(
        (c) =>
          c.actor === p.id &&
          c.status === (k === "perjury" ? "charged" : "investigation") &&
          !c.plea,
      ),
    )
    .map(([command, label]) => ({
      command,
      label: label + " · " + clerk.name + ", municipal clerk · 1 hour",
    }));
}
export function plead(s, p, cmd, q) {
  const c = s.publicIncidents.find(
    (c) =>
      c.actor === p.id &&
      c.status === (cmd === "perjury" ? "charged" : "investigation") &&
      !c.plea,
  );
  if (!c) return;
  c.plea = { clerk: q.id, week: s.week, kind: cmd, accepted: roll(s, 2) === 1 };
  if (c.plea.accepted) {
    c.status = "unsolved";
    s.government.trustLoss = (s.government.trustLoss || 0) + 1;
  } else {
    bond(p, q, -2);
    exposure(s, p, 8, pleas[cmd], "municipal desk");
  }
  event(
    s,
    p.name +
      " · " +
      pleas[cmd] +
      " before " +
      q.name +
      " · " +
      (c.plea.accepted
        ? "the case remains unsolved."
        : "the clerk refused the filing."),
    "plea",
    [p.id, q.id],
    { charge: c.charge },
  );
}
