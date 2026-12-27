import {freezeCorporateHoldings} from './corporate-custody.mjs';
import { pay } from "./market.mjs";
import {settleCombinedDebt} from "./liability-settlement.mjs";
import {event, bond} from "./actor-records.mjs";
import { resign } from "./careers.mjs";
import { check } from "./encounters.mjs";

export const members = (s, g) =>
  s.people.filter((p) => p.rep && p.house === g.id);
export const holdings = (s, g) => s.firms.filter((b) => b.org === g.id);
export const leader = (s, p) =>
  s.orgs.find((g) => g?.active && g.leader === p.id);
export function charter(s, p, type, name, capital, rival = null) {
  check(
    ["gang", "family", "syndicate", "company"].includes(type) &&
      name &&
      /^[a-z][a-z0-9-]{1,23}$/i.test(name) &&
      !s.orgs.some((g) => g?.name === name),
    "Use gang, family, syndicate or company and a unique single-word name",
  );
  check(
    !p.house && p.job == null && !leader(s, p) && p.cash >= capital,
    "Leave your old post and house, and cover the charter",
  );
  const g = {
    id: s.orgs.length,
    type,
    name,
    cash: 0,
    leader: p.id,
    active: true,
    rival,
    arrears: 0,
  };
  s.orgs.push(g);
  pay(p, g, capital);
  p.house = g.id;
  p.rep[g.id] = 2;
  event(
    s,
    p.name + " founded " + name + " with " + capital + "d",
    "charter",
    [p.id],
    { org: g.id, capital },
  );
  return g;
}
export function setup(s) {
  if (s.version === 3) return s;
  s.version = 3;
  s.crimeSeed = s.seed || 1851;
  for (const p of s.people) if (p.rep) p.rep = { ...p.rep };
  s.bank = { name: "Blackwater Mutual Bank", cash: 0 };
  pay(s.town, s.bank, Math.min(s.town.cash, 2000));
  s.orgs = [null];
  for (const [id, name, type] of [
    [1, "Sable Union", "syndicate"],
    [2, "Bell Street Club", "family"],
  ]) {
    const chief = s.people.find(
      (p) => p.id !== s.playerId && p.house === id && p.rep && p.age >= 18,
    );
    s.orgs.push({
      id,
      name,
      type,
      leader: chief?.id ?? null,
      active: true,
      rival: 3 - id,
      cash: 0,
      arrears: 0,
    });
  }
  for (const b of s.firms) {
    b.illicit = !!b.house;
    b.org = b.house || null;
    if (b.org) pay(b, s.orgs[b.org], Math.min(b.cash, 10));
  }
  s.demand = { liquor: 31, opium: 21, hashish: 16 };
  s.region.stock.hashish = 20;
}
function successor(s, g, reason) {
  const previousLeader = g.leader;
  const next = members(s, g)
    .filter((p) => p.age >= 18)
    .sort((a, b) => b.rank - a.rank || b.skill - a.skill)[0];
  g.leader = next?.id ?? null;
  const representativeChanges = transfer(s, g);
  if (next)
    event(s, next.name + " succeeded to " + g.name, "succession", [next.id], {
      org: g.id, previousLeader, newLeader: g.leader, reason, representativeChanges,
    });
  else if(previousLeader!=null)
    event(s, g.name + " had no eligible office successor", "office vacancy", [], {
      org: g.id, previousLeader, newLeader: null, reason, representativeChanges,
    });
}
function transfer(s, g) {
  const changes=[];
  for (const b of holdings(s, g).filter(b=>b.corporate)) {
    const ownerBefore=b.owner;
    const titleChanged=g.leader!=null&&b.owner!==g.leader;
    const sharesBefore=titleChanged?{...b.shares}:null;
    if(titleChanged){
      b.owner = g.leader;
      b.shares = { [g.leader]: 100 };
    }
    // Existing mandates draw the named authorizing person's funds, not
    // the organization's. Their personal consent cannot pass to a new
    // office holder, even if a separate estate transfer changed owner
    // before this governance boundary.
    let expiredAuthority=null;
    if(b.authority&&b.authority.owner!==g.leader){
      expiredAuthority={...b.authority,last:b.authority.last?{...b.authority.last}:null};
      delete b.authority;
    }
    if(titleChanged||expiredAuthority)changes.push({firm:b.id,ownerBefore,ownerAfter:b.owner,...(titleChanged?{sharesBefore,sharesAfter:{...b.shares}}:{}),...(expiredAuthority?{expiredAuthority}:{})});
  }
  return changes;
}
// Shared office reconciliation performs only the existing representative
// transition. Periodic dues, organizational support and trade remain in
// organizations(), not in the immediate mortality boundary.
export function reconcileOrganizationOffice(s,g,reason,{dissolveIfVacant=false}={}){
  if(!g?.active||s.people[g.leader]?.house===g.id)return false;
  successor(s,g,reason);
  if(dissolveIfVacant&&g.leader==null)dissolve(s,g);
  return true;
}
export function reconcileCorporateOfficeDeath(s,personId){
  if(s.corporateTitleCustodyPolicy!==true)return;
  for(const g of s.orgs.filter(g=>g?.active&&g.leader===personId&&holdings(s,g).some(b=>b.corporate)))
    reconcileOrganizationOffice(s,g,'death',{dissolveIfVacant:true});
}
export function depart(s, p) {
  const g = s.orgs[p.house];
  check(g, "Already independent");
  const workplace=s.firms[p.job];
  // A lawful post without an affiliation requirement is not the same
  // relationship as voluntary membership in its proprietor's organization.
  if (workplace?.org === g.id && (workplace.house || workplace.illicit))
    resign(s, p, "left organization");
  p.rep[g.id] = (p.rep[g.id] || 0) - 2;
  p.house = 0;
  if (g.leader === p.id) {
    reconcileOrganizationOffice(s,g,'membership withdrawal',{dissolveIfVacant:true});
  }
  event(s, p.name + " left " + g.name, "membership", [p.id], { org: g.id });
}
export function recruit(s, p, q) {
  const g = leader(s, p);
  check(
    g &&
      q?.rep &&
      q.age >= 18 &&
      !q.house &&
      q.job == null &&
      q !== p &&
      g.cash >= 18,
    "Need leadership, an unaffiliated free adult and 18d treasury",
  );
  pay(g, q, 18);
  q.house = g.id;
  q.rep[g.id] = 1;
  bond(p, q, 2);
  event(
    s,
    p.name + " recruited " + q.name + " to " + g.name + " for 18d",
    "recruit",
    [p.id, q.id],
    { org: g.id },
  );
}
export function claim(s, p) {
  const g = s.orgs[p.house],
    b = s.firms[p.job];
  check(
    g?.active &&
      g.leader !== p.id &&
      b?.org === g.id &&
      b.deputy === p.id &&
      p.service >= 5 &&
      p.cash >= 40,
    "Need five weeks of service, a deputy post and 40d contribution",
  );
  pay(p, g, 40);
  const old = g.leader;
  g.leader = p.id;
  const representativeChanges=transfer(s, g);
  if (old != null) bond(p, s.people[old], -3);
  event(s, p.name + " took command of " + g.name, "leadership", [p.id, old], {
    org: g.id, previousLeader:old, newLeader:g.leader, reason:"recorded leadership claim", representativeChanges,
  });
}
export function split(s, p, name) {
  const g = s.orgs[p.house];
  const sites =
    g && holdings(s, g).filter((b) => b.owner === p.id && !b.corporate);
  check(
    g &&
      sites.length &&
      p.cash >= 60 &&
      p.job == null &&
      /^[a-z][a-z0-9-]{1,23}$/i.test(name || "") &&
      !s.orgs.some((o) => o?.name === name),
    "Need a controlled holding, unique name, no post and 60d",
  );
  depart(s, p);
  const next = charter(s, p, "gang", name, 60, g.id);
  g.rival = next.id;
  for (const b of sites) {
    b.org = next.id;
    b.house = b.illicit ? next.id : 0;
    for (const q of s.people.filter((q) => q.job === b.id)) {
      if (q.house === g.id) resign(s, q, "split loyalties");
    }
  }
  event(s, next.name + " broke from " + g.name, "split", [p.id], {
    org: next.id,
    former: g.id,
  });
}
function dissolve(s, g) {
  const chief = s.people[g.leader],sites=holdings(s,g),custody=freezeCorporateHoldings(s,g,sites);
  if(!custody)pay(g, chief?.rep ? chief : s.town, g.cash);
  for (const p of members(s, g)) p.house = 0;
  for (const b of sites) {
    if(custody&&b.corporate)continue;
    b.org = null;
    b.house = 0;
    b.corporate = false;
  }
  g.active = false;
  g.leader = null;
  event(s, g.name + " dissolved", "dissolution", [], { org: g.id,...(custody?{corporateCustody:custody}:{}) });
}
export function organizations(s) {
  for (const g of s.orgs.slice(1)) {
    if (!g.active) continue;
    if (s.people[g.leader]?.house !== g.id) {const old=s.people[g.leader];reconcileOrganizationOffice(s,g,old?.dead?"death":old?.departed?"departure":"office holder unavailable");}
    const roster = members(s, g);
    if (!roster.length) {
      dissolve(s, g);
      continue;
    }
    transfer(s, g);
    const sites = holdings(s, g).filter((b) => !b.closed);
    for (const b of sites) pay(b, g, Math.min(4, Math.max(0, b.cash - 100)));
    // Rival houses contest overlapping trades. The trailing side pays a weekly loss.
    const rival = s.orgs[g.rival];
    if (rival?.active && s.week % 4 === 0) {
      const contested = sites.filter((b) =>
        holdings(s, rival).some(
          (r) => !r.closed && r.market === b.market && r.standing > b.standing,
        ),
      );
      if (contested.length) {
        const loss = pay(g, rival, Math.min(g.cash, contested.length * 5));
        event(
          s,
          g.name + " lost " + loss + "d in disputed trade to " + rival.name,
          "rivalry",
          [g.leader, rival.leader],
          { loss, org: g.id, rival: rival.id },
        );
      }
    }
    // Families pool support for indebted relatives. Companies carry higher overhead.
    if (g.type === "family" && g.cash > 50) {
      const kin = roster.find(
        (q) =>
          q.debt > 0 &&
          roster.some((r) => q.partner === r.id || q.parents.includes(r.id)),
      );
      if (kin) settleCombinedDebt(s,kin,g,5,{payerType:"organization"});
    }
    const due =
      (g.type === "company" ? 4 : g.type === "gang" ? 1 : 2) + roster.length;
    const paid = pay(g, s.town, Math.min(due, g.cash));
    g.arrears = paid === due ? 0 : g.arrears + 1;
    if (g.arrears >= 4) {
      dissolve(s, g);
      continue;
    }
    const chief = s.people[g.leader];
    if (
      chief &&
      chief.id !== s.playerId &&
      s.week % 12 === 0 &&
      g.cash >= 60 &&
      roster.length < 8
    ) {
      const q = s.people.find(
        (p) => p.rep && p.id !== s.playerId && p.age >= 18 && !p.house && p.job == null,
      );
      if (q) recruit(s, chief, q);
    }
  }
}
