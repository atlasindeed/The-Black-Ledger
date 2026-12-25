import { related } from "./genealogy.mjs";
import { event, bond } from "./actor-records.mjs";
import { clockUnits } from "./action-time.mjs";
import { pay } from "./market.mjs";
import { exposure } from "./careers.mjs";
import { roll } from "./encounters.mjs";

// Price is the stake. Payout is net of stake; credit only creates a
// receivable on a loss. The same till backs every table at a premises.
export const games = {
  cards: {
    label: "high card",
    price: 6,
    faces: 13,
    hits: 6,
    multiple: 1,
    units: 4,
  },
  dice: {
    label: "dice room",
    price: 3,
    faces: 6,
    hits: 2,
    multiple: 2,
    units: 2,
  },
  numbers: {
    label: "numbers racket",
    price: 2,
    faces: 10,
    hits: 1,
    multiple: 8,
    units: 1,
  },
  lottery: {
    label: "illegal lottery",
    price: 1,
    faces: 20,
    hits: 1,
    multiple: 16,
    units: 1,
  },
  bookie: {
    label: "bookmaker on credit",
    price: 5,
    faces: 10,
    hits: 4,
    multiple: 1,
    units: 2,
    credit: true,
  },
};
export const services = {
  ...games,
  settlebet: { label: "settle betting debt", units: 1 },
  company: { label: "private companionship", units: 4, price: 12, fee: 8 },
  intimacy: {
    label: "consensual adult sex work",
    units: 8,
    price: 26,
    fee: 18,
  },
};
const adult = (q) =>
  q && q.rep && q.age >= 18 && !q.dead && !q.departed && !q.sick && !q.barred;
function onShift(s, b, q, end) {
  const a = q?.schedule?.current;
  return (
    adult(q) &&
    s.wards[q.locationWard]?.name === b.ward &&
    a?.action === "work" &&
    a.firm === b.id &&
    a.start <= clockUnits(s) &&
    a.until > end
  );
}
function staffFor(s, p, b, kind, end, id) {
  const service = services[kind];
  if (
    b.market !== (service.fee ? "adult vice" : "gambling") ||
    b.closed ||
    !adult(p) ||
    p.job === b.id ||
    b.owner === p.id
  )
    return;
  const valid = (q) =>
    q &&
    q !== p &&
    (id == null || q.id === id) &&
    onShift(s, b, q, end) &&
    (!service.fee ||
      (q.job === b.id &&
        q.privateWork === b.id &&
        q.partner !== p.id &&
        !related(s, p, q))) &&
    !s.people.some(
      (x) =>
        x !== p &&
        x.schedule?.current?.server === q.id &&
        x.schedule.current.until > clockUnits(s),
    );
  if (!service.fee && valid(s.people[b.owner])) return s.people[b.owner];
  return s.people.find((q) => q.job === b.id && valid(q));
}
export function serviceOffer(s, p, b, a) {
  const service = services[a.kind],
    debt = p.tableDebt?.[b.id] || 0;
  const price = service.price ?? debt;
  if (!price || (service.credit && debt) || (!service.credit && p.cash < price))
    return;
  const q = staffFor(s, p, b, a.kind, clockUnits(s) + a.units);
  if (q) return { ...a, price, server: q.id };
}
function strain(s, p, amount) {
  const partner = s.people[p.partner];
  if (
    amount > 0 &&
    partner &&
    !partner.dead &&
    !partner.departed &&
    p.cash < amount * 2
  )
    bond(p, partner, -1);
}
export function settleService(s, p, b, a) {
  const { kind, price } = a,
    service = services[kind],
    q = staffFor(s, p, b, kind, clockUnits(s), a.server);
  if (!q || (!service.credit && p.cash < price)) return false;
  const facts = { firm: b.id, price, service: kind },
    actors = [p.id, q.id];
  let result;
  if (service.faces) {
    if (
      b.cash < service.multiple * price ||
      (service.credit && p.tableDebt?.[b.id])
    )
      return false;
    const draw = roll(s, service.faces),
      won = draw <= service.hits,
      amount = won ? service.multiple * price : price;
    if (won) pay(b, p, amount, "table payouts");
    else if (service.credit) (p.tableDebt ??= {})[b.id] = amount;
    else pay(p, b, price, "table stakes");
    if (!won) strain(s, p, amount);
    p.games = (p.games || 0) + 1;
    Object.assign(facts, { draw, won, amount });
    result =
      "played " +
      service.label +
      " with " +
      q.name +
      " and " +
      (won ? "won " : service.credit ? "now owes " : "lost ") +
      amount +
      "d";
  } else if (kind === "settlebet") {
    if (p.tableDebt?.[b.id] !== price) return false;
    pay(p, b, price, "bet collections");
    delete p.tableDebt[b.id];
    result = "paid " + q.name + " a betting debt of " + price + "d";
  } else {
    pay(p, b, price, "private bookings");
    pay(b, q, service.fee, "provider fees");
    strain(s, p, price);
    result =
      "paid " +
      price +
      "d for " +
      service.label +
      ". " +
      q.name +
      " earned " +
      service.fee +
      "d";
  }
  event(
    s,
    p.name + " " + result + " at " + b.name + " in " + b.ward + ".",
    "street service",
    actors,
    facts,
  );
  if (service.faces) exposure(s, p, 1, "illegal gaming", b.name, b.id);
  return true;
}
export function serviceAccounts(b) {
  const r = b.pending?.received || {},
    e = b.pending?.spent || {};
  const sales =
    (r["table stakes"] || 0) +
    (r["bet collections"] || 0) +
    (r["private bookings"] || 0);
  return {
    sales,
    net: sales - (e["table payouts"] || 0) - (e["provider fees"] || 0),
  };
}
// Employment alone never supplies consent. A worker may rescind at any time.
export function volunteer(s, p, yes) {
  if (!yes) {
    delete p.privateWork;
    return;
  }
  const b = s.firms[p.job];
  if (
    !adult(p) ||
    !b ||
    b.closed ||
    b.market !== "adult vice" ||
    b.owner === p.id
  )
    throw Error("Requires your own adult post at an open private house");
  p.privateWork = b.id;
}
export function chooseServiceConsent(s, p, act) {
  if (
    !s.criminalMarkets ||
    act.action !== "work" ||
    p.job !== act.firm ||
    !adult(p)
  )
    return;
  const b = s.firms[p.job];
  if (
    b?.market === "adult vice" &&
    !b.closed &&
    b.owner !== p.id &&
    p.id !== s.playerId
  )
    volunteer(s, p, p.tastes?.vice > 0.45 && (p.trust?.[b.owner] ?? 0) >= 0);
}
