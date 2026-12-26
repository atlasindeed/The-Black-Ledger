// All personal encounters are fictional card outcomes. Both participants
// spend the same period on the city clock before the result is posted.
import { clockUnits, isOccupied, venueAt } from "./action-time.mjs";
import { known } from "./social.mjs";
import { event, bond } from "./actor-records.mjs";
import { check, roll } from "./encounters.mjs";
import { recordImpact, snapshotImpact } from "./incident-impacts.mjs";
import { pay } from "./market.mjs";
import { death } from "./lives.mjs";
import { exposure } from "./careers.mjs";

import { creditTerms, creditAvailable, issueNote } from "./private-credit.mjs";
export const incidents = {
  ...creditTerms,
  mugging: { label: "mugging", units: 3, cash: 16, injury: 1, term: 1 },
  assault: { label: "assault", units: 2, distress: 2, term: 1 },
  battery: { label: "battery", units: 3, injury: 2, term: 2 },
  affray: { label: "affray", units: 4, distress: 4, crowd: true, term: 2 },
  streetfight: {
    label: "street fighting",
    units: 4,
    injury: 1,
    mutual: true,
    term: 1,
  },
  grievousharm: {
    label: "grievous bodily harm",
    units: 6,
    injury: 6,
    disability: true,
    term: 8,
  },
  attemptedmurder: { label: "attempted murder", units: 8, injury: 4, term: 12 },
  murder: { label: "murder", units: 12, fatal: true, term: 52 },
  kidnapping: { label: "kidnapping", units: 12, absence: 2, term: 10 },
  confinement: { label: "unlawful confinement", units: 6, absence: 1, term: 4 },
  impersonation: {
    label: "impersonation",
    units: 5,
    cash: 9,
    study: true,
    term: 1,
  },
  intimidation: {
    label: "witness intimidation",
    units: 3,
    distress: 3,
    witness: true,
    term: 3,
  },
};
const alive = (p) => p && !p.dead && !p.departed;
const free = (s, p) =>
  alive(p) &&
  s.people[p.id] === p &&
  p.rep &&
  p.age >= 18 &&
  !p.sick &&
  !p.barred &&
  !isOccupied(p, clockUnits(s)) &&
  !(
    p.restrictedUntil > clockUnits(s) ||
    p.schedule?.fatigue >= 8 ||
    p.schedule?.awake >= 6
  );
