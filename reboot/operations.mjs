import {ordinaryArrival} from './ordinary-freight.mjs';
import { exchangeShipment } from './industry.mjs';
// Weekly delivery batches adapt Original Gangster goodsDelivery.ts reservedRoom
// and its deduction at dispatch. See vendor/OriginalGangster.LICENSE.
import { goods, keyOf, controls, inputs } from "./commerce.mjs";
import { crew } from "./careers.mjs";
import { pay } from "./market.mjs";
import { check } from "./encounters.mjs";
import {event} from "./actor-records.mjs";

const occupied = (b) => Object.values(b.stock).reduce((a, x) => a + x, 0);
export const incoming = (b) => (b.freight || []).reduce((n, d) => n + d.qty, 0);
const working = (s, b) =>
  crew(s, b)
    .filter((q) => !q.sick)
    .sort((a, c) => c.rank - a.rank || c.service - a.service);
const reserve = (s, b) =>
  b.rent + crew(s, b).reduce((n, q) => n + b.rate + 4 * q.rank, 0);
function note(s, b, msg, kind, facts = {}) {
  event(
    s,
    b.name + " • " + msg,
    kind,
    [...new Set([b.owner, b.plan?.manager].filter((id) => id != null))],
    { firm: b.id, ...facts },
  );
}

