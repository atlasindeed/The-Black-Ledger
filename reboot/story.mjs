import {propertyCards} from './property-cards.mjs';
import {playerSuccessionText} from './estate-evidence.mjs';
import { keyOf, inputs } from "./commerce.mjs";
import {
  business,
  firmAt,
  quantity,
  person,
  group,
  carrier,
  policy,
  charge,
  expand,
} from "./words.mjs";

// Resolve historic participants from the event. Today's proprietor or rank
// may be different, so never use a current holding to attribute an old action.
export function describe(s, [week, raw, f]) {
  if (!f) return expand(s, raw);
  const who = (id) => person(s, id),
    at = (id) => firmAt(s, id);
  const [actor, other] = f.actors,
    a = who(actor),
    q = who(other);
  const b = s.firms[f.firm],
    place = b && business(s, b),
    g = group(s, f.org ?? f.house);
  const goods = () => quantity(f.qty, f.item || b.market);
  if(Object.hasOwn(propertyCards,f.kind)){
    const label=propertyCards[f.kind].label;
    if(!f.success)return a+' failed in an attempt at '+label+' at '+place+', run by '+q+'.';
    const effect=f.item?'lost '+quantity(1,f.item):propertyCards[f.kind].repairs?'spent '+f.amount+'d on repairs':'lost '+f.amount+'d';
    return a+' committed '+label+' at '+place+'. '+q+'’s business '+effect+'.';
  }
  switch (f.kind) {
    case "shift":
      return a + " earned " + f.wage + "d for a shift at " + place + ".";
    case "salary":
      return place + " paid " + a + " a weekly wage of " + f.wage + "d.";
    case "post":
      return a + " took a regular job at " + place + " under " + q + ".";
    case "promotion":
    case "delegation":
      return (
        a +
        " became " +
        (raw.match(/(?:promoted to|appointed) (.+?) at /)?.[1] ||
          "a supervisor") +
        " at " +
        place +
        "."
      );
    case "departure":
      if (f.why === "voluntary") return a + " resigned from " + place + ".";
      return (
        a +
        " left " +
        place +
        " after " +
        ({
          conviction: "a conviction",
          "short pay": "receiving less than the agreed wage",
          closure: "the business closed",
          "took control": "taking control of the business",
          "split loyalties": "a split in the organization",
          "left organization": "leaving the organization",
          "seeking better prospects": "deciding to seek better prospects",
          voluntary: "resigning",
        }[f.why] || f.why) +
        "."
      );
    case "founding":
      return (
        a +
        " founded " +
        place +
        (f.corporate
          ? " with 100d from " + g + "’s treasury"
          : " with 100d of personal savings") +
        "."
      );
    case "investment":
      return a + " invested another " + f.amount + "d in " + place + ".";
    case "grant":
      return (
        a +
        " authorized a grant of " +
        f.amount +
        "d from " +
        raw.split(" granted ")[0] +
        " to " +
        place +
        "."
      );
    case "equity":
      return a + " paid " + q + " 40d for a 25% stake in " + place + ".";
    case "partnership":
      return (
        who(f.partner) +
        " invested 40d in " +
        place +
        " for a 25% share, becoming " +
        a +
        "’s business partner."
      );
    case "vehicle":
      return (
        a + " bought a delivery wagon for " + place + ". The business paid 65d."
      );
    case "hire":
      return (
        a +
        " hired " +
        q +
        " at " +
        place +
        ". The business paid " +
        q +
        " 12d on signing."
      );
    case "appointment":
      return (
        a +
        " asked " +
        q +
        " to manage " +
        place +
        ", order " +
        inputs[b.market] +
        " and " +
        policy(f.mode) +
        "."
      );
    case "split":
      return (
        a + " broke away from " + group(s, f.former) + " to lead " + g + "."
      );
    case "dissolution":
      return g + " dissolved.";
    case "cancel":
      return (
        a +
        " stopped regular orders for " +
        place +
        ". Paid deliveries will still arrive."
      );
    case "dividend":
      return a + " received a " + f.amount + "d dividend from " + place + ".";
    case "reopening":
      return (
        a +
        " invested " +
        f.cost +
        "d to reopen " +
        place +
        " as its new owner."
      );
    case "closure":
      return (
        place +
        " closed because it could no longer cover rent. " +
        a +
        " lost the income from the business."
      );
    case "fine":
      return (
        "The court fined " +
        place +
        " " +
        f.fine +
        "d and recorded a conviction against " +
        a +
        ", who was running it."
      );
    case "conviction":
      return (
        "The court convicted " +
        a +
        (f.offence ? " of " + charge(s, week, actor, f.offence) : "") +
        (place ? " at " + place : "") +
        ". " +
        a +
        " paid " +
        f.fine +
        "d" +
        (f.fine < 18 ? " and still owed " + (18 - f.fine) + "d" : "") +
        ". Criminal work was suspended for two weeks."
      );
    case "purchase":
      return (
        a +
        " bought " +
        goods() +
        " from Fen County for " +
        f.price * f.qty +
        "d."
      );
    case "sell":
      return (
        a +
        " sold " +
        goods() +
        " to Blackwater customers for " +
        f.price * f.qty +
        "d."
      );
    case "wholesale":
      return place + " paid Fen County " + f.cost + "d for " + goods() + ".";
    case "retail":
      return (
        place +
        " sold " +
        goods() +
        " to local customers for " +
        f.amount +
        "d."
      );
    case "shipment":
      return (
        a +
        " shipped " +
        goods() +
        " from " +
        place +
        " to Fen County. The business received " +
        f.qty * 24 +
        "d and paid " +
        a +
        " a 6d bonus."
      );
    case "dispatch":
      return (
        q +
        " ordered " +
        goods() +
        " for " +
        place +
        " from Fen County for " +
        f.cost +
        "d, plus " +
        f.freight +
        "d freight and 3d in management pay. Delivery by " +
        carrier(s, f.carrier) +
        " is due in week " +
        f.due +
        "." +
        (f.desired > f.qty
          ? " The order fell short by " +
            quantity(f.desired - f.qty, f.item) +
            " because " +
            ({
              "load limit": "the vehicle was full",
              "supplier short": "the supplier ran out",
              "budget limit": "the business held back money for wages and rent",
            }[f.reason] || f.reason) +
            "."
          : "")
      );
    case "arrival":
      return (
        place +
        " received " +
        goods() +
        " from Fen County via " +
        carrier(s, f.carrier) +
        "."
      );
    case "membership":
      return (
        a +
        (f.house
          ? " joined " + g + ", a " + s.orgs[f.house].type + "."
          : " left " + g + " and lost two reputation points with the group.")
      );
    case "recruit":
      return (
        a + " recruited " + q + " into " + g + ". The group paid " + q + " 18d."
      );
    case "charter":
      return (
        a +
        " founded " +
        g +
        ", a " +
        s.orgs[f.org].type +
        ", with " +
        f.capital +
        "d."
      );
    case "leadership":
      return (
        a +
        " contributed 40d to " +
        g +
        " and took over as leader" +
        (other != null ? " from " + q : "") +
        "."
      );
    case "succession":
      return a + " became the new leader of " + g + ".";
    case "dues":
      return a + " contributed " + f.amount + "d to " + g + "’s treasury.";
    case "rivalry":
      return (
        g +
        " lost " +
        f.loss +
        "d to " +
        group(s, f.rival) +
        " in a trade dispute."
      );
    case "assignment":
      return (
        a +
        " directed " +
        place +
        " against " +
        at(f.target) +
        ", run by " +
        q +
        "."
      );
    case "racket revenue":
      return (
        place +
        " took " +
        f.amount +
        "d from " +
        at(f.customer) +
        ", run by " +
        q +
        "."
      );
    case "collection":
      return (
        place +
        " paid " +
        g +
        " " +
        f.fee +
        "d in " +
        (raw.includes(" for protect ")
          ? "protection fees"
          : "racket payments") +
        ". " +
        a +
        " received " +
        f.cut +
        "d of that payment."
      );
    case "wager":
      return (
        a +
        " bet " +
        f.stake +
        "d on " +
        f.side +
        " at " +
        place +
        ". The die came up " +
        f.die +
        ", so " +
        (f.won ? "the house paid " + a : a + " paid the house") +
        " " +
        f.stake +
        "d."
      );
    case "tournament":
      return (
        a +
        " hosted a gambling tournament at " +
        place +
        ". The house " +
        (f.net < 0 ? "paid players " : "won ") +
        Math.abs(f.net) +
        "d" +
        (f.net > 0 ? " from players" : "") +
        "."
      );
    case "pickpocket":
    case "theft":
    case "robbery":
    case "heist":
    case "fraud":
    case "extort":
    case "racket":
    case "protect": {
      const target = place ? place + ", run by " + q : f.target;
      if (!f.success)
        return (
          a +
          " failed to " +
          {
            pickpocket: "pick the pocket of",
            theft: "steal from",
            robbery: "rob",
            heist: "rob",
            fraud: "defraud",
            extort: "extort money from",
            protect: "secure protection payments from",
            racket: "impose a racket on",
          }[f.kind] +
          " " +
          target +
          "."
        );
      if (f.kind === "protect" || f.kind === "racket")
        return (
          a +
          " secured six weeks of " +
          (f.kind === "protect" ? "protection fees" : "racket payments") +
          " from " +
          target +
          "."
        );
      const verb =
        {
          extort: "extorted",
          fraud: "obtained by fraud",
          pickpocket: "lifted",
        }[f.kind] || "stole";
      return (
        a +
        " " +
        verb +
        " " +
        (f.item ? quantity(1, f.item) : f.amount + "d") +
        " from " +
        target +
        (f.kind === "heist" ? " in a bank heist" : "") +
        "."
      );
    }
    case "marriage":
      return a + " married " + q + ".";
    case "birth":
      return (
        f.actors.slice(1).map(who).join(" and ") +
        " welcomed a child, " +
        a +
        "."
      );
    case "adoption":
      return (
        f.actors.slice(1).map(who).join(" and ") +
        " adopted " +
        a +
        ". " +
        q +
        " paid the 30d adoption fee."
      );
    case "school":
      return (
        a +
        (s.dynasty.includes(actor) ? " completed a course at " : " enrolled at ") +
        at(13) +
        ". " +
        (other == null ? a : q) +
        " paid 16d in tuition."
      );
    case "apprentice":
      return a + " trained as an apprentice at " + at(11) + ".";
    case "estate":
      if(f.custody==="town")return a+(f.cause?" died of "+f.cause+". ":" died. ")+"No eligible beneficiary; "+(f.estate+(f.unclaimedSavings||0))+"d was placed in town custody.";
      return (
        a +
        (f.cause ? " died of " + f.cause + ". " : " died. ") +
        q +
        " inherited " +
        f.estate +
        "d" +
        (f.titles.length
          ? " and control of " + f.titles.map((t) => expand(s, t)).join(" and ")
          : "") +
        "."
      );
    case "player succession": {
      // Old structured events lacked the estate recipient, although some
      // already have an exact archived settlement. Do not rewrite old saves
      // or infer current title/name from a later world state.
      if(!Object.hasOwn(f,'estateRecipient')){
        const e=s.estateRegistry?.find(e=>e.subject.id===actor&&e.week===week&&e.settlement.playerSuccessor===other&&(f.unit==null||e.unit===f.unit));
        if(e&&e.settlement.recipient!==other){
          const successor=e.candidates.find(x=>x.id===other),recipient=e.candidates.find(x=>x.id===e.settlement.recipient);
          if(successor&&(recipient||e.settlement.recipient==null))
            return playerSuccessionText(successor.name,recipient?.name,false,e.settlement.custody)+".";
        }
      }
      return expand(s,raw)+(/[.!?]$/.test(raw)?"":".");
    }
    case "project":
    case "construction": {
      const kind = f.kindOfWork || raw.match(/completed (\w+) works/)?.[1];
      const project =
        kind === "expand" ? "an extension" : "the " + kind + " bridge";
      if (f.kind === "construction")
        return place + " completed " + project + ".";
      const cost = Number(raw.match(/for (\d+)d/)?.[1]);
      if (!cost) return expand(s, raw);
      return (
        a +
        " commissioned " +
        project +
        " for " +
        place +
        ". " +
        (f.equity
          ? a + " contributed " + f.equity + "d and the business paid "
          : "The business paid ") +
        (cost - (f.equity || 0)) +
        "d."
      );
    }
    default:
      return expand(s, raw) + (/[.!?]$/.test(raw) ? "" : ".");
  }
}

