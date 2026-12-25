import { business, person, quantity } from "./words.mjs";
import { clockUnits } from "./action-time.mjs";
import { propertyOptions } from "./property-trade.mjs";
import { publicOptions } from "./public-incidents.mjs";
import { held } from "./custody.mjs";

export function playerChoices(s, p, visible) {
  return {
    districtActions: propertyOptions(s, p),
    personActions: publicOptions(s, p, visible),
  };
}
export function streetBook(s, p) {
  const { districtActions, personActions } = playerChoices(s, p);
  const lines = ["STREET BOOK · " + s.wards[p.locationWard]?.name];
  if (p.restrictedUntil > clockUnits(s))
    lines.push(
      p.restriction +
        " · " +
        Math.ceil((p.restrictedUntil - clockUnits(s)) / 96) +
        " days remaining",
    );
  for (const n of s.privateNotes || []) {
    if (!n.balance || ![n.lender, n.borrower].includes(p.id)) continue;
    lines.push(
      person(s, n.borrower) +
        " owes " +
        person(s, n.lender) +
        " " +
        n.balance +
        "d · " +
        n.missed +
        " missed instalments",
    );
  }
  for (const [id, amount] of Object.entries(p.tableDebt || {}))
    lines.push("Betting debt · " + amount + "d to " + business(s, s.firms[id]));
  for (const l of held(s, "person", p.id))
    lines.push(
      "Disputed goods · " +
        quantity(1, l.item) +
        " from " +
        business(s, s.firms[l.origin]),
    );
  for (const b of s.firms) {
    const c = b.contract;
    if (
      !c?.scheduled ||
      c.org !== p.house ||
      ![c.agent, c.delegate, s.orgs[c.org]?.leader].includes(p.id)
    )
      continue;
    lines.push(
      business(s, b) +
        " · " +
        person(s, c.delegate ?? c.agent) +
        " · " +
        (c.served === s.week ? "served" : "due this week") +
        " · " +
        (c.misses || 0) +
        " missed",
    );
  }
  for (const c of s.publicIncidents || [])
    if (c.actor === p.id || c.subject === p.id)
      lines.push(
        "Week " +
          (Math.floor(c.unit / 672) + 1) +
          " · " +
          c.charge +
          " · " +
          c.status,
      );
  if (!districtActions.length && !personActions.length)
    lines.push(
      "No current offers. Look for signs or meet owners during their shift.",
    );
  for (const list of [districtActions, personActions])
    for (const x of list) lines.push(x.command + "   " + x.label);
  return lines.join("\n");
}
