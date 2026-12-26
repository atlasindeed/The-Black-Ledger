import {medicalView} from "./medical.mjs";
import { visiblePeople, shortProfile } from "./social.mjs";
import {
  business,
  role,
  inventory,
  quantity,
  expand,
  charge,
  policy,
} from "./words.mjs";
import { portfolio } from "./portfolio.mjs";
import { goods, keyOf, label } from "./commerce.mjs";
import { members, holdings } from "./organizations.mjs";
import { crew, title } from "./careers.mjs";
export function view(s, line) {
  if (portfolio(s, line)) return true;
  const me = s.people[s.playerId];
  switch (line) {
    case "crime":
      console.log(`BLACKWATER  /  Street book
Type people for adult names and command numbers. Type map for businesses. Actions occupy calendar blocks; fatigue can extend recovery.
At the Old Borough desk, street lists insurance, claims, municipal filings and restitution.
streetloan PERSON   Borrow 12d, repay 16d.   shark PERSON   Offer 16d, collect 24d.
cover FIRM   Attend a local obligation. Officers can assigncover FIRM MEMBER.
privatework yes|no   Opt into or withdraw from private bookings at your own adult post
street   Personal encounters with known adults present, local gaming tables, private bookings, offences, fencing and recovery during a known buyer’s shift
pickpocket PERSON   theft FIRM (inventory)   robbery FIRM   heist (3 street encounters)
fraud FIRM (school)   extort FIRM   protect FIRM (member)   racket FIRM (officer)
assign FIRM TARGET redirects a controlled fraud, extortion or protection business.
Protection covers part of a loss. A racket takes one sixth of the targeted business’s receipts. Both last six weeks.
bet 3 odd 5   or   bet 3 even 5   •   one die, even money
A failed encounter or eight heat means an 18d fine and suspension. See record.

GOODS  /  market shows prices, remaining demand, personal bag and business inventories
purchase hashish 4   sell hashish 4   •   also opium and liquor   •   16 carrying limit
found hashish 2   opens a hashish parlor in the Rookery for 100d. Hire staff and order hashish before waiting.
hire FIRM   invest FIRM 100   order FIRM 6   price FIRM 20   supply FIRM on|off   inspect FIRM
Use street for East Docks imports and local processing. Laudanum is licensed in Old Borough and West End.
Lines: laudanum opium hashish liquor silk gambling fraud protection extortion vice freight cloth
${s.wards.map((w, i) => i + " " + w.name).join(" • ")}

ORGANIZATIONS  /  groups lists affiliations, ranks, cash and holdings
join GROUP after two reputation points   •   claim after 5 weeks as staff, deputy rank and 40d
charter gang NAME   •   family, syndicate or company also available   •   costs 60d
dues AMOUNT   recruit PERSON (18d)   branch LINE WARD (100d)   grant FIRM AMOUNT
split NAME (personal holding, no post, 60d)   leave   •   weekly costs depend on group type and membership`);
      break;
    case "clinic": {
      const v=medicalView(s,me);
      if(!v.established){console.log("No registered public clinic.");break;}
      console.log(v.name+" • "+s.wards[v.ward].name+" • "+v.fee+"d consultation");
      console.log(v.available?"["+v.provider.name+"] Available now. Use consultclinic.":!v.located?"Travel to Old Borough.":!v.needsCare?"No current illness needs care.":"No staffed consultation available at present.");
      if(v.lastReceipt)console.log("Latest receipt: "+v.lastReceipt.providerName+" • "+v.lastReceipt.fee+"d • week "+v.lastReceipt.week);
      break;
    }
    case "people":
      for(const p of visiblePeople(s,me).filter(q=>q.id!==me.id)) console.log("["+p.id+"] "+shortProfile(s,me,p));
      break;
    case "market":
      console.log(
        "You carry " +
          (inventory(me.stock) === "empty" ? "nothing" : inventory(me.stock)) +
          ". Prices are in pennies per packet or case.",
      );
      for (const [k, r] of Object.entries(goods)) {
        const item = label(k);
        console.log(
          "Fen County has " +
            quantity(s.region.stock[item], item) +
            " · buy at " +
            r.cost +
            "d · sell at " +
            (r.price - 5) +
            "d · remaining demand for " +
            quantity(s.demand[k], item),
        );
        for (const b of s.firms.filter((b) => keyOf(b) === k)) {
          console.log(
            "  [" +
              b.id +
              "] " +
              business(s, b) +
              " · " +
              (b.closed ? "closed" : (b.ask || b.quote) + "d each") +
              " · " +
              crew(s, b).length +
              " staff · " +
              quantity(b.stock[item] || 0, item) +
              " in stock · sold " +
              quantity(b.lastSale?.week === s.week ? b.lastSale.qty : 0, item) +
              " this week · " +
              (b.plan
                ? policy(b.plan.mode)
                : b.branch && !b.owner && !b.auto
                  ? "manual orders"
                  : "automatic orders"),
          );
        }
      }
      break;
    case "groups":
      for (const g of s.orgs.slice(1)) {
        console.log(
          g.id,
          g.name,
          g.type,
          g.active
            ? g.cash + "d • " + g.arrears + " weeks unpaid"
            : "dissolved",
          "rival",
          s.orgs[g.rival]?.name || "none",
        );
        if (g.active)
          console.log(
            members(s, g)
              .map(
                (q) =>
                  q.name +
                  (g.leader === q.id
                    ? " (leader)"
                    : q.rank === 2
                      ? " (officer)"
                      : ""),
              )
              .join(", "),
            "\nHoldings",
            holdings(s, g)
              .map((b) => business(s, b))
              .join(", "),
          );
      }
      break;
    case "record":
      console.log(
        "Blackwater Mutual Bank",
        s.bank.cash + "d",
        "Street experience",
        me.experience.street || 0,
        "Convictions",
        me.record,
      );
      for (const c of me.cases || [])
        console.log(
          "Week " +
            c.week +
            " · " +
            charge(s, c.week, me.id, c.offence) +
            " at " +
            expand(s, c.venue) +
            " · " +
            c.fine +
            "d fine paid or owed by " +
            (c.paidBy ? expand(s, c.paidBy) : me.name),
        );
      break;
    default:
      return false;
  }
  return true;
}
