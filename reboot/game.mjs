import {runImpact,snapshotImpact,recordImpact} from './incident-impacts.mjs';
import {recordJudgment,runJustice} from './justice.mjs';
import {ASSOCIATION_COMMANDS,prepareAssociation,prepareIncident,INCIDENT_COMMAND} from './association-world.mjs';
import {PREMISE_COMMANDS,preparePremise,syncPremises} from './premise-world.mjs';
import {initOpeningInfrastructure} from './site-coverage.mjs';
import {initializeOpeningHousing} from './opening-housing.mjs';
import {syncPropertySites} from './property-sites.mjs';
import {requestFamilyAid} from './household-aid.mjs';
import {choosePublicDesk,consultPublicDesk} from './public-desk.mjs';
import {runDistrictConversation} from './district-context.mjs';
import {ASSIGNMENT_COMMANDS,runAssignment} from './assignments.mjs';
import {forwardOrderWeek,placeForwardOrder,cancelForwardOrder} from './forward-orders.mjs';
import {authorize,delegationWeek,listShare,takeListedShare} from './delegation.mjs';
import {informationWeek,observeOffers,validateKnownSubscription} from './information.mjs';
import { planCoarseCommutes, initMobility,travelPlan,buyTransit,transitWeek } from './mobility.mjs';
import { initCivic,civicWeek,publicStudy,publicApply,publicResign,civicPetition } from './civic.mjs';
import { initIndustry, industryWeek, exchangeShipment, settleNamedRetail, investIndustry, buyFootwear, settleCityFootwear, prepareLawfulIndustry, lawfulIndustryPaid, applyLawfulJob, resignLawfulJob, finishStapleRetail, openStapleOutlet } from './industry.mjs';
import { seedWardJobs, wardWorkers, wardFood, productionRecord, initWardFood, resetWardFood } from './ward-production.mjs';
import { seedGenealogy, ensureGenealogy } from './genealogy.mjs';
import { initSocial, foundFamilies, socialAction, socialParticipants, socialMarriage, socialWeek, leaveCity, known, available, onVisit, prepareProfileEncounter, completeProfileEncounter } from "./social.mjs";
import { initPopulationHealth } from "./health.mjs";
import { initClock, advanceUnits } from "./clock.mjs";
import { clockUnits, isOccupied, schedule, forced, fatigued, attended, WEEK_BLOCKS } from "./action-time.mjs";
import {actionUnits,UNITS_PER_DAYPART,UNITS_PER_WEEK,UNITS_PER_DAY} from "./action-time.mjs";
import {buyBread,eatBread,buyStaple} from "./provisions.mjs";
import { arrivals, supervise, incoming } from "./operations.mjs";
import {controlled,unmetDemand} from './consumption.mjs';
import {serviceAccounts,volunteer} from './street-services.mjs';
import { closeBooks } from "./market.mjs";
import { setup } from "./organizations.mjs";
import { command, ambitions } from "./underworld.mjs";
import {
  goods,
  inputs,
  controls,
  customers,
  retail,
  demand,
  keyOf,
} from "./commerce.mjs";
import {detail, lives, child, marry, visit, educate, fundChild} from "./lives.mjs";
import {bond, event as log, chance} from "./actor-records.mjs";
import {
  crew as staff,
  post,
  resign,
  risk,
  duty,
  eligible as qualify,
  serve,
  track,
} from "./careers.mjs";
import { build, commission, route,prepareConstruction,settleConstruction,finishConstruction,constructionOccupied } from "./property.mjs";
import { Rng } from "./vendor/rng.mjs";
import { pay, trade, quote, payroll, protection, lawfulStandaloneFirm, fundedLawfulOrder } from "./market.mjs";
const districts = [
  "Old Borough",
  "East Docks",
  "The Rookery",
  "Market Ward",
  "Iron Quarter",
  "West End",
  "Northfields",
  "Southbank",
];
export const houses = ["Independent", "Sable Union", "Bell Street Club"];
const sites = [
  ["Night Jar", "bootleg liquor", 1, 1, 24],
  ["Cloud Rooms", "opium", 2, 2, 29],
  ["Grey Packet", "smuggled silk", 1, 2, 22],
  ["Crown Tables", "gambling", 5, 1, 22],
  ["Velvet Door", "adult vice", 0, 2, 26],
  ["False Mutual", "fraud", 3, 1, 23],
  ["Toll House", "extortion", 4, 2, 20],
  ["Chain Office", "protection racket", 7, 1, 20],
  ["Copper Cup", "bootleg liquor", 7, 2, 25],
  ["Lantern", "opium", 0, 1, 26],
  ["Fen Railway", "freight", 4, 0, 25],
  ["North Mill", "cloth", 6, 0, 25],
  ["Cobb Bakery", "bread", 3, 0, 21],
  ["Union Hall", "tuition", 5, 0, 23],
];
const account = (cash, capacity = 100, stock = {}) => ({
  cash,
  capacity,
  stock,
});
export { staff };
export function upgrade(s) {
  if (s.version === 2 || s.version === 3) {
    setup(s);
    initWardFood(s);
    const result=ensureGenealogy(initSocial(initClock(initPopulationHealth(s))));syncPropertySites(result);return result;
  }
  if (s.version !== 1) throw Error("Unsupported ledger version");
  s.version = 2;
  s.crossings = [{ kind: "crown", firm: null, capacity: 60, toll: 0 }];
  s.socialSeed = s.seed || 1851;
  for (const p of s.people) if (p.rep && !p.trust) detail(p);
  for (const b of s.firms) {
    b.deputy = null;
    b.standing = 0;
    b.asset = { level: 1, project: null };
  }
  setup(s);
  initWardFood(s);
  const result=ensureGenealogy(initSocial(initClock(initPopulationHealth(s))));syncPropertySites(result);return result;
}
export function start(seed = 1851, {extraIndustries=[]} = {}) {
  const names =
    "Kit Nell Ada Percy Rose Will Tom Esther Jane Eli Arthur Mary Edwin Flora Caleb May Olive John Ruth Archie".split(
      " ",
    );
  const family =
    "Finch Hart Shaw Grey Morgan Cole Bell Wade Pike Reed Ward Lane Lake North Moss Day Kent".split(
      " ",
    );
  const people = Array.from({ length: 340 }, (_, id) => ({
    id,
    personalitySeed: (id+813) ^ (seed ^ 1851),
    name: names[id % 20] + " " + family[id % family.length],
    age: id >= 330 ? id - 323 : 19 + (id % 47),
    cash: id ? 80 : 6,
  }));
  people.slice(0, 40).forEach(detail);
  const firms = sites.map(([name, market, ward, house, price], id) => {
    const owner = people[id + 1];
    owner.house = house;
    return {
      ...account(420, 32),
      name,
      market,
      ward: districts[ward],
      house,
      price,
      id,
      owner: owner.id,
      land: 45 + ward * 4,
      squalor: 80 - ward * 8,
      rent: 14,
      rate: 12,
      sales: 0,
      shares: { [owner.id]: 100 },
      closed: 0,
    };
  });
  const s = {
    playerId: 0,
    dynasty: [0],
    version: 1,
    week: 0,
    seed,
    people,
    firms,
    region: account(2000000, 10000),
    town: account(2000000, 10000),
    court: account(0),
    events: [],
    imports: 0,
    exports: 0,
    wards: districts.map((name, i) => ({
      name,
      residents: 5000 + 100 * i,
      workers: 2000 + 50 * i,
      ...account(250000),
    })),
  };
  foundFamilies(s);
  seedGenealogy(s);
  initIndustry(s,extraIndustries);
  initCivic(s);
  initMobility(s);
  upgrade(s);
  // The opening settlement predates the first playable calendar block.
  delete s.clock;
  tick(s);
  ensureGenealogy(initSocial(initClock(initPopulationHealth(s))));
  seedWardJobs(s);
  for(const p of s.people.filter(p=>!p.dead&&!p.departed))observeOffers(s,p);
  initializeOpeningHousing(s);
  initOpeningInfrastructure(s);
  return s;
}
export function census(s) {
  const namedWard = s.people.filter(p=>!p.dead&&!p.departed&&p.wardJob!=null).length;
  const named = s.people.filter((p) => p.job != null).length+namedWard+s.people.filter(p=>!p.dead&&!p.departed&&p.industryJob!=null&&p.job==null).length+s.people.filter(p=>!p.dead&&!p.departed&&(p.civicJob||p.transitJob!=null)).length;
  const aggregate = s.wards.reduce((n, w) => n + w.workers, 0)-namedWard;
  return {
    population:
      s.people.filter((p) => !p.dead && !p.departed).length +
      s.wards.reduce((n, w) => n + w.residents, 0),
    background: s.people.filter((p) => !p.rep && !p.dead && !p.departed).length,
    detailed: s.people.filter((p) => p.rep).length,
    aggregate,
    named,
    employed: aggregate + named,
    open: s.firms.filter((b) => !b.closed).length,
    money: [
      ...s.people,
      ...s.wards,
      ...s.firms,
      ...(s.industry?.facilities||[]),
      ...(s.industry?.forwardOrders||[]),
      ...[s.government,s.federal].filter(Boolean),
      ...(s.transport?.routes||[]),
      s.region,
      s.town,
      s.court,
      s.bank,
      ...s.orgs.slice(1),
    ].reduce((n, a) => n + a.cash, 0),
  };
}
function commerce(s) {
  const { town, region } = s;
  if(!s.industry)initIndustry(s);
  industryWeek(s);
  for (const item of new Set(Object.values(inputs)))
    if (item !== "hashish" && item !== "opium")
      region.stock[item] = Math.min(80, (region.stock[item] || 0) + 25);
  // Each ward is a cooperative employer. One bundle per fifty workers.
  region.stock.timber = Math.min(40, (region.stock.timber || 0) + 2);
  route(s);
  // Court receipts support up to eight local clerk/constable wages.
  s.publicPayroll=0; // actual public receipts and salaries settle through civicWeek
  s.portWages = 0;
  resetWardFood(s);
  region.stock.fibre = 400;
  for (const [i,w] of s.wards.entries()) {
    const lots = w.workers / 50;
    const raw = trade(region, w, "fibre", 100, lots);
    w.stock.fibre -= raw;
    w.stock.textiles = (w.stock.textiles||0)+raw;
    const exported=trade(w, region, "textiles", 300, w.stock.textiles);
    s.exports += exported;
    region.stock.textiles = 0; // external consumption; tracked as exported lots
    const budget=Math.min(w.cash, raw * 200);
    const labor=s.clock?wardWorkers(s,i,raw,budget):{workers:[],wage:0};
    const aggregateWages=pay(w,town,budget-labor.wage);
    // Preserve the original pre-play opening settlement; playable weeks use
    // exact funded portions rather than buying anonymous whole lots first.
    let meals;
    if(s.clock)meals=wardFood(s,i,50*lots);
    else {
      const food=trade(region,town,"food",200,lots);
      town.stock.food-=food;s.imports+=food;s.importedFoodPortions+=food*50;region.foodPortions-=food*50;
      meals={portions:food*50,namedConsumed:0,paid:0,customers:[],aggregateConsumed:food*50};
    }
    productionRecord(s,i,{raw,produced:raw,exported,aggregateWages,...labor,...meals});
  }
  if(s.clock){finishStapleRetail(s);settleCityFootwear(s);forwardOrderWeek(s);}
}
const shiftWage=(p,b)=>b.rate + Math.min(6, p.skill) + 2 * p.school + (p.house && b.house ? 4 : 0);
function work(s, b, p) {
  const wage = shiftWage(p,b);
  if (!qualify(p, b) || b.cash < wage) throw Error("No eligible shift");
  const opening = b.cash;
  pay(b, p, wage, "shift");
  b.shiftCost = wage;
  b.lastShift = { worker: p.id, opening, wage, closing: b.cash };
  p.skill++;
  p.rep[b.house] = (p.rep[b.house] || 0) + 1;
  bond(p, s.people[b.owner], 1);
  p.experience[track(b)] = (p.experience[track(b)] || 0) + 1;
  risk(s, b, p, 2);
  log(
    s,
    b.name + " paid " + p.name + " " + wage + "d for " + b.market,
    "shift",
    [p.id, b.owner],
    { wage, firm: b.id },
  );
}
function operate(s, b, rng) {
  const { town, region, people } = s;
  if (b.closed) {
    b.sales = 0;
    if(s.premiseWorld?.enabled)return; // no involuntary title transfer
    if (--b.closed === 0) {
      const investor = people.find(
        (p) =>
          p.cash >= 240 &&
          p.age >= 18 &&
          p.rep &&
          p.id !== s.playerId &&
          (!p.house || p.house === b.house),
      );
      if (!investor) {
        b.closed = 1;
        return;
      }
      pay(investor, b, 240);
      b.corporate = false;
      b.retainedEarnings=0;
      b.owner = investor.id;
      b.shares = { [investor.id]: 100 };
      log(
        s,
        investor.name + " reopened " + b.name,
        "reopening",
        [investor.id],
        { firm: b.id, cost: 240 },
      );
    }
    return;
  }
  const before = b.cash;
  if(b.repairDebt)b.repairDebt-=pay(b,town,Math.min(b.cash,b.repairDebt),"repairs");
  const crew = staff(s, b);
  const { wage, rent } = payroll(b, crew);
  pay(b, town, rent, "rent");
  for (const p of crew) pay(b, p, wage.get(p.id), "payroll");
  for (const p of crew) serve(s, b, p, wage.get(p.id), rng, attended(s, p, b.id));
  const deputy = people[b.deputy];
  const appointed = people[b.plan?.manager];
  const manager =
    appointed?.job === b.id && !appointed.sick
      ? appointed
      : deputy && !deputy.sick
        ? deputy
        : people[b.owner];
  build(
    s,
    b,
    staff(s, b).some((p) => !p.sick && attended(s, p, b.id)),
  );
  const rival = s.firms.find(
    (r) => r !== b && !r.closed && r.market === b.market,
  );
  const serviced=s.criminalMarkets&&["adult vice","gambling"].includes(b.market);
  const item = serviced?null:inputs[b.market];
  const fundedFinal=lawfulStandaloneFirm(b)&&["cloth","freight"].includes(b.market);
  const price = b.ask ?? quote(b, rng, manager);
  b.quote = price;
  let units =
    4 +
    2 * (b.asset.level - 1) +
    staff(s, b).filter((p) => !p.sick && attended(s, p, b.id)).length * 2 +
    (b.shift ? 3 : 0);

  if (rival && rival.quote) units += Math.sign(rival.quote - price);
  if (rival) units += Math.sign(b.standing - rival.standing);
  if(b.damageWeeks){units=Math.floor(units/2);b.damageWeeks--;}
  units = retail(s, b, units);
  b.shift = false;
  if (item) {
    const delivered =
      b.plan || incoming(b) || (b.branch && goods[keyOf(b)])
        ? 0
        : trade(region, b, item, 6, Math.max(0, 12 - (b.stock[item] || 0)));
    exchangeShipment(s,item,b,delivered,delivered*6);
    // Delivered quotes include loading, local cartage and quay fees.
    s.portWages += pay(region, town, delivered * 4);
    units = Math.min(units, b.stock[item] || 0);
    units = customers(s, b, units);
    if(!fundedFinal)b.stock[item] = (b.stock[item] || 0) - units;
  }
  if (b.market === "bread") {
    b.spoiled = (b.spoiled || 0) + (b.loaves || 0);
    // BazaarBot farmer recipe adapted to grain lots. Each yields one wholesale
    // bundle plus a household reserve, with a larger yield from trained labour.
    b.loaves = units * (crew.length ? 8 : 4);
  }
  let customer = town,
    amount = units * price;
  switch (b.market) {
    case "gambling":
      if(!serviced)amount -= rng.int(0, units) * 12;
      break;
    case "fraud":
      customer = s.firms[b.client] || town;
      amount = rng.next() < 0.3 ? 0 : amount;
      break;
    case "extortion":
      customer = s.firms[b.client ?? 10];
      amount = Math.min(amount, Math.floor(customer.cash / 12));
      break;
    case "protection racket":
      customer = s.firms[b.client ?? 11];
      amount = protection(customer);
      break;
  }
  if (
    customer.closed ||
    (b.client != null &&
      (customer.owner === b.owner || (b.org && b.org === customer.org)))
  )
    amount = 0;
  const accountLoss=customer!==town&&["fraud","extortion","protection racket"].includes(b.market);
  const impactBefore=accountLoss?snapshotImpact(customer):null;
  if(serviced)b.sales=serviceAccounts(b).sales;
  else if(fundedFinal)b.sales=fundedLawfulOrder(b,customer,item,units,price,s.week,amount>0);
  else b.sales = (b.market==="opium"||s.criminalMarkets&&controlled.has(b.market))&&customer===town?settleNamedRetail(s,"opium",b,units,price):pay(customer,b,Math.min(customer.cash,Math.max(0,amount)),"sales");
  if (b.client != null && b.sales){
    log(
      s,
      customer.name + " lost " + b.sales + "d to " + b.name,
      "racket revenue",
      [b.owner, customer.owner],
      { firm: b.id, customer: customer.id, amount: b.sales },
    );
  }
  if(accountLoss&&b.sales)recordImpact(s,{target:customer,subject:s.people[customer.owner],kind:"enterprise account loss",accountType:"enterprise",firm:customer.id,before:impactBefore});
  if (b.branch && goods[keyOf(b)] && b.sales)
    log(
      s,
      b.name +
        " sold " +
        b.lastSale.qty +
        " " +
        b.market +
        " for " +
        b.sales +
        "d",
      "retail",
      [b.owner],
      { firm: b.id, qty: b.lastSale.qty, amount: b.sales },
    );
  if (b.illicit && rng.next() < 0.08) {
    const fine = pay(b, s.court, Math.min(b.cash, 95), "fine");
    manager.record++;
    manager.cases ??= [];
    manager.cases.push({
      week: s.week,
      offence: b.market,
      venue: b.name,
      fine,
      paidBy: b.name,
    });
    recordJudgment(s,manager,{offence:b.market,venue:b.name,firm:b.id,fine,paid:fine,payer:b});
    b.standing--;
    log(s, b.name + " fined " + fine + "d by the bench", "fine", [manager.id], {
      firm: b.id,
      fine,
    });
  }
  b.net = (serviced?serviceAccounts(b).net:0)+b.cash - before - (b.shiftCost || 0);
  b.shiftCost = 0;
  // Distributions are earned from current operating surplus, not working
  // capital or prior investor subscriptions. An enterprise keeps the same
  // minimum operating cushion and retains part of each profitable settlement.
  if(lawfulStandaloneFirm(b))b.weeklyRetainedOpening=b.retainedEarnings||0;
  b.retainedEarnings=Math.max(0,(b.retainedEarnings||0)+b.net);
  const ordinary=Math.max(0,b.net);
  const special=s.week%13===0?Math.max(0,b.retainedEarnings-ordinary)*.5:0;
  const pool=Math.floor(Math.min(b.retainedEarnings,ordinary+special,Math.max(0,b.cash-(b.branch?120:420)))*.8);
  let distributed=0;
  for (const [id, share] of Object.entries(b.shares)) {
    const d = pay(
      b,
      b.corporate ? s.orgs[b.org] : people[id],
      Math.floor((pool * share) / 100),
      "dividend",
    );
    distributed+=d;
    if (!b.corporate && Number(id) === s.playerId && d)
      log(s, b.name + " dividend " + d + "d", "dividend", [s.playerId], {
        firm: b.id,
        amount: d,
      });
  }
  b.retainedEarnings=Math.max(0,b.retainedEarnings-distributed);
  if (b.cash < b.rent) {
    b.closed = 4;
    for (const p of staff(s, b)) resign(s, p, "closure");
    const expenses=Object.entries(b.pending?.spent||{}).filter(([key])=>key!=="dividend").reduce((n,[,amount])=>n+amount,0);
    const reason=b.sales===0?"no receipts":(b.pending?.spent?.fine||0)>0?"penalty loss":b.sales<expenses?"operating deficit":"working capital depleted";
    b.closureReason=reason;
    log(s, b.name + " shuttered: "+reason, "closure", [b.owner], { firm: b.id, reason, receipts:b.sales, expenses, cash:b.cash });
  }
}
function buy(s, b, p) {
  const seller = b.owner;
  pay(p, s.people[seller], 40);
  b.shares[seller] -= 25;
  b.shares[p.id] = (b.shares[p.id] || 0) + 25;
  if (b.shares[p.id] > 50) {
    b.owner = p.id;
    if (p.job === b.id) resign(s, p, "took control");
  }
  log(
    s,
    p.name + " bought 25% of " + b.name + " from " + s.people[seller].name,
    "equity",
    [p.id, seller],
    { firm: b.id },
  );
}
function tick(s) {
  const rng = new Rng(s.seed);
  s.week++;
  if(!s.government)initCivic(s);
  if(!s.transport)initMobility(s);
  choosePublicDesk(s);
  if(s.clock){prepareConstruction(s);prepareLawfulIndustry(s);planCoarseCommutes(s);settleConstruction(s);}
  delegationWeek(s);
  commerce(s);
  demand(s);
  arrivals(s);
  // Workers can go back on the casual list. Employees can purchase a minority stake.
  for (const p of s.people.filter((p) => p.rep && p.id !== s.playerId)) {
    if (
      p.age >= 18 &&
      !p.school &&
      p.skill >= 3 &&
      p.cash >= 100 &&
      !s.firms[13].closed
    ) {
      pay(p, s.firms[13], 16, "tuition");
      p.school = 1;
    }
    if (p.job === null) continue;
    const employer = s.firms[p.job];
    if (
      p.cash >= 150 &&
      p.rep[employer.house] >= 2 &&
      !employer.corporate &&
      employer.shares[employer.owner] === 100 &&
      employer.owner !== p.id &&
      employer.owner !== s.playerId
    ) {
      buy(s, employer, p);
    }
  }
  // Advertised vacancies draw existing background adults into the labour pool.
  const detailed = s.people.filter((p) => p.rep);
  if (
    detailed.length < 40 &&
    s.firms.some((b) => !b.closed && !staff(s, b).length)
  ) {
    const recruit = s.people.find((p) => s.government?.publicDesk?.clerk!==p.id && !p.rep && !p.dead && !p.departed && p.age >= 18 && !constructionOccupied(s,p) && !lawfulIndustryPaid(s,p));
    if (recruit) {
      detail(recruit);
      log(s, recruit.name + " answered the vacancy notices", "applicant", [
        recruit.id,
      ]);
    }
  }
  const candidates = rng.shuffle(
    s.people
      .filter((p) => p.id !== s.playerId)
      .filter(
        (p) =>
          p.rep &&
          !p.sick &&
          p.job === null &&
          !constructionOccupied(s,p) && !lawfulIndustryPaid(s,p) &&
          !s.firms.some((b) => b.owner === p.id),
      ),
  );
  for (const b of rng.shuffle([...s.firms])) {
    const p = candidates
      .filter((p) => qualify(p, b))
      .sort((a, c) => interest(c) - interest(a))[0];
    function interest(q) {
      return chance(
        0.5,
        q.traits.greed,
        1 - q.traits.sloth,
        q.virtue === "diligence" ? 1 : -1,
      );
    }
    let applicant;
    if (p && b.cash >= 24 && !b.shift) {
      candidates.splice(candidates.indexOf(p), 1);
      work(s, b, p);
      if (b.house && p.rep[b.house] >= 2 && s.orgs[b.house]?.active)
        p.house = b.house;
      if (
        !staff(s, b).length &&
        p.job === null &&
        qualify(p, b) &&
        p.rep[b.house] >= 2 &&
        (!b.house || p.house === b.house) &&
        p.trust[b.owner] >= 1 &&
        b.cash >= b.rent + b.rate
      )
        applicant = p;
    }
    operate(s, b, rng);
    if (applicant && !b.closed && b.cash >= b.rent + b.rate)
      post(s, b, applicant);
  }
  if(s.criminalMarkets)unmetDemand(s);
  lives(s);
  ambitions(s);
  socialWeek(s);
  supervise(s);
  informationWeek(s);
  civicWeek(s);
  transitWeek(s);
  if(s.clock)finishConstruction(s);
  closeBooks(s);
  syncPremises(s);
  s.seed = rng.state;
  syncPropertySites(s);
}
function perform(s, line) {
  const [cmd, arg, extra, surplus] = line.trim().split(/\s+/);
  const n = Number(arg),
    p = s.people[s.playerId],
    b = s.firms[n];
  const check = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  if(!surplus&&socialAction(s,p,cmd,arg,extra))return;
  if(s.premiseWorld?.enabled&&b?.closed&&['invest','grant'].includes(cmd))throw Error('Closed property requires an explicit title review');
  const advance = command(s, p, cmd, arg, extra, surplus);
  if (advance !== null) {
    return;
  }
  const count=line.trim().split(/\s+/).length;
  check(cmd==="delegate"?count===4:["listshare","buyshare","forwardorder"].includes(cmd)?count===3:!surplus&&(!extra||cmd==="toll"||cmd==="fund"),"Check argument count");
  switch (cmd) {
    case "apply":
      post(s, b, p);
      break;
    case "lawfulapply":
      check(Number.isSafeInteger(n)&&arg!=null,"lawfulapply FACILITY");
      applyLawfulJob(s,p,s.industry.facilities[n]);
      break;
    case "lawfulresign":
      check(arg==null,"lawfulresign takes no argument");
      resignLawfulJob(s,p);
      break;
    case "forwardcancel":
      check(Number.isSafeInteger(n)&&arg!=null,"forwardcancel CART");
      cancelForwardOrder(s,p,s.industry.facilities[n]);
      break;
    case "forwardorder":
      check(Number.isSafeInteger(n)&&Number.isSafeInteger(Number(extra))&&extra!=null,"forwardorder CART PROCESSOR");
      placeForwardOrder(s,p,s.industry.facilities[n],Number(extra));
      break;
    case "resign":
      resign(s, p, "voluntary");
      break;
    case "ship":
    case "host": {
      const rng = new Rng(s.seed);
      duty(s, s.firms[p.job], p, cmd, rng);
      s.seed = rng.state;
      break;
    }
    case "visit": {
      const q=s.people[n];
      check(q&&known(p,q),"Meet this person before arranging a visit");
      check(q.age<18&&p.children.includes(q.id)&&p.locationWard===(q.locationWard??q.homeWard)||available(s,q),"The contact is busy, elsewhere or resting; meet in person");
      visit(s,p,q);onVisit(s,p,q);
      break;
    }
    case "educate":
      educate(s,p,s.people[n]);
      break;
    case "fund":
      fundChild(s,p,s.people[n],Number(extra));
      break;
    case "marry":
      socialMarriage(s,p,s.people[n],false,extra);
      break;
    case "elope":
      socialMarriage(s,p,s.people[n],true,extra);
      break;
    case "leavecity":
      check(!arg,"Leavecity takes no argument");leaveCity(s,p);
      break;
    case "adopt":
      child(s, p, s.people[p.partner], true);
      break;
    case "expand":
    case "central":
    case "harbour":
      commission(s, b, cmd);
      break;
    case "toll": {
      const c = s.crossings.find((c) => c.kind === arg);
      const price = Number(extra);
      check(
        c &&
          s.firms[c.firm]?.owner === s.playerId &&
          Number.isInteger(price) &&
          price >= 0 &&
          price <= 10,
        "Use toll central|harbour 0–10 on an owned bridge",
      );
      c.toll = price;
      break;
    }
    case "work": {
      check(
        p.job === null && b && qualify(p, b),
        "Check illness, allegiance or schooling",
      );
      work(s, b, p);
      b.shift = true;
      break;
    }
    case "join":
      check(
        p.job === null && !p.house && s.orgs[n]?.active && p.rep[n] >= 2,
        "Earn two marks with that house and leave any other first",
      );
      p.house = n;
      log(s, "Joined " + s.orgs[n].name, "membership", [p.id], { house: n });
      break;
    case "buy": {
      check(
        b &&
          !b.closed &&
          (!b.house || p.house === b.house) &&
          p.rep[b.house] >= 2 &&
          !b.corporate &&
          b.shares[b.owner] >= 25 &&
          b.owner !== s.playerId,
        "Need two marks, matching membership for crime and a seller",
      );
      buy(s, b, p);
      break;
    }
    case "hire": {
      check(
        b && controls(s, p, b) && !b.closed && staff(s, b).length < 3,
        "Need control and a free post",
      );
      const q = s.people.find((q) => s.government?.publicDesk?.clerk!==q.id && !q.rep && !q.dead && !q.departed && q.age >= 18);
      const training = b.market === "fraud" ? 16 : 0;
      check(
        q &&
          (!training || !s.firms[13].closed) &&
          b.cash >= training + 12 + b.rate + b.rent &&
          s.people.filter((q) => q.rep).length < 50,
        "No recruits",
      );
      pay(b, q, 12, "hiring");
      detail(q);
      if (training) {
        pay(b, s.firms[13], training, "tuition");
        q.school = 1;
      }
      q.house = b.house;
      post(s, b, q, true);
      log(s, "Recruited " + q.name + " for " + b.name, "hire", [0, q.id], {
        firm: b.id,
      });
      break;
    }
    case "transitbuy": {const route=s.transport?.routes[n];const paid=buyTransit(s,p,route);log(s,p.name+" bought an omnibus share","transport investment",[p.id],{route:n,paid});break;}
    case "delegate": {authorize(s,p,arg,Number(extra),Number(surplus));break;}
    case "listshare": {listShare(s,p,arg,Number(extra));break;}
    case "buyshare": {takeListedShare(s,p,arg,Number(extra));break;}
    case "industryinvest": {const facility=s.industry?.facilities[n];validateKnownSubscription(s,p,facility);const deal=investIndustry(s,p,facility);log(s,p.name+" invested in "+facility.name,"industrial investment",[p.id,facility.owner],{facility:n,...deal});break;}
    case "publicapply":
      publicApply(s,p,arg);break;
    case "publicresign":
      publicResign(s,p);break;
    case "petition":
      civicPetition(s,p,arg);break;
    case "study":
      if(arg){publicStudy(s,p,arg);break;}
      check(!p.school && !s.firms[13].closed, "Course unavailable");
      pay(p, s.firms[13], 16, "tuition");
      p.school = 1;
      log(s, p.name + " completed the Union Hall course", "school", [p.id]);
      break;
    case "exercise":
      check(!arg && !p.sick, "Exercise unavailable while ill or with arguments");
      p.health.exerciseBlocks=(p.health.exerciseBlocks||0)+1;
      log(s,p.name+" spent time exercising","exercise",[p.id]);
      break;
    case "loan":
      check(!p.debt, "Clear the old balance first");
      const credit =
        p.cash >= 100 || s.firms.some((f) => f.shares[s.playerId]) ? 60 : 40;
      pay(s.bank, p, credit);
      p.bankDebt = credit + 8;
      p.debt = credit + 8;
      break;
    default:
      throw Error("Unknown order");
  }
}

