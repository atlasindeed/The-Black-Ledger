// Abstract Blackwater trade licences and inventory classes. A consignment
// changes ledger category only. No real-world production procedures.
import { clockUnits, isOccupied } from "./action-time.mjs";
import { pay } from "./market.mjs";
import { event } from "./actor-records.mjs";
import { exposure } from "./careers.mjs";
import { incoming } from "./operations.mjs";
import { controls } from "./commerce.mjs";
import { industryReceipt } from "./industry.mjs";
const orders = {
  importlot: {
    name: "declare an apothecary import",
    units: 4,
    charge: 3,
    duty: 2,
  },
  smuggle: {
    name: "smuggling and customs duty violation",
    units: 6,
    charge: 3,
    duty: 0,
    heat: 5,
  },
  refine: {
    name: "process a consignment as refined opium",
    units: 8,
    charge: 2,
    output: "opium",
    heat: 3,
  },
  compound: {
    name: "process a laudanum consignment",
    units: 6,
    charge: 2,
    output: "laudanum",
  },
  bootleg: {
    name: "bootlegging",
    units: 8,
    charge: 4,
    output: "bootleg liquor",
    heat: 3,
  },
};
export const consignmentCommands = new Set(Object.keys(orders));
export function retailLaw(item, ward) {
  if (item === "laudanum")
    return ward === 0 || ward === 5
      ? "licensed"
      : "unlicensed laudanum trading";
  return item === "bootleg liquor"
    ? "unlicensed liquor sales"
    : item === "opium"
      ? "refined opium trading"
      : "illicit sale";
}
const apothecary = (s) => s.industry.chains.find((c) => c.id === "apothecary");
function context(s, p, b, k) {
  const a = orders[k];
  if (!a || !controls(s, p, b) || s.wards[p.locationWard]?.name !== b.ward)
    return;
  if (
    a.output ? b.market !== a.output : !["opium", "laudanum"].includes(b.market)
  )
    return;
  const chain = apothecary(s),
    carrier = s.industry.facilities[chain.facilities.at(-2)];
  const buying = !a.output,
    liquor = k === "bootleg";
  if (buying && b.ward !== s.wards[1].name) return;
  const from = buying ? carrier : liquor ? s.region : b,
    input = liquor ? "wine" : chain.raw;
  const space =
    b.capacity -
    incoming(b) -
    Object.values(b.stock).reduce((n, x) => n + x, 0);
  if (
    b.cash < a.charge + (a.duty || 0) ||
    (!buying && !liquor && !(b.stock[input] > 0)) ||
    ((buying || liquor) && space < 1)
  )
    return;
  return { a, chain, carrier, from, input, buying, liquor };
}
export function consignmentOptions(s, p) {
  if (
    !p?.rep ||
    p.dead ||
    p.departed ||
    p.sick ||
    p.barred ||
    p.age < 18 ||
    p.schedule?.awake >= 6 ||
    p.schedule?.fatigue >= 8 ||
    isOccupied(p, clockUnits(s))
  )
    return [];
  return s.firms
    .filter((b) => b.owner === p.id || (b.org === p.house && !!p.house))
    .flatMap((b) =>
      Object.entries(orders)
        .filter(([k]) => context(s, p, b, k))
        .map(([k, a]) => ({
          command: k + " " + b.id,
          label:
            a.name +
            " · " +
            b.name +
            " (" +
            b.market +
            ", " +
            b.ward +
            ") · " +
            (a.charge + (a.duty || 0)) +
            "d · " +
            a.units * 15 +
            " min",
        })),
    );
}
export function consignment(s, p, line, advance) {
  if (!consignmentOptions(s, p).some((x) => x.command === line.trim()))
    throw Error("Choose a local, funded order for a controlled business");
  const [k, id] = line.trim().split(" "),
    b = s.firms[Number(id)],
    u = clockUnits(s);
  advance(p, { action: "consignment", units: orders[k].units });
  const c = context(s, p, b, k);
  if (
    !c ||
    s.people[p.id] !== p ||
    p.sick ||
    p.barred ||
    clockUnits(s) !== u + orders[k].units ||
    c.from.closed ||
    !(c.from.stock[c.input] > 0)
  ) {
    event(
      s,
      p.name +
        " could not fill the order at " +
        b.name +
        ". No payment was made.",
      "unfilled order",
      [p.id],
      { firm: b.id },
    );
    return;
  }
  const { a, chain, carrier, from, input, buying, liquor } = c;
  const item = a.output || input;
  pay(
    b,
    buying ? carrier : liquor ? s.region : s.town,
    a.charge,
    buying || liquor ? "goods" : "processing",
  );
  if (a.duty) {
    pay(b, s.government, a.duty, "customs");
    s.government.taxes += a.duty;
  }
  from.stock[input]--;
  b.stock[item] = (b.stock[item] || 0) + 1;
  if (!liquor) {
    if (buying) chain.rawExports = (chain.rawExports || 0) + 1;
    else {
      chain.rawExports--;
      chain.converted++;
      chain.delivered++;
      chain.byGood[item] = (chain.byGood[item] || 0) + 1;
    }
    industryReceipt(s, chain, a.name, from.name, b.name, item, 1, a.charge, [
      p.id,
      ...(buying ? [carrier.owner] : []),
    ]);
  }
  const heat =
    a.heat ?? (retailLaw(item, p.locationWard) === "licensed" ? 0 : 2);
  event(
    s,
    p.name +
      " " +
      (buying
        ? "bought an imported opium consignment from " + carrier.name
        : "booked a finished lot of " + item) +
      " for " +
      b.name +
      " in " +
      b.ward +
      ". The business paid " +
      a.charge +
      "d" +
      (buying ? " and " + a.duty + "d in duty" : "") +
      ".",
    "consignment",
    [p.id],
    { firm: b.id, order: k, item, charge: a.charge, duty: a.duty || 0 },
  );
  if (heat) exposure(s, p, heat, a.name, b.name, b.id);
}
