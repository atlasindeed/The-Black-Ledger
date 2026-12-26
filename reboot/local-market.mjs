// One live quote per actor. Only the posted offer is observable. A visit
// never exports the shop's books, warehouse contents or private roster.
import { clockUnits, isOccupied } from "./action-time.mjs";
import { known } from "./social.mjs";
import { business } from "./words.mjs";
import { goods, keyOf } from "./commerce.mjs";
import { pay } from "./market.mjs";
import { retailLaw } from "./bonded-goods.mjs";
import { incoming } from "./operations.mjs";
import { held } from "./custody.mjs";
import { carryingRemaining } from "./carrying.mjs";
import { exposure } from "./careers.mjs";
import { event } from "./actor-records.mjs";
import { breadPrice, transferBread } from "./provisions.mjs";

const valid = (n) => Number.isSafeInteger(n) && n > 0;
const ready = (s, p) =>
  !s.gameOver &&
  p &&
  s.people[p.id] === p &&
  p.rep &&
  !p.dead &&
  !p.departed &&
  p.age >= 18 &&
  !p.sick &&
  !p.barred &&
  !(p.restrictedUntil > clockUnits(s)) &&
  !isOccupied(p, clockUnits(s)) &&
  !(p.schedule?.awake >= 6 || p.schedule?.fatigue >= 8);
const locations = (s, p, b) =>
  b &&
  !b.closed &&
  b.owner !== p.id &&
  s.wards[p.locationWard]?.name === b.ward &&
  s.propertySites?.sites.some((x) => x.occupant === b.id && x.ward === b.ward);
