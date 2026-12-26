import {carryingRemaining} from './carrying.mjs';
import {collectable} from './obligations.mjs';
import {propertyCards} from './property-cards.mjs';
import {quantity} from './words.mjs';
import {tagLoss} from "./custody.mjs";
import {snapshotImpact,recordImpact} from './incident-impacts.mjs';
import { pay } from "./market.mjs";
import {event, bond} from "./actor-records.mjs";
import { exposure } from "./careers.mjs";
import { Rng } from "./vendor/rng.mjs";

// These are fictional card checks. A failed draw sends the case to court.
export const cards = {
  pickpocket: { target: "person", chance: 80, heat: 2, prize: 12 },
  theft: { target: "shop", chance: 70, heat: 3 },
  robbery: { target: "shop", chance: 53, heat: 5, prize: 54 },
  heist: { target: "bank", chance: 38, heat: 8, prize: 180 },
  fraud: { target: "shop", chance: 64, heat: 4, prize: 45 },
  extort: { target: "shop", chance: 62, heat: 4, prize: 36 },
  protect: { target: "shop", chance: 75, heat: 2 },
  racket: { target: "shop", chance: 62, heat: 5 },
};
export function check(ok, msg) {
  if (!ok) throw Error(msg);
}
export function roll(s, max) {
  const r = new Rng(s.crimeSeed);
  const result = r.int(1, max);
  s.crimeSeed = r.state;
  return result;
}
export function playable(p) {
  check(
    p.rep && p.age >= 18 && !p.sick && !p.barred,
    "Unavailable during illness or court suspension",
  );
}
export function encounter(s, p, kind, id) {
  playable(p);
  const card = cards[kind]??propertyCards[kind],
    person = card.target === "person",
    bank = card.target === "bank";
  const target = person ? s.people[id] : bank ? s.bank : s.firms[id];
  const victim = person ? target : bank ? null : s.people[target?.owner];
  check(
    target &&
      !target.closed &&
      victim !== p &&
      (!person || (target.rep && target.age >= 18)),
    "Choose another adult or an open rival venue",
  );
  const org = s.orgs[p.house];
  const contract = ["protect", "racket"].includes(kind);
  if (contract)
    check(
      org?.active && !target.contract && target.org !== org.id,
      "Need membership and an unclaimed outside venue",
    );
  if (kind === "racket")
    check(
      org.leader === p.id || p.rank === 2,
      "Only officers can impose a racket",
    );
  if (kind === "fraud") check(p.school, "Study at Union Hall first");
  if (bank)
    check(
      p.experience.street >= 3,
      "Bank encounter requires three street encounters",
    );
  const stock=card.asset?target.wagon?.stock:target.stock;
  const item = card.asset?(stock?.[card.asset]?card.asset:null):
    kind === "theft" || card.goods
      ? Object.keys(target.stock).find((k) => target.stock[k] > 0)
      : null;
  if (kind === "theft" || card.goods)
    check(
      item && carryingRemaining(p)>0,
      "Need goods at the venue and room in your inventory",
    );
  else check(target.cash > 0, "Nothing to collect");
  const beforeImpact=snapshotImpact({cash:target.cash,stock},item);
  const draw = roll(s, 100);
  const guarded = target.contract?.kind === "protect"&&(!target.contract.scheduled||target.contract.served===s.week);
  const success =
    draw <=
    Math.min(
      95,
      card.chance + Math.min(12, p.experience.street || 0) - (guarded ? 25 : 0),
    );
  let amount = 0;
  if (success) {
    if (contract) target.contract = { kind, org: org.id, agent: p.id, left: 6,...(s.criminalMarkets?{scheduled:true}:{}) };
    else if(card.repairs){
      amount=pay(target,s.town,Math.min(card.repairs,target.cash),'repairs');
      target.repairDebt=(target.repairDebt||0)+card.repairs-amount;
      target.damageWeeks=Math.max(target.damageWeeks||0,kind==='arson'?3:1);
    }
    else if (item) {
      stock[item]--;
      p.stock ??= {};
      p.stock[item] = (p.stock[item] || 0) + 1;
    } else {
      amount = pay(target, p, Math.min(card.prize, target.cash));
      if (kind === "extort" && org) pay(p, org, Math.floor(amount / 3));
      if (guarded) {
        const fund = s.orgs[target.contract.org];
        pay(fund, target, Math.min(amount, fund.cash, 20));
      }
    }
    if (!person && !bank) target.standing--;
  }
  if (victim) bond(p, victim, success ? -3 : -1);
  p.experience.street = (p.experience.street || 0) + 1;
  if(card.units){
    const practice=p.offencePractice??={};
    const n=practice[kind]=(practice[kind]||0)+1;
    if(success&&Number.isInteger(Math.sqrt(n)))p.skill++;
  }else if (success) p.skill++;
  const result = success
    ? contract
      ? "six-week claim"
      : item
        ? card.goods ? quantity(1,item) : "one " + item
        : card.repairs?target.name+" paid "+amount+"d for repairs and lost capacity for "+target.damageWeeks+" weeks":amount + "d"
    : "failed";
  event(
    s,
    p.name +
      " • " +
      (card.label??kind) +
      " at " +
      target.name +
      " • " +
      result +
      " (draw " +
      draw +
      ")",
    kind,
    [p.id, ...(victim ? [victim.id] : [])],
    {
      target: target.name,
      success,
      draw,
      amount,
      item: success ? item : null,
      firm: !bank && !person ? id : null,
    },
  );
  if(success&&!contract){const impact=recordImpact(s,{target,subject:victim,kind,accountType:person?"person":bank?"bank":"enterprise",firm:!person&&!bank?id:null,item,stock,before:beforeImpact});if(item)tagLoss(s,p,impact);}
  exposure(
    s,
    p,
    success ? card.heat : 8,
    kind,
    target.name,
    !person && !bank ? id : null,
  );
}
export function contracts(s) {
  for (const b of s.firms) {
    const c = b.contract;
    if (!c) continue;
    const g = s.orgs[c.org],
      agent = s.people[c.scheduled?(c.delegate??c.agent):c.agent];
    if (!g.active || b.closed || agent.house !== c.org) {
      delete b.contract;
      continue;
    }
    if(!collectable(s,b,c,g))continue;
    const beforeImpact=snapshotImpact(b);
    const fee = pay(
      b,
      g,
      Math.min(b.cash, c.kind === "protect" ? 6 : Math.floor(b.sales / 6)),
    );
    const cut = pay(g, agent, Math.floor(fee / 3));
    event(
      s,
      b.name +
        " paid " +
        fee +
        "d to " +
        g.name +
        " for " +
        c.kind +
        " • " +
        cut +
        "d commission",
      "collection",
      [agent.id, b.owner],
      { firm: b.id, org: g.id, fee, cut },
    );
    recordImpact(s,{target:b,subject:s.people[b.owner],kind:"contract payment",accountType:"enterprise",firm:b.id,before:beforeImpact});
    if (!--c.left) delete b.contract;
  }
}
export function wager(s, p, b, side, stake) {
  playable(p);
  check(
    b?.market === "gambling" &&
      !b.closed &&
      ["odd", "even"].includes(side) &&
      Number.isSafeInteger(stake) &&
      stake > 0 &&
      p.cash >= stake &&
      b.cash >= stake,
    "Choose odd or even and a stake covered by both parties",
  );
  const die = roll(s, 6),
    won = (die % 2 === 1) === (side === "odd");
  pay(won ? b : p, won ? p : b, stake);
  p.games = (p.games || 0) + 1;
  event(
    s,
    p.name +
      " bet " +
      side +
      " at " +
      b.name +
      " • rolled " +
      die +
      " • " +
      (won ? "won " : "lost ") +
      stake +
      "d",
    "wager",
    [p.id, b.owner],
    { die, side, stake, won, firm: b.id },
  );
  exposure(s, p, 1, "illegal gaming", b.name, b.id);
}