function present(s, p, q) {
  const a = q?.schedule?.current;
  return (
    q !== p &&
    free(s, q) &&
    known(p, q) &&
    q.locationWard === p.locationWard &&
    a?.action === "leisure" &&
    a.venue === venueAt(q.locationWard) &&
    a.start <= clockUnits(s) &&
    a.until > clockUnits(s)
  );
}
function permits(s, p, q, c) {
  if (c.principal)
    return creditAvailable(
      s,
      p,
      q,
      c === creditTerms.shark ? "shark" : "streetloan",
    );
  if (c.study && !p.school) return false;
  if (c.crowd && !s.people.some((r) => r !== q && present(s, p, r)))
    return false;
  if (c.witness && !p.witnesses?.includes(q.id)) return false;
  return true;
}
export function publicOptions(s, p, visible) {
  if (!free(s, p)) return [];
  return s.people
    .filter((q) => (!visible || visible.has(q.id)) && present(s, p, q))
    .flatMap((q) =>
      Object.entries(incidents)
        .filter(([, c]) => permits(s, p, q, c))
        .map(([kind, c]) => ({
          command: kind + " " + q.id,
          label: c.label + " · " + q.name + " · " + c.units * 15 + " min",
        })),
    );
}
function harm(s, p, weeks) {
  p.sick = Math.max(p.sick || 0, weeks);
  p.health.wear += weeks * 30;
  if(s.government?.clinic)return; // care is now an optional actual appointment, not an automatic charge
  const bill = pay(p, s.town, Math.min(p.cash, 3 * weeks));
  event(
    s,
    p.name +
      " paid " +
      bill +
      "d for medical care and cannot work for up to " +
      weeks +
      " weeks.",
    "treatment",
    [p.id],
    { bill, weeks },
  );
}
import { restrict, sentence } from "./casework.mjs";
export function performIncident(s, p, line, advance) {
  const [kind, id, extra] = line.trim().split(/\s+/),
    c = incidents[kind],
    q = s.people[Number(id)];
  check(
    Object.hasOwn(incidents, kind) &&
      /^\d+$/.test(id) &&
      !extra &&
      free(s, p) &&
      present(s, p, q) &&
      permits(s, p, q, c),
    "Choose a known adult who is present and free",
  );
  const begin = clockUnits(s),
    ward = p.locationWard,
    place = s.wards[ward].name;
  const crowd = c.crowd
    ? s.people.filter((r) => r !== q && present(s, p, r)).map((r) => r.id)
    : [];
  advance(p, { action: "personal incident", people: [q.id], units: c.units });
  if (
    clockUnits(s) !== begin + c.units ||
    !alive(s.people[q.id]) ||
    !alive(s.people[p.id]) ||
    p.locationWard !== ward ||
    q.locationWard !== ward ||
    p.sick ||
    p.barred ||
    q.sick ||
    q.barred
  )
    return event(
      s,
      "The encounter between " +
        p.name +
        " and " +
        q.name +
        " ended without incident.",
      "interruption",
      [p.id, q.id],
    );
  if (c.principal) return issueNote(s, p, q, kind);
  const draw = roll(s, 100),
    success = draw <= 55 + Math.min(10, p.experience.street || 0);
  const charge = success && c.mutual && draw <= 4 ? "manslaughter" : c.label;
  const fatal = success && (c.fatal || charge === "manslaughter");
  const record = {
    kind,
    charge,
    term: charge === "manslaughter" ? 16 : c.term,
    unit: clockUnits(s),
    ward,
    actor: p.id,
    subject: q.id,
    success,
    draw,
    amount: 0,
    witnesses: crowd,
    status: "unresolved",
  };
  (s.publicIncidents ??= []).push(record);
  p.experience.street = (p.experience.street || 0) + 1;
  bond(p, q, success ? -6 : -2);
  if (crowd.length) {
    p.witnesses = [...new Set([...(p.witnesses || []), ...crowd])];
    for (const id of crowd) bond(p, s.people[id], -2);
  }
  if (success && c.cash) {
    const before = snapshotImpact(q);
    record.amount = pay(q, p, Math.min(c.cash, q.cash));
    if (record.amount)
      record.impact = recordImpact(s, {
        target: q,
        subject: q,
        kind,
        accountType: "person",
        before,
      }).id;
  }
  event(
    s,
    p.name +
      (success ? " committed " : " failed in an attempt at ") +
      charge +
      " against " +
      q.name +
      " in " +
      place +
      "." +
      (record.amount ? " " + q.name + " lost " + record.amount + "d." : ""),
    "personal incident",
    [p.id, q.id],
    { charge, success, amount: record.amount },
  );
  if (fatal) {
    const relatives = [
      ...new Set([q.partner, ...q.children, ...q.parents]),
    ].filter((i) => alive(s.people[i]));
    record.bereaved = relatives;
    for (const id of relatives) {
      const r = s.people[id];
      r.grief = (r.grief || 0) + 1;
      if (r.health) r.health.wear += 45;
      event(s, r.name + " is mourning " + q.name + ".", "bereavement", [
        id,
        q.id,
      ]);
    }
    death(s, q, charge);
  } else if (success) {
    if (c.injury) harm(s, q, c.injury);
    if (c.disability && !q.health.conditions.includes("lasting injury"))
      q.health.conditions.push("lasting injury");
    if (c.absence) restrict(s, q, c.absence, "confinement");
    if (c.distress) q.health.wear += c.distress * 10;
  }
  if (c.mutual) harm(s, p, 1);
  if (exposure(s, p, success ? 5 : 8, charge, place)) {
    sentence(s, p, record);
  }
  return record;
}
