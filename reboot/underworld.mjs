import {knownFormationTrade,queueFormation,formationEnabled} from "./formation.mjs";
import {availableCommercialSite,claimCommercialSite} from "./property-sites.mjs";
import {retailLaw} from './bonded-goods.mjs';
import { manage, wagon, incoming, partner } from "./operations.mjs";
import { cards, encounter, wager, check, contracts } from "./encounters.mjs";
import {
  charter,
  recruit,
  depart,
  claim,
  split,
  leader,
  organizations,
} from "./organizations.mjs";
import { personal, found, order, controls, goods, keyOf } from "./commerce.mjs";
import { pay } from "./market.mjs";
import {event, bond} from "./actor-records.mjs";
import { exposure, crew, post, eligible } from "./careers.mjs";

export function command(s, p, cmd, arg, extra, surplus) {
  const n = Number(arg),
    b = s.firms[n],
    g = leader(s, p);
  if (["claim", "leave"].includes(cmd)) check(!arg, "No argument required");
  if (["recruit", "split", "dues"].includes(cmd))
    check(!extra, "One argument required");
  if (Object.hasOwn(cards, cmd)) {
    check(!extra && (cmd !== "heist" || !arg), "Check the encounter target");
    encounter(s, p, cmd, n);
    return true;
  }
  if (
    [
      "found",
      "branch",
      "charter",
      "purchase",
      "sell",
      "order",
      "price",
      "grant",
      "supply",
      "invest",
      "assign",
    ].includes(cmd)
  )
    check(extra && !surplus, "Two arguments required");
  switch (cmd) {
    case "partner":
      check(!surplus, "Use partner FIRM PERSON");
      partner(s, p, b, s.people[Number(extra)]);
      return false;
    case "manage":
      check(!surplus, "Use manage FIRM volume|margin|off");
      manage(s, p, b, extra);
      return false;
    case "wagon":
      check(!extra, "Use wagon FIRM");
      wagon(s, p, b);
      return false;
    case "bet":
      wager(s, p, b, extra, Number(surplus));
      return true;
    case "purchase":
    case "sell":
      personal(s, p, cmd, arg, Number(extra));
      if(cmd==="sell"){
        const law=retailLaw(arg==="liquor"?"bootleg liquor":arg,p.locationWard);
        if(law!=="licensed")exposure(s,p,2,s.criminalMarkets?law:"illicit sale",s.criminalMarkets?s.wards[p.locationWard].name:"Blackwater market");
      }
      return true;
    case "found":
    case "branch":
      found(s, p, arg, Number(extra), cmd === "branch");
      return false;
    case "order":
      check(
        b && !b.plan && !incoming(b),
        "Cancel management and wait for pending deliveries first",
      );
      order(s, p, b, Number(extra));
      return false;
    case "assign": {
      const target = s.firms[Number(extra)];
      check(
        (controls(s, p, b) || (g && b?.org === g.id)) &&
          ["fraud", "extortion", "protection racket"].includes(b.market) &&
          target &&
          !target.closed &&
          target !== b &&
          target.owner !== p.id &&
          (!b.org || target.org !== b.org),
        "Choose a controlled fraud, extortion or protection operation and another open firm",
      );
      b.client = target.id;
      event(
        s,
        p.name + " assigned " + b.name + " to " + target.name,
        "assignment",
        [p.id, target.owner],
        { firm: b.id, target: target.id },
      );
      return false;
    }
    case "supply": {
      check(
        controls(s, p, b) &&
          !b.plan &&
          !incoming(b) &&
          b.branch &&
          goods[keyOf(b)] &&
          ["on", "off"].includes(extra),
        "Choose a controlled goods branch and on or off",
      );
      b.auto = extra === "on";
      return false;
    }
    case "price": {
      const price = Number(extra);
      check(
        controls(s, p, b) &&
          goods[keyOf(b)] &&
          !b.plan &&
          Number.isInteger(price) &&
          price >= 5 &&
          price <= 45,
        "Choose a controlled goods venue and 5–45d",
      );
      b.ask = price;
      return false;
    }
    case "charter":
      charter(s, p, arg, extra, 60);
      return false;
    case "claim":
      claim(s, p);
      return false;
    case "recruit":
      recruit(s, p, s.people[n]);
      return false;
    case "split":
      split(s, p, arg);
      return false;
    case "invest": {
      const amount = Number(extra);
      check(
        b &&
          b.owner === p.id &&
          !b.corporate &&
          Number.isSafeInteger(amount) &&
          amount > 0,
        "Choose your own venue and a positive amount",
      );
      pay(p, b, amount, "capital");
      if (b.closed && b.cash >= 100) {
        const site=availableCommercialSite(s,b.ward,b.id);
        if(site){claimCommercialSite(s,b,site);b.closed=0;}
      }
      event(
        s,
        p.name + " invested " + amount + "d in " + b.name,
        "investment",
        [p.id],
        { firm: b.id, amount },
      );
      return false;
    }
    case "grant": {
      const d = Number(extra);
      check(
        g && b?.org === g.id && Number.isSafeInteger(d) && d > 0,
        "Choose a holding and positive grant",
      );
      pay(g, b, d, "capital");
      if (b.closed && b.cash >= 100) {
        const site=availableCommercialSite(s,b.ward,b.id);
        if(site){claimCommercialSite(s,b,site);b.closed=0;}
      }
      event(
        s,
        g.name + " granted " + d + "d to " + b.name,
        "grant",
        [p.id, b.owner],
        { firm: n, amount: d },
      );
      return false;
    }
    case "dues": {
      const house = s.orgs[p.house];
      check(
        house && Number.isSafeInteger(n) && n > 0,
        "Choose a positive contribution",
      );
      pay(p, house, n);
      event(
        s,
        p.name + " contributed " + n + "d to " + house.name,
        "dues",
        [p.id],
        { org: house.id, amount: n },
      );
      return false;
    }
    case "leave":
      depart(s, p);
      return false;
    default:
      return null;
  }
}

