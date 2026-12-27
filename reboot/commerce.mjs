import {controllingOwnerId} from './title-holder.mjs';
import {FOUND_CAPITAL} from './business-judgment.mjs';
import {availableCommercialSite,claimCommercialSite,releasableCommercialSite,releaseCommercialSite} from "./property-sites.mjs";
import {stockCapacity} from './carrying.mjs';
import {customersFor} from './consumption.mjs';
import { exchangeShipment,settleNamedRetail } from './industry.mjs';
import { pay, trade } from "./market.mjs";
import {event} from "./actor-records.mjs";
import { check, playable } from "./encounters.mjs";
import { leader } from "./organizations.mjs";
import { crew } from "./careers.mjs";

export const inputs = {
  "bootleg liquor": "bootleg liquor",
  opium: "opium",
  laudanum:"laudanum",
  hashish: "hashish",
  "smuggled silk": "smuggled silk",
  cloth: "flax",
  bread: "grain",
  freight: "coal",
  "adult vice": "wine",
};
export const goods = {
  laudanum:{cost:6,price:15,demand:7},
  opium: { cost: 10, price: 30, demand: 21 },
  hashish: { cost: 7, price: 21, demand: 16 },
  liquor: { cost: 5, price: 18, demand: 31 },
};
export const label = (k) => (k === "liquor" ? "bootleg liquor" : k);
export const keyOf = (b) =>
  b.market === "bootleg liquor" ? "liquor" : b.market;