// All accepted commands share the same clock; inspections bypass act in the UI.
export function advanceWorld(s, weeks) {
  advanceUnits(s,tick,weeks*UNITS_PER_WEEK,null,true);
}
// A single timed actor boundary for ordinary actor-specific commands. Domain
// handlers retain their current eligibility and completion rules. NPC callers
// do not replace playerId, and do not acquire a faster simulation clock.
function advanceActor(s,p,activity,units=activity.units){
 return advanceUnits(s,tick,units,{...activity,actorId:p.id},p.id!==s.playerId);
}
const actorAdvance=s=>(p,a,units)=>advanceActor(s,p,a,units);
function requireActiveActor(s,p){
 if(s.gameOver||!p||s.people[p.id]!==p||p.dead||p.departed)throw Error('This actor is unavailable');
}

export function actAssociation(s,actor,line){
 if(s.gameOver)throw Error('Campaign ended');
 const activity=line.trim().startsWith(INCIDENT_COMMAND+" ")?prepareIncident(s,actor,line):prepareAssociation(s,actor,line);
 advanceActor(s,actor,activity);
 return activity.action===INCIDENT_COMMAND?actor.incidentChoices?.at(-1):actor.associationNotice;
}
export function actPremise(s,actor,line){
 if(s.gameOver)throw Error('Campaign ended');
 const activity=preparePremise(s,actor,line);
 advanceActor(s,actor,activity);
 return actor.premiseDecisions?.at(-1);
}
export function actAssignment(s,actor,line){
  requireActiveActor(s,actor);
  return runAssignment(s,actor,line,{eligible:qualify,quote:shiftWage,
    advance:actorAdvance(s),
    settleShift:(p,b)=>{work(s,b,p);b.shift=true;}});
}
export function actDistrictConversation(s,actor,line){
 requireActiveActor(s,actor);
 return runDistrictConversation(s,actor,line,actorAdvance(s));
}
export function actPublicDesk(s,actor,line){
 requireActiveActor(s,actor);
 const [cmd,topic,extra]=line.trim().split(/\s+/);
 if(cmd!=='consultdesk'||extra!=null)throw Error('Choose one ordinary public service topic');
 return consultPublicDesk(s,actor,topic,actorAdvance(s));
}
export function actFamilyAid(s,actor,line){
 requireActiveActor(s,actor);
 return requestFamilyAid(s,actor,line,actorAdvance(s));
}
export function actJustice(s,actor,line){
 if(s.gameOver)throw Error("The dynasty has ended");
 return runJustice(s,actor,line,actorAdvance(s));
}
export function actImpact(s,actor,line){
 if(s.gameOver)throw Error("The dynasty has ended");
 return runImpact(s,actor,line,actorAdvance(s));
}
import {prepareProperty,propertyCommands} from './property-trade.mjs';
export function actProperty(s,p,line){
 requireActiveActor(s,p);
 advanceActor(s,p,prepareProperty(s,p,line));
}
import {consignmentCommands,consignment} from './bonded-goods.mjs';
import {filingCommands,fileDocument} from './civic-filings.mjs';
import {prepareDuty} from './obligations.mjs';
import {incidents,performIncident} from './public-incidents.mjs';
export function actFiling(s,p,line){
 requireActiveActor(s,p);
 return fileDocument(s,p,line,actorAdvance(s));
}
export function actPublicIncident(s,p,line){
 requireActiveActor(s,p);
 return performIncident(s,p,line,actorAdvance(s));
}
function actCore(s, line) {
  const [cmd, arg, extra] = line.trim().split(/\s+/), n = Number(arg);
  const p = s.people[s.playerId];
  if (s.gameOver || p.dead) throw Error("The dynasty has ended; start a new campaign");
  if(p.restrictedUntil>clockUnits(s)&&!['wait','idle','sleep','next'].includes(cmd)&&line.trim()!=='privatework no')throw Error('Currently in '+p.restriction+'. Use idle or wait to advance time.');
  if(consignmentCommands.has(cmd))return consignment(s,p,line,actorAdvance(s));
  if(filingCommands.has(cmd))return actFiling(s,p,line);
  if(cmd==='cover'||cmd==='assigncover')return advanceActor(s,p,prepareDuty(s,p,line));
  if(Object.hasOwn(incidents,cmd))return actPublicIncident(s,p,line);
  if(cmd==='privatework'&&['yes','no'].includes(arg)&&!extra)return volunteer(s,p,arg==='yes');
  if(propertyCommands.has(cmd))return actProperty(s,p,line);
  if(ASSOCIATION_COMMANDS.has(cmd)||cmd===INCIDENT_COMMAND)return actAssociation(s,p,line);
  if(PREMISE_COMMANDS.has(cmd))return actPremise(s,p,line);
  if(ASSIGNMENT_COMMANDS.has(cmd))return actAssignment(s,p,line);
  if(cmd==='discussdistrict')return actDistrictConversation(s,p,line);
  if(cmd==='consultdesk')return actPublicDesk(s,p,line);
  if(['impactreport','impactaid','impactdefer'].includes(cmd))return actImpact(s,p,line);
  if(cmd==='caseconsult'||cmd==='casepay')return actJustice(s,p,line);
  if(cmd==='askfamilyaid')return actFamilyAid(s,p,line);
  if (cmd === "next") {
    if (arg) throw Error("Next takes no argument");
    advanceUnits(s,tick,UNITS_PER_WEEK-clockUnits(s)%UNITS_PER_WEEK);
    return;
  }
  if (cmd === "wait" || cmd === "idle" || cmd === "sleep") {
    const suffix=String(arg||'').match(/^([0-9]+)(u|m|h)$/),count=arg==null&&cmd!=="wait"?1:suffix?Number(suffix[1]):n;
    const units=suffix?(suffix[2]==='u'?count:suffix[2]==='h'?count*4:count/15):count*UNITS_PER_DAYPART;
    if(extra||!Number.isSafeInteger(count)||count<1||cmd==="wait"&&(suffix||count>52)||cmd!=="wait"&&(!Number.isSafeInteger(units)||units<1||units>(cmd==="sleep"?UNITS_PER_DAY:UNITS_PER_WEEK)))throw Error('Choose a valid duration, e.g. sleep 8h, idle 30m or wait 1');
    if (cmd === "wait") for (let i = 0; i < count; i++) {
      p.heat = Math.max(0, p.heat - 1);
      advanceUnits(s,tick,UNITS_PER_WEEK-clockUnits(s)%UNITS_PER_WEEK);
      if (s.gameOver || s.playerId !== p.id) break;
    } else advanceUnits(s,tick,units,cmd);
    return;
  }
  if (forced(p)) {
    advanceUnits(s,tick,actionUnits("forced rest"),"forced rest");
    return { forcedRest: true };
  }
  if(cmd==="walk"||cmd==="ride"){
    if(cmd==="walk"&&extra||cmd==="ride"&&extra==null)throw Error("walk WARD or ride ROUTE WARD");
    const trip=travelPlan(s,p,cmd==="walk"?n:Number(extra),cmd==="walk"?"walk":n);
    if(!trip)throw Error("Already in this district");
    if(cmd==="ride"&&trip.route==null)throw Error("Choose an available omnibus route");
    advanceUnits(s,tick,actionUnits(trip),trip);return;
  }

  // Ordinary work and public social destinations include the actual walk.
  // Invalid commands are rejected before travelling; a valid trip can consume
  // a clock block even if the destination's availability later changes.
  let destination=null;
  if(cmd==='work'){
    const b=s.firms[n];
    if(p.job!==null||!b||!qualify(p,b))throw Error('Check illness, allegiance or schooling');
    const wage=b.rate+Math.min(6,p.skill)+2*p.school+(p.house&&b.house?4:0);
    if(b.cash<wage)throw Error('No eligible shift');
    destination=s.wards.findIndex(w=>w.name===b.ward);
  } else if(cmd==='go'){
    const venues={market:3,garden:5,'reading-room':0};
    if(!Object.hasOwn(venues,arg)||extra)throw Error('Choose a social destination');
    destination=venues[arg];
  }
  if(destination!=null&&destination>=0&&s.transport){
    const from=p.locationWard;let walked=0;
    while(p.locationWard!==destination&&walked<8){
      if(forced(p)){advanceUnits(s,tick,actionUnits('forced rest'),'forced rest');if(s.gameOver||s.playerId!==p.id)return;continue;}
      const trip=travelPlan(s,p,destination,'walk');if(!trip)break;advanceUnits(s,tick,actionUnits(trip),trip);walked++;
      if(s.gameOver||s.playerId!==p.id)return;
    }
    if(walked)log(s,p.name+' walked '+walked+' block(s) to '+s.wards[destination].name,'journey',[p.id],{from,to:destination,blocks:walked});
    if(p.locationWard!==destination)return{travelOnly:true};
    while(forced(p)){advanceUnits(s,tick,actionUnits('forced rest'),'forced rest');if(s.gameOver||s.playerId!==p.id)return;}
  }

  const duration = actionUnits(cmd);
  const participants=socialParticipants(s,cmd,p,arg);
  if(participants.some(id=>s.people[id]?.schedule&&forced(s.people[id])))throw Error("A participant needs rest before meeting you");
  if(cmd==="visit"&&!known(p,s.people[n]))throw Error("Meet this person before arranging a visit");
  if(participants.some(id=>id!==p.id&&isOccupied(s.people[id],clockUnits(s))))throw Error('A participant is occupied with another action');
  if(cmd==='buybread'){if(extra)throw Error('buybread [portions]');buyBread(s,p,arg==null?1:n);}
  else if(cmd==='buyshoes'){if(extra||arg!=null&&(!Number.isSafeInteger(n)||!s.people[n]))throw Error('buyshoes [CHILD]');buyFootwear(s,p,arg==null?p:s.people[n]);}
  else if(cmd==='openstall'){if(arg)throw Error('openstall at your current ward');openStapleOutlet(s,p);}
  else if(cmd==='buyprovision'){if(extra)throw Error('buyprovision [ITEM]');buyStaple(s,p,arg||null);}
  else if(cmd==='eat'){if(arg)throw Error('Eat takes no argument');eatBread(p);p.lastMealDay=Math.floor(clockUnits(s)/UNITS_PER_DAY)+1;}
  else perform(s,line);
  syncPremises(s);
  const profilePending=prepareProfileEncounter(s,p,participants,cmd),profileEnd=clockUnits(s)+duration;
  if(duration)advanceUnits(s,tick,duration,cmd==="work"?{action:cmd,firm:Number(arg),executed:true}:{action:cmd,people:participants,executed:true});
  if(profilePending.length)completeProfileEncounter(s,profilePending,profileEnd);
}

export function act(s,line){const result=actCore(s,line);syncPropertySites(s);return result;}