const privateEvents=new Set([...Object.keys(propertyCards),'street service','private credit','credit payment','credit refused','property lapse','personal incident','municipal filing','plea','fence','reclaim','duty assignment','duty completed','treatment','medical consultation','public training support']);
export function visibleEvent(s,row){
 const f=row[2];
 return !f||!privateEvents.has(f.kind)||f.actors.includes(s.playerId);
}
export function personal(s, row) {
  const f = row[2];
  return f
    ? f.actors.some(id=>s.dynasty.includes(id)) || s.dynasty.includes(f.partner)
    : row[1].includes(s.people[s.playerId].name);
}
const routine = new Set([
  "retail",
  "wholesale",
  "dispatch",
  "arrival",
  "salary",
  "dividend",
  "collection",
]);
export function milestones(s, rows = s.events) {
  const important = [];
  // Follow the stake at the time of each event, even after a closure or resale.
  const stakes = new Map();
  for (const row of rows) {
    const f = row[2];
    if(!visibleEvent(s,row))continue;
    let relevant = personal(s, row);
    if (f) {
      const id = f.firm,
        market = s.firms[id]?.market;
      const actor = f.actors[0];
      if (f.kind === "founding" || f.kind === "reopening") {
        if (s.dynasty.includes(actor)) stakes.set(id, 100);
        else if ([...stakes.keys()].some((n) => s.firms[n].market === market))
          relevant = true;
      }
      if (f.kind === "equity" && relevant) {
        const share = (stakes.get(id) || 0) + (s.dynasty.includes(actor) ? 25 : -25);
        if (share > 0) stakes.set(id, share);
        else stakes.delete(id);
      }
      if (f.kind === "closure") stakes.delete(id);
      if (f.kind === "investment" && s.dynasty.includes(actor) && !stakes.has(id))
        stakes.set(id, 100);
      if (f.kind === "membership" && !f.house && s.dynasty.includes(actor)) {
        for (const n of stakes.keys())
          if (s.firms[n].corporate && s.firms[n].org === f.org)
            stakes.delete(n);
      }
      if (
        f.kind === "fine" &&
        (stakes.has(id) || (rows !== s.events && s.firms[id]?.owner === s.playerId))
      )
        relevant = true;
      if (
        f.kind === "departure" &&
        f.why === "took control" &&
        rows === s.events
      )
        continue;
      if (
        routine.has(f.kind) ||
        (!s.dynasty.includes(actor) && ["shift", "post"].includes(f.kind))
      )
        continue;
    }
    if (relevant) important.push(row);
  }
  return important;
}