export function manage(s, p, b, mode) {
  check(
    controls(s, p, b) &&
      inputs[b.market] &&
      ["volume", "margin", "off"].includes(mode),
    "Choose a controlled goods venue and volume, margin or off",
  );
  if (mode === "off") {
    check(b.plan, "No standing order");
    note(s, b, "standing orders cancelled, paid loads still due", "cancel");
    delete b.plan;
    delete b.ask;
    return;
  }
  const person = working(s, b)[0];
  check(person, "Hire an available employee first");
  b.plan = { manager: person.id, mode, status: "awaiting next dispatch" };
  b.auto = false;
  note(
    s,
    b,
    person.name + " appointed to run " + mode + " orders",
    "appointment",
    { mode },
  );
}
export function wagon(s, p, b) {
  check(
    controls(s, p, b) && inputs[b.market] && !b.wagon,
    "Choose a goods venue without its own wagon",
  );
  pay(b, s.region, 65, "vehicle");
  b.wagon = { since: s.week, trips: 0,stock:{horse:1,carriage:1} };
  note(s, b, "bought a 12-case wagon for 65d", "vehicle");
}
export function arrivals(s) {
  for (const b of s.firms) {
    if (!b.freight?.length) continue;
    const due = b.freight.filter((d) => d.due <= s.week);
    b.freight = b.freight.filter((d) => d.due > s.week);
    for (const d of due) {
      b.stock[d.item] = (b.stock[d.item] || 0) + d.qty;
      ordinaryArrival(s,b,d);
      note(
        s,
        b,
        d.qty + " " + d.item + (d.ordinaryOrder==null?" delivered from Fen County by ":" delivered from local source by ") + d.carrier,
        "arrival",
        d,
      );
    }
  }
}
export const usableWagon=b=>!!b.wagon&&(!b.wagon.stock||!!(b.wagon.stock.horse&&b.wagon.stock.carriage));
function dispatch(s, b) {
  const wagonReady=usableWagon(b);
  const plan = b.plan,
    worker = s.people[plan.manager];
  if (b.closed) return "closed";
  if (worker?.job !== b.id) return "manager left • appoint a replacement";
  if (worker.sick) return "manager ill";
  const item = inputs[b.market],
    rule = goods[keyOf(b)] || { price: b.price, cost: 6 },
    onHand = b.stock[item] || 0;
  const remaining = s.demand[keyOf(b)] ?? 0;
  const competitors = s.firms.filter(
    (f) => f !== b && !f.closed && f.market === b.market && f.lastSale?.qty,
  );
  const lowest = Math.min(rule.price, ...competitors.map((f) => f.quote));
  const volume = plan.mode === "volume";
  const target = volume ? 16 : 9;
  // Respond to this week's actual unfilled demand, not a future price.
  b.ask = volume
    ? Math.max(rule.cost + 5, lowest - 1)
    : rule.price + (remaining > 4 ? 3 : -2);
  const desired = Math.max(
    0,
    Math.min(b.capacity - occupied(b), target - onHand) - incoming(b),
  );
  if (!desired) return "stock target covered";
  const rail = s.firms[10];
  if (!wagonReady && rail.closed) return "Fen Railway closed";
  const limit = wagonReady ? 12 : 6;
  const available = s.region.stock[item] || 0;
  const cost = rule.cost - 2;
  const freight = wagonReady ? 3 : 9;
  const affordable = Math.floor((b.cash - reserve(s, b) - freight - 3) / cost);
  const qty = Math.min(desired, limit, available, affordable);
  if (!available) return "supplier sold out";
  if (qty <= 0) return "holding cash for payroll and rent";
  const carrier = wagonReady ? worker.name + " by wagon" : rail.name;
  const due = s.week + (wagonReady || b.ward === "East Docks" ? 1 : 2);
  pay(b, s.region, cost * qty, "goods");
  pay(b, wagonReady || rail === b ? s.town : rail, freight, "freight");
  pay(b, worker, 3, "management");
  if (wagonReady) b.wagon.trips++;
  s.region.stock[item] -= qty;
  exchangeShipment(s,item,b,qty,cost*qty,"reserved freight");
  const load = {
    qty,
    item,
    due,
    carrier,
    cost: cost * qty,
    freight,
    ordered: s.week,
  };
  b.freight ??= [];
  b.freight.push(load);
  const reason =
    qty === desired
      ? "filled"
      : qty === available
        ? "supplier short"
        : qty === limit
          ? "load limit"
          : "budget limit";
  note(
    s,
    b,
    worker.name +
      " ordered " +
      qty +
      "/" +
      desired +
      " via " +
      carrier +
      " for W" +
      due +
      " • " +
      reason,
    "dispatch",
    { ...load, desired, reason, remaining, ask: b.ask },
  );
  return reason + " • " + qty + " due W" + due;
}
export function supervise(s) {
  for (const b of s.firms) {
    const owner = s.people[b.owner],
      k = keyOf(b);
    if (!inputs[b.market] || b.closed || (!goods[k] && !b.plan)) continue;
    // A competing proprietor can finance a standing order from retained earnings.
    if (
      owner.id !== s.playerId &&
      !b.plan &&
      b.branch &&
      b.cash >= 90 &&
      controls(s, owner, b) &&
      working(s, b).length &&
      b.lastSale?.qty > 0
    ) {
      const competing = s.firms.some(
        (f) => f !== b && !f.closed && f.market === b.market,
      );
      if (competing) manage(s, owner, b, s.demand[k] < 5 ? "volume" : "margin");
    }
    if (!b.plan) continue;
    if (
      owner.id !== s.playerId &&
      b.plan.manager != null &&
      s.people[b.plan.manager]?.job !== b.id &&
      working(s, b).length &&
      controls(s, owner, b)
    )
      manage(s, owner, b, b.plan.mode);
    if (
      owner.id !== s.playerId &&
      !b.wagon &&
      b.cash >= reserve(s, b) + 105 &&
      incoming(b) > 0 &&
      controls(s, owner, b)
    )
      wagon(s, owner, b);
    b.plan.status = dispatch(s, b);
  }
}

// A partner subscribes new working capital. The owner cedes part of their title.
export function partner(s, p, b, q) {
  check(
    controls(s, p, b) &&
      !b.corporate &&
      b.shares[p.id] >= 100 &&
      q?.rep &&
      q !== p &&
      q.age >= 18 &&
      q.trust[p.id] >= 2 &&
      q.cash >= 60,
    "Need full personal title and an adult contact with two trust and 60d",
  );
  pay(q, b, 40, "capital");
  b.shares[p.id] -= 25;
  b.shares[q.id] = 25;
  note(s, b, q.name + " subscribed 40d for 25%", "partnership", {
    partner: q.id,
  });
}