function counter(s, p, b) {
  if (!locations(s, p, b)) return;
  const bread = b.market === "bread",
    rule = goods[keyOf(b)];
  if (!bread && !rule) return;
  const owner = s.people[b.owner];
  if (
    !owner ||
    owner.dead ||
    owner.departed ||
    !(p.knownSigns?.[b.id] || p.job === b.id || known(p, owner))
  )
    return;
  const now = clockUnits(s);
  const clerk = s.people.find((q) => {
    const a = q.schedule?.current;
    return (
      q !== p &&
      !q.dead &&
      !q.departed &&
      !q.sick &&
      q.age >= 18 &&
      q.locationWard === p.locationWard &&
      (q.id === b.owner || q.job === b.id) &&
      a?.action === "work" &&
      a.firm === b.id &&
      a.start <= now &&
      a.until > now
    );
  });
  if (!clerk) return;
  const ask = bread ? breadPrice : (b.ask ?? b.quote);
  if (!valid(ask)) return;
  const bid = Math.min(ask - 1, bread ? breadPrice - 1 : rule.cost);
  const item = b.market,
    stock = bread ? b.loaves : (b.stock[item] ?? 0);
  const room = bread
    ? b.capacity - stock
    : b.capacity -
      incoming(b) -
      Object.values(b.stock).reduce((n, x) => n + x, 0);
  const law = bread ? "licensed" : retailLaw(item, p.locationWard);
  return {
    firm: b.id,
    owner: b.owner,
    server: clerk.id,
    until: clerk.schedule.current.until,
    ward: p.locationWard,
    item,
    ask,
    bid,
    law,
    stock,
    request:
      bid > 0 ? Math.max(0, Math.min(room, Math.floor(b.cash / bid))) : 0,
  };
}
function limits(s, p, c) {
  const bread = c.item === "bread";
  const owned = bread
    ? (p.foodStockKinds?.bread ?? 0)
    : (p.stock?.[c.item] ?? 0);
  const clean =
    owned - held(s, "person", p.id).filter((l) => l.item === c.item).length;
  // Provisions use the existing food account. Only bag goods take loose space.
  return {
    owned,
    maxBuy: Math.min(
      c.stock,
      Math.floor(p.cash / c.ask),
      bread ? c.stock : carryingRemaining(p),
    ),
    maxSell: Math.max(0, Math.min(c.request, clean)),
  };
}
function matches(c, o) {
  return (
    !!o &&
    [
      "firm",
      "owner",
      "server",
      "until",
      "ward",
      "item",
      "ask",
      "bid",
      "law",
      "stock",
      "request",
    ].every((k) => c[k] === o[k])
  );
}
export function marketView(s, p) {
  if (!p || s.people[p.id] !== p) throw Error("Unknown customer");
  const counters = [];
  if (ready(s, p))
    for (const b of s.firms) {
      const c = counter(s, p, b);
      if (!c) continue;
      const remaining = c.until - clockUnits(s);
      const observed = matches(c, p.marketQuote);
      if (remaining <= (observed ? 2 : 3)) continue;
      const row = { firm: b.id, name: business(s, b) };
      if (observed) {
        const { item, law, ask, bid, stock, request } = c;
        row.offer = {
          item,
          law,
          ask,
          bid,
          stock,
          request,
          ...limits(s, p, c),
          clerk: s.people[c.server].name,
        };
      }
      counters.push(row);
    }
  return {
    counters,
    inventory: Object.entries(p.stock ?? {})
      .filter(([, n]) => n > 0)
      .map(([item, count]) => ({ item, count })),
    receipt: p.marketReceipt?.text ?? "",
  };
}
export function localOrder(s, p, line, advance) {
  const [action, id, number, extra] = line.trim().split(/\s+/);
  const inspect = action === "inspectcounter",
    buy = action === "localbuy",
    units = inspect ? 1 : 2,
    n = Number(number);
  if (
    !ready(s, p) ||
    !/^\d+$/.test(id) ||
    extra ||
    !(inspect
      ? number === undefined
      : (buy || action === "localsell") && /^\d+$/.test(number) && valid(n))
  )
    throw Error("Choose an available counter and a positive whole quantity");
  const b = s.firms[Number(id)],
    c = counter(s, p, b),
    start = clockUnits(s);
  if (!c || c.until <= start + (inspect ? 3 : units))
    throw Error("No available local service for that visit");
  function check(current) {
    if (
      !current ||
      !matches(current, c) ||
      (!inspect && !matches(current, p.marketQuote))
    )
      throw Error("Inspect the current offer before trading");
    if (!inspect) {
      const l = limits(s, p, current);
      if (n > (buy ? l.maxBuy : l.maxSell))
        throw Error(
          "Check available funds, clean stock, carrying space and the posted order",
        );
    }
  }
  check(c);
  advance(p, {
    action: "counter visit",
    counter: b.id,
    server: c.server,
    units,
  });
  const current = counter(s, p, b);
  if (
    clockUnits(s) !== start + units ||
    !current ||
    s.people[p.id] !== p ||
    p.dead ||
    p.departed ||
    p.sick ||
    p.barred
  )
    throw Error("Visit interrupted");
  check(current);
  if (inspect) p.marketQuote = current;
  const { item, law, ask, bid } = c;
  if (inspect)
    return {
      text:
        s.people[c.server].name +
        " quoted " +
        ask +
        "d for " +
        item +
        " at " +
        business(s, b) +
        ".",
    };
  const price = buy ? ask : bid,
    total = n * price;
  if (item === "bread") transferBread(b, p, n, buy);
  else {
    pay(buy ? p : b, buy ? b : p, total, buy ? "sales" : "goods");
    const change = buy ? n : -n;
    b.stock[item] = (b.stock[item] ?? 0) - change;
    p.stock ??= {};
    p.stock[item] = (p.stock[item] ?? 0) + change;
  }
  const text =
    p.name +
    (buy ? " bought " : " sold ") +
    n +
    " × " +
    item +
    (buy ? " from " : " to ") +
    s.people[c.server].name +
    " at " +
    business(s, b) +
    " for " +
    total +
    "d.";
  const receipt = {
    text,
    unit: clockUnits(s),
    firm: b.id,
    server: c.server,
    customer: p.id,
    item,
    law,
    price,
    quantity: n,
    total,
    action,
  };
  p.marketQuote = counter(s, p, b);
  p.marketReceipt = receipt;
  event(s, text, "local trade", [p.id, c.server], { ...receipt });
  if (law !== "licensed") exposure(s, p, 2, law, b.name, b.id);
  return receipt;
}