function currentMarket(s) {
  const lines = [];
  for (const b of s.firms) {
    if (
      b.owner !== s.playerId ||
      b.closed ||
      b.lastSale?.week !== s.week ||
      b.lastSale.qty ||
      !b.stock[b.market]
    )
      continue;
    const competitors = s.events.filter(
      ([week, , f]) =>
        week === s.week &&
        f?.kind === "retail" &&
        s.firms[f.firm].market === b.market,
    );
    for (const row of competitors) lines.push(describe(s, row));
    const spent = b.statement?.spent || {};
    lines.push(
      (s.demand[keyOf(b)]===0 ? "With no local demand left, " : "Despite unmet local demand, ") +
        business(s, b) +
        " held " +
        quantity(b.stock[b.market], b.market) +
        " unsold. Wages and rent cost " +
        ((spent.payroll || 0) + (spent.rent || 0)) +
        "d this week.",
    );
  }
  return [...new Set(lines)];
}

export function timeline(s) {
  const history = milestones(s);
  // Preserve family and career history when a large staff turns over often.
  const recent = history
    .filter(
      (row, i) =>
        i >= history.length - 12 ||
        s.dynasty.includes(row[2]?.actors[0]) ||
        !["promotion", "departure", "delegation", "rivalry", "fine"].includes(
          row[2]?.kind,
        ),
    )
    .slice(-40);
  const defining = new Set([
    "marriage",
    "birth",
    "adoption",
    "estate",
    "player succession",
    "game over",
    "diagnosis",
    "leadership",
    "founding",
    "charter",
    "school",
    "project",
    "equity",
  ]);
  const life = history.filter(
    (row) =>
      recent.includes(row) || (defining.has(row[2]?.kind) && personal(s, row)),
  );
  const lines = [s.people[s.playerId].name + " · Life in Blackwater"];
  let last, previous;
  for (let i = 0; i < life.length; i++) {
    const row = life[i];
    const [week, , f] = row;
    if (last !== week)
      lines.push(
        "",
        "Week " + week + " · " + (1851 + Math.floor((week - 1) / 52)),
      );
    let sentence = describe(s, row);
    if (f?.kind === "equity") {
      let count = 1;
      while (
        life[i + 1]?.[0] === week &&
        life[i + 1][2]?.kind === "equity" &&
        life[i + 1][2].firm === f.firm &&
        life[i + 1][2].actors.join() === f.actors.join()
      ) {
        i++;
        count++;
      }
      if (count > 1)
        sentence =
          person(s, f.actors[0]) +
          " paid " +
          person(s, f.actors[1]) +
          " " +
          40 * count +
          "d for a " +
          (count > 2 ? "controlling " : "") +
          25 * count +
          "% stake in " +
          firmAt(s, f.firm) +
          ".";
    }
    if (
      last === week &&
      f?.firm != null &&
      previous?.firm === f.firm &&
      ["hire", "investment", "vehicle", "appointment"].includes(f.kind)
    ) {
      sentence = sentence.replace(firmAt(s, f.firm), "the business");
      if (f.kind === "hire")
        sentence =
          person(s, f.actors[1]) +
          " joined the staff and received 12d on signing.";
      if (f.kind === "vehicle")
        sentence = "The business spent 65d on a delivery wagon.";
      lines[lines.length - 1] += " " + sentence;
    } else lines.push(sentence);
    last = week;
    previous = f;
  }
  if (!history.length) lines.push("No personal milestones recorded yet.");
  const market = currentMarket(s);
  if (market.length)
    lines.push(
      "",
      "Week " + s.week + " · Competition for customers",
      ...market,
    );
  const totals = new Map(),
    collections = new Map();
  for (const row of s.events) {
    const f = row[2];
    if (
      !f ||
      row[0] < (life[0]?.[0] || 1) ||
      !personal(s, row) ||
      !routine.has(f.kind)
    )
      continue;
    const b = s.firms[f.firm];
    if (!b) continue;
    const name = business(s, b);
    let text;
    if (f.kind === "salary") text = "wages";
    if (f.kind === "dividend") text = "dividends";
    if (f.kind === "collection") {
      const key = name + " paid " + group(s, f.org);
      const entry = collections.get(key) ?? { paid: 0, commissions: new Map() };
      entry.paid += f.fee;
      const agent = person(s, f.actors[0]);
      entry.commissions.set(agent, (entry.commissions.get(agent) || 0) + f.cut);
      collections.set(key, entry);
    }
    if (!text) continue;
    const key = text + " from " + name;
    totals.set(key, (totals.get(key) || 0) + (f.amount ?? f.wage ?? f.cut));
  }
  for (const [key, entry] of collections) {
    lines.push(
      "",
      key +
        " " +
        entry.paid +
        "d in total. " +
        [...entry.commissions]
          .map(
            ([agent, cut]) => agent + " received " + cut + "d in commissions.",
          )
          .join(" "),
    );
  }
  if (totals.size)
    lines.push(
      "",
      "Regular income during these weeks",
      ...[...totals].map(([key, v]) => v + "d in " + key + "."),
    );
  lines.push(
    "",
    "Current cash " +
      s.people[s.playerId].cash +
      "d · debt " +
      s.people[s.playerId].debt +
      "d. Use books and a business number to review individual payments.",
  );
  return lines.join("\n");
}
