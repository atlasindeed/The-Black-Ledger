import {attachFirmEmployment,clearEmploymentPointer} from './employment.mjs';
import {recordJudgment} from './justice.mjs';
import { pay, trade } from "./market.mjs";
import {event, bond, chance} from "./actor-records.mjs";
export const crew = (s, b) => s.people.filter((p) => p.job === b.id);
export const vacancies = (s, b) =>
  b.closed ? 0 : Math.max(0, 3 - crew(s, b).length);
export const track = (b) =>
  ["opium", "hashish", "smuggled silk", "bootleg liquor"].includes(b.market)
    ? "cargo"
    : b.market === "gambling"
      ? "tables"
      : b.house
        ? "street"
        : "trade";
export const title = (p, b) =>
  p.rank === 2
    ? b.house
      ? "lieutenant"
      : "superintendent"
    : p.rank === 1
      ? b.house
        ? "associate"
        : "foreman"
      : "hand";
export function eligible(p, b) {
  return (
    p.age >= 18 &&
    !b.closed &&
    !p.sick &&
    (!(b.house || b.illicit) || !p.barred) &&
    (!p.house || !b.house || p.house === b.house) &&
    (b.market !== "fraud" || p.school)
  );
}
export function resign(s, p, why) {
  const b = s.firms[p.job];
  if (!b) throw Error("No post");
  if (b.deputy === p.id) b.deputy = null;
  delete p.privateWork;
  clearEmploymentPointer(p,'firm');
  event(
    s,
    p.name + " left " + b.name + " • " + why,
    "departure",
    [p.id, b.owner],
    { firm: b.id, why },
  );
}
export function post(s, b, p, hire = false) {
  if (
    !b ||
    p.id === b.owner ||
    !eligible(p, b) ||
    p.job != null ||
    !vacancies(s, b) ||
    b.cash < b.rent + b.rate ||
    (!hire &&
      ((p.rep[b.house] || 0) < 2 ||
        (p.house !== b.house && b.house) ||
        !(p.trust[b.owner] >= 1)))
  )
    throw Error(
      "Need a vacancy, owner contact, two marks and matching allegiance",
    );
  attachFirmEmployment(s,p,b);
  event(s, p.name + " took a post at " + b.name, "post", [p.id, b.owner], {
    firm: b.id,
  });
}
export function risk(s, b, p, heat, offence = b.market) {
  if (!b.house && !b.illicit) return;
  if (exposure(s, p, heat, offence, b.name, b.id)) {
    bond(p, s.people[b.owner], p.traits.wrath > 0.9 ? -3 : -2);
    b.standing--;
  }
}
export function exposure(s, p, heat, offence, venue, firm = null) {
  p.heat += heat;
  if (p.heat < 8) return;
  const fine = pay(p, s.court, Math.min(p.cash, 18));
  p.record++;
  p.cases ??= [];
  p.cases.push({ week: s.week, offence, venue, fine: 18 });
  recordJudgment(s,p,{offence,venue,firm,fine:18,paid:fine,suspension:3,jobLoss:s.firms[p.job]?.name??null});
  p.heat = 0;
  p.debt += 18 - fine;
  p.barred = 3;
  event(
    s,
    p.name + " convicted at " + venue + " • 18d fine, suspended two weeks",
    "conviction",
    [p.id],
    { firm, fine, offence },
  );
  if (p.job != null) resign(s, p, "conviction");
  return true;
}
export function duty(s, b, p, mode, rng) {
  if (
    !b ||
    p.job !== b.id ||
    !eligible(p, b) ||
    p.rank < 1 ||
    (p.experience[track(b)] || 0) < 4 ||
    !["ship", "host"].includes(mode)
  )
    throw Error("Need a promoted post and four experience in its trade");
  if (mode === "ship") {
    if (
      track(b) !== "cargo" ||
      b.cash < 24 ||
      (b.stock[b.market] || 0) < 2 ||
      s.region.cash < 48
    )
      throw Error("Cargo post, two cases and working capital required");
    const qty = trade(b, s.region, b.market, 24, 2);
    s.region.stock[b.market] -= qty;
    b.shipped = (b.shipped || 0) + qty;
    event(
      s,
      p.name + " shipped " + qty + " cases for " + qty * 24 + "d",
      "shipment",
      [p.id],
      { firm: b.id, qty },
    );
  } else {
    if (track(b) !== "tables" || !p.school || b.cash < 70 || s.town.cash < 90)
      throw Error("Study and secure a funded tables post");
    const net = rng.next() < 0.38 ? -70 : 90;
    if (net < 0) pay(b, s.town, -net);
    else pay(s.town, b, net);
    b.tableNet = (b.tableNet || 0) + net;
    event(
      s,
      p.name + " hosted a tournament • house " + net + "d",
      "tournament",
      [p.id],
      { firm: b.id, net },
    );
  }
  const bonus = pay(b, p, Math.min(b.cash, mode === "ship" ? 6 : 10));
  p.experience[track(b)] = (p.experience[track(b)] || 0) + 1;
  b.standing++;
  bond(p, s.people[b.owner], 1);
  risk(s, b, p, mode === "ship" ? 2 : 3);
  return bonus;
}
export function serve(s, b, p, wage, rng, attended = true) {
  if (wage < b.rate) {
    resign(s, p, "short pay");
    return;
  }
  if (p.id === s.playerId)
    event(
      s,
      b.name + " paid " + p.name + " " + wage + "d salary",
      "salary",
      [p.id],
      { firm: b.id, wage },
    );
  if (p.sick || !attended) return;
  p.service++;
  p.skill++;
  bond(p, s.people[b.owner], 1);
  const t = track(b);
  p.experience[t] = (p.experience[t] || 0) + 1;
  if (p.service === 2) {
    p.rank = 1;
    p.rep[b.house] = (p.rep[b.house] || 0) + 1;
    event(
      s,
      p.name + " promoted to " + title(p, b) + " at " + b.name,
      "promotion",
      [p.id, b.owner],
      { firm: b.id },
    );
  }
  if (
    p.service >= 4 &&
    p.school &&
    b.deputy == null &&
    p.id !== b.owner &&
    p.trust[b.owner] >= 3
  ) {
    p.rank = 2;
    b.deputy = p.id;
    event(
      s,
      p.name + " appointed " + title(p, b) + " at " + b.name,
      "delegation",
      [p.id, b.owner],
      { firm: b.id },
    );
  }
  if (p.id === s.playerId) return;
  if (
    p.service >= 6 &&
    rng.next() <
      0.12 * chance(0.2, p.traits.sloth, p.traits.envy, p.traits.pride)
  ) {
    resign(s, p, "seeking better prospects");
    return;
  }
  if (p.rank && rng.next() < 0.2 && b.cash >= 100 && p.experience[t] >= 4) {
    if (t === "cargo" && b.stock[b.market] >= 2 && s.region.cash >= 48)
      duty(s, b, p, "ship", rng);
    if (t === "tables" && p.school && s.town.cash >= 90)
      duty(s, b, p, "host", rng);
  }
}
