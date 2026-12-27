import { bond } from "./actor-records.mjs";
// Fictional household pressure, not a clinical model. Each coarse adult
// can spend one shopping reservation per week across all controlled goods.
export const controlled = new Set([
  "opium",
  "laudanum",
  "hashish",
  "bootleg liquor",
]);
export function customersFor(s, item, price, seller) {
  return s.people.filter(
    (p) =>
      !p.rep &&
      !p.dead &&
      !p.departed &&
      p.age >= 18 &&
      p.id !== (seller.owner ?? seller.id) &&
      p.cash >= price &&
      p.lastControlledWeek !== s.week &&
      p.health,
  );
}
export function consume(s, p, item, price, receipt=null) {
  if (!s.criminalMarkets || !controlled.has(item)) return;
  const use = ((p.consumption ??= {})[item] ??= {
    spent: 0,
    tolerance: 0,
    dependency: 0,
    purchases: 0,
  });
  use.spent += price;
  use.purchases++;
  use.last = p.lastControlledWeek = s.week;
  if(receipt)p.lastControlledPurchase={week:s.week,item,quantity:1,paid:price,...receipt};
  use.tolerance = Math.min(8, use.tolerance + 1);
  if (use.tolerance >= 3) use.dependency = Math.min(6, use.dependency + 1);
  p.health.wear += use.tolerance;
  const partner = s.people[p.partner];
  if (partner && !partner.dead && !partner.departed && p.cash < price)
    bond(p, partner, -1);
}
export function unmetDemand(s) {
  for (const p of s.people) {
    if (p.dead || p.departed || !p.consumption) continue;
    for (const u of Object.values(p.consumption)) {
      if (u.last >= s.week) continue;
      if (u.dependency) {
        p.health.wear += u.dependency * 2;
        u.missed = (u.missed || 0) + 1;
        u.dependency--;
      }
      if (s.week - u.last > 2) u.tolerance = Math.max(0, u.tolerance - 1);
    }
  }
}