export const lines = {
  ...goods,
  gambling: { price: 22 },
  fraud: { price: 24 },
  freight: { price: 25 },
  cloth: { price: 24 },
  extortion: { price: 20 },
  protection: { price: 20 },
  vice: { price: 26 },
  silk: { price: 22 },
};
const names = {
  vice: "adult vice",
  protection: "protection racket",
  silk: "smuggled silk",
};
// The full shared-world campaign treats a founding as an in-person premise
// application. Historical countdown saves retain their abstract remote entry.
export function foundingSite(s,p,ward,lawful=false){
  check(s.wards[ward],"Choose an existing ward");
  check(!s.premiseWorld?.enabled||p.locationWard===ward,"Visit the selected ward before founding");
  const site=availableCommercialSite(s,s.wards[ward].name,s.firms.length,p.id,lawful);
  check(site,"No available commercial premises in this ward");
  return site;
}
export const marketFor=key=>names[key]||label(key);
export function validateFounding(s,p,key,ward,corporate=false,reuse=null){
  const plan = Object.hasOwn(lines, key) && lines[key];
  const g = leader(s, p),
    payer = corporate ? g : p;
  const residual=reuse&&releasableCommercialSite(s,p,reuse)?reuse.cash:0;
  check(
    plan && s.wards[ward] && (payer?.cash??0)+residual >= FOUND_CAPITAL && (!corporate || g),
    `Choose a line, ward 0–7 and ${FOUND_CAPITAL}d of capital`,
  );
  const site=reuse?releasableCommercialSite(s,p,reuse):foundingSite(s,p,ward,!corporate&&["freight","cloth"].includes(key));
  check(site&&site.ward===s.wards[ward].name&&(!reuse||!corporate),"Need sole local title and empty settled premises");
  return {plan,g,payer,site};
}
export function found(s,p,key,ward,corporate=false,reuse=null){
  const {plan,g,payer,site}=validateFounding(s,p,key,ward,corporate,reuse);
  const legal = ["freight", "cloth"].includes(key)||key==="laudanum"&&[0,5].includes(ward);
  const id = s.firms.length;
  const b = {
    id,
    name:
      (corporate ? g.name : p.name.split(" ").at(-1)) +
      " " +
      (names[key] || key) +
      " " +
      id,
    market: names[key] || label(key),
    ward: s.wards[ward].name,
    illicit: !legal,
    house: legal ? 0 : p.house,
    org: corporate ? g.id : p.house || null,
    owner: p.id,
    shares: { [p.id]: 100 },
    cash: 0,
    stock: {},
    capacity: 32,
    price: plan.price,
    quote: plan.price,
    land: 56,
    squalor: 35,
    rent: 8+4*(site.level-1),
    rate: 12,
    sales: 0,
    closed: 0,
    standing: 0,
    deputy: null,
    asset: { level: site.level, project: null },
    branch: true,
    corporate,
  };
  if(reuse){
    releaseCommercialSite(s,p,reuse,site,b.id);
    const residual=reuse.cash;
    pay(reuse,p,residual,"retirement distribution");
    reuse.retainedEarnings=0;reuse.premise.retirement.distributed=residual;
  }
  pay(payer, b, FOUND_CAPITAL, "capital");
  s.firms.push(b);
  claimCommercialSite(s,b,site);
  event(
    s,
    p.name + " opened " + b.name + " in " + b.ward + " • 100d",
    "founding",
    [p.id],
    { firm: id, org: b.org, corporate, ...(reuse?{reusedSite:site.id,previousFirm:reuse.id}:{}) },
  );
  return b;
}
export function controls(s, p, b) {
  return (
    b &&
    !b.closed &&
    controllingOwnerId(s,"firm",b) === p.id
  );
}
export function order(s, p, b, qty) {
  const k = b && keyOf(b),
    rule = goods[k],
    item = label(k);
  check(
    controls(s, p, b) &&
      rule &&
      Number.isInteger(qty) &&
      qty > 0 &&
      qty <= s.region.stock[item] &&
      b.cash >= qty * rule.cost &&
      Object.values(b.stock).reduce((a, x) => a + x, 0) + qty <= b.capacity,
    "Need control, warehouse space, cash and regional stock",
  );
  trade(s.region, b, item, rule.cost, qty);
  exchangeShipment(s,item,b,qty,qty*rule.cost);
  // Match the four-penny local freight allowance on automatic deliveries.
  s.portWages += pay(s.region, s.town, qty * 4,"local freight allowance");
  event(
    s,
    b.name + " bought " + qty + " " + item + " for " + qty * rule.cost + "d",
    "wholesale",
    [p.id],
    { firm: b.id, qty, item, cost: qty * rule.cost },
  );
}
import {retailTags} from "./custody.mjs";
export function personal(s, p, cmd, k, qty) {
  playable(p);
  const rule = Object.hasOwn(goods, k) && goods[k],
    item = label(k);
  check(
    rule && Number.isInteger(qty) && qty > 0,
    "Use laudanum, opium, hashish or liquor and a positive quantity",
  );
  const bag = { stock: p.stock || {}, capacity: stockCapacity(p), cash: p.cash };
  const buying = cmd === "purchase";
  const price = buying ? rule.cost : rule.price - 5;
  if (buying)
    check(
      s.region.stock[item] >= qty &&
        p.cash >= price * qty &&
        Object.values(bag.stock).reduce((a, x) => a + x, 0) + qty <= bag.capacity,
      "Insufficient stock, cash or carrying space",
    );
  else
    check(
      bag.stock[item] >= qty &&
        s.demand[k] >= qty &&
        (s.criminalMarkets?customersFor(s,item,price,p).length>=qty:s.town.cash>=price*qty),
      "Insufficient inventory or remaining funded demand",
    );
  if (buying) {trade(s.region,bag,item,price,qty);exchangeShipment(s,item,p,qty,price*qty,"individual purchase");}
  else {
    if(s.criminalMarkets||item==="opium")settleNamedRetail(s,item,p,qty,price,bag,"individual retail");else pay(s.town,bag,price*qty);
    bag.stock[item] -= qty;
    retailTags(s,p,item,bag.stock[item],price);
    s.demand[k] -= qty;
  }
  p.cash = bag.cash;
  p.stock = bag.stock;
  event(
    s,
    p.name +
      (buying ? " bought " : " sold ") +
      qty +
      " " +
      item +
      " for " +
      price * qty +
      "d",
    cmd,
    [p.id],
    { qty, item, price },
  );
}
export function demand(s) {
  for (const [k, r] of Object.entries(goods)) {
    s.demand[k] = r.demand + (s.week % 4);
  }
  s.region.stock.hashish = Math.min(45, (s.region.stock.hashish || 0) + 14);
}
export function customers(s, b, units) {
  const k = keyOf(b);
  if (!goods[k]) return Math.max(0, units);
  const sold = Math.min(units, s.demand[k], s.criminalMarkets?customersFor(s,b.market,b.quote,b).length:Math.floor(s.town.cash / b.quote));
  s.demand[k] -= sold;
  b.lastSale = { qty: sold, price: b.quote, week: s.week };
  return sold;
}
export function retail(s, b, units) {
  const k = keyOf(b);
  if (!goods[k]) return Math.max(0, units);
  // Weekly casual hires also settle a wage before retail. shiftCost is
  // cleared at operating close, while lastShift persists for reporting.
  if (b.branch && !crew(s, b).some((q) => !q.sick) && !b.shift && !(b.shiftCost > 0)) return 0;
  const rivals = s.firms.filter(
    (f) => f !== b && !f.closed && f.market === b.market && f.stock[b.market],
  );
  const edge = rivals.length
    ? Math.sign(Math.min(...rivals.map((f) => f.ask || f.quote)) - b.quote)
    : 0;
  return Math.max(0, units + edge - Math.max(0, (b.ask || 0) - goods[k].price));
}
