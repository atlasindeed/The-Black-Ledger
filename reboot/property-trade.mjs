import {carryingRemaining} from './carrying.mjs';
import { business } from "./words.mjs";
import { consignmentOptions } from "./bonded-goods.mjs";
import { filingOptions } from "./civic-filings.mjs";
import { contractOptions } from "./obligations.mjs";
import { services, serviceOffer, settleService } from "./street-services.mjs";
import { clockUnits, isOccupied } from "./action-time.mjs";
import { known } from "./social.mjs";
import { pay } from "./market.mjs";
import { event, bond } from "./actor-records.mjs";
import { check, encounter } from "./encounters.mjs";
import { exposure } from "./careers.mjs";
import { held, transfer } from "./custody.mjs";
import { propertyCards } from "./property-cards.mjs";
export const propertyCommands = new Set([
  ...Object.keys(propertyCards),
  ...Object.keys(services),
  "fence",
  "reclaim",
]);
const buyers = ["smuggled silk", "bootleg liquor", "opium", "hashish"];
const eligible = (s, p) =>
  p &&
  s.people[p.id] === p &&
  p.rep &&
  !p.dead &&
  !p.departed &&
  p.age >= 18 &&
  !p.sick &&
  !p.barred;
function trading(s, b, until) {
  const q = s.people[b.owner],
    a = q?.schedule?.current;
  return (
    buyers.includes(b.market) &&
    eligible(s, q) &&
    s.wards[q.locationWard]?.name === b.ward &&
    a?.action === "work" &&
    a.firm === b.id &&
    a.start <= clockUnits(s) &&
    a.until > until
  );
}
function context(s, p, b, kind) {
  const card = propertyCards[kind],
    q = s.people[b?.owner];
  return (
    b &&
    !b.closed &&
    q &&
    q !== p &&
    !q.dead &&
    !q.departed &&
    s.wards[p.locationWard]?.name === b.ward &&
    (p.knownSigns?.[b.id] || p.job === b.id || known(p, q)) &&
    (!card?.asset || b.wagon?.stock?.[card.asset] > 0) &&
    (!card?.markets || card.markets.includes(b.market)) &&
    (!card?.employee || p.job === b.id) &&
    (!card?.study || p.school) &&
    (!card?.contact || known(p, q))
  );
}
function available(s, p) {
  return (
    eligible(s, p) &&
    !isOccupied(p, clockUnits(s)) &&
    !(p.schedule?.fatigue >= 8 || p.schedule?.awake >= 6)
  );
}
function offer(s, p, b, kind, lotId) {
  if (!context(s, p, b, kind)) return;
  const card = propertyCards[kind],
    units = card?.units ?? services[kind]?.units ?? 4;
  const base = {
    action: "propertytrade",
    kind,
    site: b.id,
    owner: b.owner,
    units,
  };
  if (card) return base;
  if (services[kind]) return serviceOffer(s, p, b, base);
  if (!trading(s, b, clockUnits(s) + units)) return;
  const selling = kind === "fence";
  const lot = held(s, selling ? "person" : "firm", selling ? p.id : b.id).find(
    (l) =>
      (!lotId || l.id === lotId) &&
      l.origin !== b.id &&
      (selling
        ? p.stock?.[l.item] > 0
        : s.firms[l.origin]?.owner === p.id && !s.firms[l.origin].closed),
  );
  if (!lot) return;
  const price = selling
    ? Math.max(2, 10 - held(s, "firm", b.id).length)
    : lot.history.at(-1).price + 2;
  if (!selling && s.firms[lot.origin].cash < price) return;
  return { ...base, lot: lot.id, price, item: lot.item };
}
export function propertyOptions(s, p) {
  if (!available(s, p)) return [];
  const result = [
    ...contractOptions(s, p),
    ...filingOptions(s, p),
    ...consignmentOptions(s, p),
  ];
  for (const b of s.firms)
    for (const k of propertyCommands) {
      const a = offer(s, p, b, k);
      if (!a) continue;
      result.push({
        command: k + " " + b.id,
        label:
          (services[k]
            ? services[k].label + " · " + a.price + "d"
            : (propertyCards[k]?.label ??
              k + " " + a.item + " for " + a.price + "d")) +
          " · " +
          business(s, b) +
          " · " +
          a.units * 15 +
          " min",
      });
    }
  return result;
}
export function prepareProperty(s, p, line) {
  const [kind, arg, extra] = line.trim().split(/\s+/);
  check(
    available(s, p) &&
      propertyCommands.has(kind) &&
      /^\d+$/.test(arg) &&
      !extra,
    "Need a free adult and a local business number",
  );
  const a = offer(s, p, s.firms[Number(arg)], kind);
  check(a, "No such local opportunity. Check the street book.");
  return a;
}
export function chooseTrade(s, p) {
  if (!available(s, p)) return;
  if (
    s.criminalMarkets &&
    p.lastVisitWeek !== s.week &&
    clockUnits(s) % 96 >= 32 &&
    clockUnits(s) % 96 < 60
  ) {
    const kinds =
      p.tastes?.entertainment > 0.45
        ? ["cards", "dice", "numbers", "lottery", "bookie"]
        : [];
    const choice = kinds[(s.week + p.id) % kinds.length];
    for (const b of s.firms) {
      if (b.market !== "gambling" && b.market !== "adult vice") continue;
      const k =
        b.market === "gambling"
          ? p.tableDebt?.[b.id]
            ? "settlebet"
            : choice
          : p.tastes?.vice > 0.6
            ? p.cash > 60
              ? "intimacy"
              : "company"
            : null;
      if (k && p.cash >= 8) {
        const a = offer(s, p, b, k);
        if (a) return a;
      }
    }
  }
  if (
    !s.stolenLots ||
    p.lastTradeWeek === s.week ||
    !s.stolenLots.some(
      (l) =>
        (l.type === "person" && l.holder === p.id) ||
        (l.type === "firm" && s.firms[l.origin]?.owner === p.id),
    )
  )
    return;
  for (const b of s.firms) {
    if (!trading(s, b, clockUnits(s) + 4)) continue;
    const a = offer(s, p, b, "reclaim") || offer(s, p, b, "fence");
    if (a) return a;
  }
}
export function finishProperty(s, p, a) {
  const b = s.firms[a.site],
    q = s.people[a.owner];
  const cancel = () =>
    event(
      s,
      p.name +
        " could not complete the " +
        a.kind +
        " transaction at " +
        b.name +
        ". No property changed hands.",
      "property lapse",
      [p.id],
      { firm: b.id },
    );
  if (!eligible(s, p) || b.owner !== a.owner || !context(s, p, b, a.kind))
    return cancel();
  if (services[a.kind]) {
    p.lastVisitWeek = s.week;
    if (!settleService(s, p, b, a)) return cancel();
    return;
  }
  const card = propertyCards[a.kind];
  if (card) {
    if (
      card.goods
        ? (!card.asset && !Object.values(b.stock).some((x) => x > 0)) ||
          carryingRemaining(p)===0
        : b.cash < 1
    )
      return cancel();
    return encounter(s, p, a.kind, b.id);
  }
  p.lastTradeWeek = s.week;
  const selling = a.kind === "fence",
    lot = held(s, selling ? "person" : "firm", selling ? p.id : b.id).find(
      (l) => l.id === a.lot,
    );
  if (!lot || !trading(s, b, clockUnits(s))) return cancel();
  const origin = s.firms[lot.origin],
    price = a.price;
  if (selling) {
    if (
      !p.stock?.[lot.item] ||
      b.cash < price ||
      price !== Math.max(2, 10 - held(s, "firm", b.id).length)
    )
      return cancel();
    pay(b, p, price, "disputed purchases");
    p.stock[lot.item]--;
    transfer(s, lot, "firm", b.id, price);
  } else {
    if (origin.closed || origin.owner !== p.id || origin.cash < price)
      return cancel();
    pay(origin, b, price, "property recovery");
    const inventory = ["horse", "carriage"].includes(lot.item)
      ? origin.wagon.stock
      : origin.stock;
    inventory[lot.item] = (inventory[lot.item] || 0) + 1;
    transfer(s, lot, "returned", origin.id, price);
  }
  bond(p, q, selling ? 1 : -2);
  event(
    s,
    p.name +
      (selling
        ? " sold stolen " + lot.item + " to "
        : " recovered " + lot.item + " for " + origin.name + " from ") +
      q.name +
      " at " +
      b.name +
      " for " +
      price +
      "d.",
    a.kind,
    [p.id, q.id],
    { firm: b.id, price, item: lot.item, lot: lot.id },
  );
  if (selling) {
    exposure(s, p, 2, "handling stolen goods", b.name, b.id);
    exposure(s, q, 2, "receiving stolen goods", b.name, b.id);
  }
}
