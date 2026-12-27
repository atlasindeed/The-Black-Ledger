import {standingPayrollView} from './payroll-view.mjs';
import { crew, title } from "./careers.mjs";
import { incoming } from "./operations.mjs";
import { goods, keyOf, controls, inputs } from "./commerce.mjs";
import {
  business,firmAt,
  group,
  person,
  carrier,
  expand,
  inventory,
  quantity,
  policy,
} from "./words.mjs";
import { describe } from "./story.mjs";

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const categories = {
  capital: "Capital invested",
  goods: "Goods traded",
  vehicle: "Vehicle purchase",
  shift: "Casual shift pay",
  management: "Manager pay",
  dividend: "Shareholder dividends",
  rent: "Rent and upkeep",
  freight: "Freight charges",
  hiring: "Hiring costs",
  fine: "Court fines",
  payroll: "Staff wages",
  other: "Other transfers",
};
function ledger(b, entry) {
  const { opening, closing, received, spent } = entry;
  console.log(
    (closing == null
      ? "Since settlement"
      : "Last settlement · week " + entry.week) +
      " · opening cash " +
      opening +
      "d",
  );
  for (const [direction, entries] of [
    ["Received", received],
    ["Paid", spent],
  ]) {
    for (const [key, value] of Object.entries(entries)) {
      const label =
        key === "sales"
          ? b.market + " receipts"
          : key === "goods"
            ? "Trade in " +
              (direction === "Paid" ? inputs[b.market] || b.market : b.market)
            : categories[key] || key;
      console.log("  " + direction + " " + value + "d · " + label);
    }
  }
  const delta = sum(received) - sum(spent);
  console.log(
    "Cash " +
      (closing ?? b.cash) +
      "d · change " +
      delta +
      "d · change excluding capital and dividends " +
      (delta - (received.capital || 0) + (spent.dividend || 0)) +
      "d",
  );
}
function summary(s, b) {
  const p = s.people[b.plan?.manager ?? b.deputy ?? b.owner],
    w = b.statement;
  console.log(
    "\n[" + b.id + "] " + business(s, b) + (b.closed ? " · CLOSED" : ""),
  );
  const manager =
    b.corporateCustody||b.plan && p?.job !== b.id ? "vacant" : p.name + (p.sick ? " (ill)" : "");
  console.log(
    (b.corporate
      ? "Held by " + group(s, b.org) + (b.corporateCustody?" in dormant custody":" through " + person(s, b.owner))
      : "Owner " + person(s, b.owner)) +
      " · manager " +
      manager +
      " · " +
      crew(s, b).length +
      " on payroll",
  );
  if (!w) console.log("Cash " + b.cash + "d · awaiting first settlement");
  if (w)
    console.log(
      "Cash " +
        b.cash +
        "d · " +
        b.market +
        " receipts " +
        (w.received.sales || 0) +
        "d · total received " +
        sum(w.received) +
        "d · paid " +
        sum(w.spent) +
        "d",
    );
  if (inputs[b.market])
    console.log(
      "On hand · " +
        inventory(b.stock) +
        " · on the way · " +
        quantity(incoming(b), inputs[b.market]),
    );
  if (b.plan)
    console.log(
      "Orders · " +
        policy(b.plan.mode) +
        " · " +
        expand(s, b.plan.status).replace(
          /(\d+) due W(\d+)/,
          (_, n, w) => quantity(+n, inputs[b.market]) + " due in week " + w,
        ) +
        " · next price " +
        (b.ask == null ? "pending" : b.ask + "d"),
    );
}
export function portfolio(s, line) {
  const [cmd, arg] = line.split(/\s+/);
  if (cmd === "map") {
    console.log(
      "Blackwater River flows east to the sea. Fen County supplies the city.",
    );
    for (const [id, w] of s.wards.entries()) {
      console.log("District " + id + " · " + w.name);
      for (const b of s.firms.filter((f) => f.ward === w.name))
        console.log(
          "  [" +
            b.id +
            "] " +
            business(s, b) +
            (b.closed ? " (closed)" : b.owner === s.playerId ? " (yours)" : ""),
        );
    }
    console.log(
      "East Docks by rail 1 week • other wards 2 weeks • owned wagon 1 week",
    );
    return true;
  }
  if (cmd === "portfolio") {
    const owned = s.firms.filter(
      (b) =>
        b.shares[s.playerId] ||
        controls(s, s.people[s.playerId], b) ||
        s.people[s.playerId].job === b.id ||
        s.orgs[b.org]?.leader === s.playerId,
    );
    console.log(
      "Week " +
        s.week +
        " · Your workplace and holdings · last settled week, including capital and distributions",
    );
    if (!owned.length)
      console.log("No regular post or holdings yet. Type jobs for openings.");
    owned.forEach((b) => summary(s, b));
    console.log(
      "books FIRM  /  manage FIRM volume|margin|off  /  wagon FIRM (65d from firm)  /  partner FIRM PERSON",
    );
    console.log(
      "Volume sets a larger stock target and undercuts competitors. Margin adjusts prices to remaining demand. Both reserve wages and rent.",
    );
    return true;
  }
  if (cmd === "payroll") {
    const v=standingPayrollView(s,s.people[s.playerId],s.firms[Number(arg)]);
    if(!v){console.log('No entitled payroll receipt available.');return true;}
    console.log('Standing payroll · week '+v.week+' · '+v.access);
    if(v.access==='business ledger')console.log('Actual wages '+v.paid+'d · rent '+v.rent+'d');
    for(const x of v.employees)console.log(x.name+' · '+x.paid+'d paid / '+x.due+'d due · '+(x.recordedWorkUnits===null?'no calendar record':x.recordedWorkUnits+' recorded work units'));
    for(const c of v.claims??[])console.log((s.people[c.person]?.name??'Recorded resident')+' · week '+c.earnedWeek+' earned wage claim · '+c.paid+'d paid / '+c.amount+'d claimed · '+c.outstanding+'d outstanding');
    return true;
  }
  if (!["books", "inspect"].includes(cmd)) return false;
  const b = s.firms[Number(arg)];
  if (!b) {
    console.log("Choose a business number from map.");
    return true;
  }
  summary(s, b);
  if (!b.corporate)
    console.log(
      "Shareholders · " +
        Object.entries(b.shares)
          .filter(([, v]) => v)
          .map(([id, v]) => person(s, id) + " " + v + "%")
          .join(", "),
    );
  if(b.owner===s.playerId){
    if(b.damageWeeks||b.repairDebt)console.log('Repairs outstanding · '+(b.repairDebt||0)+'d · reduced capacity for '+(b.damageWeeks||0)+' weeks');
    if(b.indemnity)console.log('Municipal policy · '+(b.indemnity.used?'claimed':b.indemnity.until>s.week?'covered until week '+b.indemnity.until:'expired'));
    for(const f of b.filings||[])console.log('Week '+f.week+' · '+f.kind+' · clerk '+person(s,f.official)+' · '+f.amount+'d · restitution due '+f.balance+'d');
    for(const l of s.stolenLots||[])if(l.type==='firm'&&l.holder===b.id)console.log('Disputed stock · '+quantity(1,l.item)+' from '+firmAt(s,l.origin)+' · paid '+l.history.at(-1).price+'d');
  }
  if (b.org) console.log("Affiliation · " + group(s, b.org));
  for (const p of crew(s, b))
    console.log(
      "  " +
        p.name +
        " · " +
        title(p, b) +
        " · " +
        (b.rate + 4 * p.rank) +
        "d a week",
    );
  console.log(
    "Premises level " +
      b.asset.level +
      " · rent and upkeep " +
      b.rent +
      "d a week · standing " +
      b.standing +
      " · last price " +
      b.quote +
      "d",
  );
  if (b.asset.project)
    console.log(
      "Construction · " +
        b.asset.project.kind +
        " · " +
        b.asset.project.weeks +
        " staffed weeks remaining",
    );
  if (b.contract)
    console.log(
      "Payments to " +
        group(s, b.contract.org) +
        " through " +
        person(s, b.contract.delegate??b.contract.agent) +
        " · " +
        b.contract.left +
        " weeks left",
    );
  if (b.client != null)
    console.log("Target · " + business(s, s.firms[b.client]));
  if (b.statement) ledger(b, b.statement);
  if (b.pending) ledger(b, b.pending);
  if (b.lastShift)
    console.log(
      "Last casual shift · " +
        person(s, b.lastShift.worker) +
        " earned " +
        b.lastShift.wage +
        "d · cash fell from " +
        b.lastShift.opening +
        "d to " +
        b.lastShift.closing +
        "d",
    );
  if (b.lastSale)
    console.log(
      "Week " +
        b.lastSale.week +
        " · sold " +
        quantity(b.lastSale.qty, b.market) +
        " at " +
        b.lastSale.price +
        "d each",
    );
  if (goods[keyOf(b)])
    console.log(
      "Remaining demand · " +
        quantity(s.demand[keyOf(b)], b.market) +
        " · Fen County has " +
        quantity(s.region.stock[b.market], b.market),
    );
  if (!b.plan && goods[keyOf(b)])
    console.log(
      "Next price · " +
        (b.ask == null
          ? "market price"
          : b.ask + "d for " + quantity(1, b.market)),
    );
  if (b.wagon)
    console.log(
      "Delivery wagon · "+(b.wagon.stock?"horse "+b.wagon.stock.horse+", carriage "+b.wagon.stock.carriage+" · ":"")+"bought in week " +
        b.wagon.since +
        " · " +
        b.wagon.trips +
        " trips",
    );
  for (const d of b.freight || [])
    console.log(
      "Due in week " +
        d.due +
        " · " +
        quantity(d.qty, d.item) +
        " via " +
        carrier(s, d.carrier) +
        " · goods " +
        d.cost +
        "d · freight " +
        d.freight +
        "d",
    );
  for (const row of s.events
    .filter(
      (e) =>
        e[2]?.firm === b.id || e[2]?.customer === b.id || e[2]?.target === b.id,
    )
    .slice(-8))
    console.log("Week " + row[0] + "  " + describe(s, row));
  return true;
}