// Autonomous actors use the same settlement, title and court paths as Kit.
export function ambitions(s) {
  contracts(s);
  organizations(s);
  let free = s.people.filter(
    (p) =>
      p.id !== s.playerId && p.rep && p.age >= 18 && !p.barred && !p.sick && p.job == null,
  );
  const foundingWard=p=>s.premiseWorld?.enabled?p.locationWard:p.id%8;
  const hasSpace=p=>s.wards[foundingWard(p)]&&availableCommercialSite(s,s.wards[foundingWard(p)].name,s.firms.length);
  if(formationEnabled(s)){
    if(s.week%8===0){
     const candidates=free.filter(p=>p.cash>=180&&!p.formationIntent&&!s.firms.some(b=>b.owner===p.id)&&hasSpace(p))
       .sort((a,b)=>b.traits.greed-a.traits.greed);
     // Preserve the existing review cadence, but no global line census or
     // instantaneous equity / crew assignment. Actual applications use time.
     for(const p of candidates){
       const key=knownFormationTrade(s,p);
       if(key&&queueFormation(s,p,key,foundingWard(p)))break;
     }
    }
  }else{
  const candidate = free
    .filter((p) => p.cash >= 180 && !s.firms.some((b) => b.owner === p.id) && hasSpace(p))
    .sort((a, b) => b.traits.greed - a.traits.greed)[0];
  if (
    candidate &&
    s.week % 8 === 0
  ) {
    const key = ["hashish", "opium", "liquor"].sort(
      (a, b) =>
        s.firms.filter((f) => keyOf(f) === a).length -
        s.firms.filter((f) => keyOf(f) === b).length,
    )[0];
    const opened = found(s, candidate, key, foundingWard(candidate));
    const worker = free.find(
      (q) =>
        q !== candidate &&
        eligible(q, opened) &&
        !s.firms.some((f) => f.owner === q.id),
    );
    if (worker) {
      post(s, opened, worker, true);
      bond(candidate, worker, 1);
      free = free.filter((q) => q !== worker);
    }
  }
  }
  for (const b of s.firms.filter((b) => b.branch && !b.closed)) {
    const owner = s.people[b.owner],
      k = keyOf(b);
    if (b.plan || incoming(b)) continue;
    if ((owner.id === s.playerId && !b.auto) || !goods[k] || owner.age < 18) continue;
    const reserve =
      b.rent +
      crew(s, b).reduce((n, q) => n + b.rate + 4 * q.rank, 0) +
      b.rate +
      20;
    const qty = Math.min(
      8 - (b.stock[b.market] || 0),
      Math.floor((b.cash - reserve) / goods[k].cost),
      s.region.stock[b.market],
    );
    if (qty > 0 && controls(s, owner, b)) order(s, owner, b, qty);
  }
  // Revalidate the roster after each earlier action/settlement. An actor can
  // become sick, unavailable, employed or suspended during the same batch.
  const available=q=>s.people[q.id]===q&&q.rep&&!q.dead&&q.age>=18&&!q.sick&&!q.barred&&q.job==null;
  if (s.week % 5 === 0) {
    const p = free.filter(available).find((q) => q.cash < 60 && q.traits.greed > 0.35);
    const victim = free.filter(available).find((q) => q !== p && q.cash >= 40);
    if (p && victim) encounter(s, p, "pickpocket", victim.id);
  }
  if (!s.criminalMarkets && s.week % 7 === 0) {
    const gambler = free.filter(available).find(
      (q) => q.cash >= 10 && q.tastes.entertainment > 0.5,
    );
    if (gambler && !s.firms[3].closed && s.firms[3].cash >= 5)
      wager(s, gambler, s.firms[3], "odd", 5);
  }
  if (s.week % 26 === 0) {
    const officer = s.people.find(
      (q) =>
        q.id !== s.playerId &&
        q.rep &&
        !q.sick && !q.barred &&
        q.house &&
        q.rank === 2 &&
        q.service >= 5 &&
        q.cash >= 40 &&
        q.traits.pride > 0.65 &&
        s.firms[q.job]?.org === q.house &&
        s.orgs[q.house]?.leader !== q.id,
    );
    if (officer) claim(s, officer);
    const founder = free.filter(available).find(
      (p) => p.cash >= 100 && !p.house && p.traits.pride > 0.6,
    );
    if (
      founder &&
      !s.orgs.some((g) => g?.name === "Wharf-" + s.week) &&
      (s.criminalMarkets || s.orgs.filter((g) => g?.active).length < 5)
    )
      charter(s, founder, "gang", "Wharf-" + s.week, 60);
    const rebel = free.filter(available).find(
      (q) =>
        q.house &&
        q.cash >= 120 &&
        !leader(s, q) &&
        q.traits.envy > 0.7 &&
        s.firms.some(
          (b) => b.owner === q.id && !b.corporate && b.org === q.house,
        ),
    );
    if (
      rebel &&
      !s.orgs.some((g) => g?.name === "Cross-" + s.week) &&
      (s.criminalMarkets || s.orgs.filter((g) => g?.active).length < 6)
    )
      split(s, rebel, "Cross-" + s.week);
  }
}
