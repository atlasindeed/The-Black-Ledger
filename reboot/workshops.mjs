// Opt-in workshop contracts. Demand comes only from actual shopping attempts.
// A notice contains aggregate public orders, never a buyer's wallet or traits.
import { industryTransferPrice } from './industry-production-terms.mjs';
import {rankNetworkSuppliers} from './establishment-priors.mjs';
import {facilityWard} from './information.mjs';
import { pay, trade } from './market.mjs';
import { budget as finances } from './business-judgment.mjs';
import { ordinaryCoarseCandidate } from './ordinary-opportunity.mjs';
import { disposition } from './disposition.mjs';
import { budget, UNITS_PER_DAY, WORK_DAYS_PER_WEEK, clockUnits, isOccupied, forced, actionUnits } from './action-time.mjs';
import { coarseAttendance } from './mobility.mjs';
import { releaseIndustryJob, attachRosterEmployment } from './employment.mjs';
import { event } from './actor-records.mjs';
import { wardrobeDesign, wardrobeProducts, batchProducts } from './wardrobe.mjs';
import { purchaseDurable } from './possessions.mjs';
import { demandDefinition } from './industry-definitions.mjs';
import {eligibleRepairOrders,performDurableRepair} from './durable-repair.mjs';
import {qualityByBase,qualityDefinition} from './maker-quality.mjs';
import {beginMakerWork,recordMakerInput,recordMakerLabour,recordMakerOutput,visibleMakerOrigin,transferMakerOrigin} from './maker-provenance.mjs';

const patterns = {
  footwear: {
    chain: 'footwear',
    role: 'cobbler',
    title: 'Shoemakers',
    input: 'leather',
    cost: industryTransferPrice('processor'),
    rate: 6,
    yield: 2,
    effort: 1,
    base: 7,
    capital: 40,
    rent: 2,
  },
  earthenware: {
    chain: 'pottery',
    role: 'potter',
    title: 'Pottery',
    input: 'pottery material lots',
    cost: industryTransferPrice('carrier'),
    rate: 2,
    yield: 1,
    effort: 4,
    base: 3,
    capital: 26,
    rent: 1,
  },
};
// Bind only compatible ordinary household definitions. A new single-output
// durable can reuse the carrier, settlement and possession paths via a pattern.
export function householdWorkshop(chain, demand) {
  const spec = patterns[demand?.product];
  return !!(
    spec &&
    demand.possession &&
    spec.yield === 1 &&
    spec.chain === chain.id &&
    spec.input === chain.raw &&
    spec.base === demand.price
  );
}
export function enableWorkshops(s) {
  if (s.workshops) return;
  if (!s.clock || !s.propertySites || s.industry.facilities.some((f) => f.footwear))
    throw Error('Choose the workshop pilot before the first cobbler opens');
  s.workshops = { version: 1, board: {}, decisions: [], history: [] };
}
const shops = (s, item) => s.industry.facilities.filter((f) => f.workshop?.item === item);
const total = (f) => Object.values(f.stock).reduce((a, b) => a + b, 0);
const live = (p) => p && !p.dead && !p.departed && !p.sick && p.age >= 18;
export const workshopWard = 3;
const market = workshopWard;
const address = (s, f) =>
  s.propertySites.sites.find((x) => x.id === f.workshop.site && x.workshop === f.id);
const vacancy = (s) =>
  s.propertySites.sites.find(
    (x) =>
      x.ward === s.wards[market].name &&
      x.occupant == null &&
      x.workshop == null &&
      !x.project &&
      !x.development &&
      x.priorFirm == null,
  );
const owns = (s, p) => s.industry.facilities.some((f) => !f.closed && f.owner === p.id);
// Same settlement-day allowance as coarseAttendance. Reserve the regular
// workday and ordinary errands even for residents without a shift.
const regular = budget(['sleep', 'work', 'work', 'eat', 'prepare', 'shop']);
const used = (s, p) => (p.workshopTime?.week === s.week ? p.workshopTime.units : 0);
const fits = (s, p, units) => regular + used(s, p) + units <= UNITS_PER_DAY;
function spend(s, p, units) {
  if (!fits(s, p, units)) throw Error('No time left for workshop business');
  p.workshopTime = { week: s.week, units: used(s, p) + units };
}
// Existing settlement-day workshop visit allowance, additionally respecting
// actual current commute units for an intermittent repair visit.
export function repairVisitFits(s,p,units){
 const commute=p.lastCommute?.week===s.week&&p.lastCommute.days>0?Math.ceil(p.lastCommute.units/p.lastCommute.days):0;
 return !p.rep&&p.id!==s.playerId&&p.locationWard===p.homeWard&&fits(s,p,units+commute);
}
export function spendRepairVisit(s,p,units){
 if(!repairVisitFits(s,p,units))throw Error('No time left for repair visit');
 spend(s,p,units);
}
export function fundedRepairWorkshop(s,f){
 const d=patterns.footwear;
 if(!s.workshops||!f?.footwear||!f.workshop||f.closed||!address(s,f)||f.weeklyWeek!==s.week||!f.weekly.some(id=>s.people[id]?.industryJob===f.id&&s.people[id]?.lastLawfulPay?.week===s.week&&s.people[id]?.lastLawfulPay?.facility===f.id&&s.people[id]?.lastLawfulPay?.amount>0))return false;
 const local=s.industry.chains.find(c=>c.id==='livestock'),supplier=local&&s.industry.facilities[local.facilities.at(-1)];
 const raw=f.stock[d.input]||0,buyable=!supplier?.closed&&(supplier?.stock?.[d.input]||0)>0||(s.region.stock[d.input]||0)>0;
 if(!raw&&!buyable||f.cash<d.rate+d.rent+(raw?0:d.cost))return false;
 const queued=s.people.filter(p=>p.repairRequest?.facility===f.id&&p.repairRequest.requestedWeek===s.week).length;
 return queued<d.yield&&Math.floor((f.capacity-total(f)+raw+queued+1)/d.yield)>=1;
}
const visit = 1 + actionUnits('buyshoes');
function record(s, type, f, reason) {
  const x = {
    week: s.week,
    type,
    reason,
    shop: f.name,
    facility: f.id,
    owner: s.people[f.owner]?.name,
    cash: f.cash,
  };
  s.workshops.history.push(x);
  event(s, f.name + ' · ' + type + ' · ' + reason, 'workshop decision', [f.owner], x);
}
function applicants(s, d, owner) {
  return s.people
    .filter(
      (p) =>
        p !== owner &&
        p.homeWard === market &&
        ordinaryCoarseCandidate(s, p, { owner: owner.id }) &&
        !owns(s, p) &&
        p.workshopDecision !== s.week &&
        coarseAttendance(s, p, market) > 0,
    )
    .map((p) => {
      const { traits, tastes } = disposition(p);
      const recent = p.lastLawfulPay?.amount || 0;
      const score = d.rate * (1 - traits.sloth * 0.5) + tastes.savings - recent;
      return { p, score };
    })
    .filter((q) => q.score > 1)
    .sort((a, b) => b.score - a.score);
}
function create(s, p, item, site, worker, old) {
  const d = patterns[item];
  const f = old ?? {
    id: s.industry.facilities.length,
    chain: d.chain,
    stage: 2,
    ward: market,
    name: p.surname + ' ' + d.title + ' · ' + site.ward,
    role: d.role,
    lawfulEmployment: true,
    wageRate: d.rate,
    outside: false,
    owner: p.id,
    shares: { [p.id]: 100 },
    workers: [],
    weekly: [],
    capacityWorkers: 1,
    capacity: 10,
    offered: 0,
    cash: 0,
    stock: { [d.input]: 0, [item]: 0 },
    workshop: {
      item,
      opened: s.week,
      wages: 0,
      made: 0,
      sold: 0,
      receipts: 0,
      rent: 0,
      inputs: 0,
      materialCost: 0,
      ask: d.base,
      paid: {},
      closures: 0,
      reopens: 0,
    },
  };
  if (!old) {
    if (item === 'footwear')
      f.footwear = {
        localRetail: true,
        openingCapital: d.capital,
        founder: p.id,
        opened: s.week,
        bought: 0,
        converted: 0,
        made: 0,
        sold: 0,
        localSold: 0,
        receipts: 0,
        materialsPaid: 0,
        wages: 0,
        byProduct: {},
      };
    s.industry.facilities.push(f);
  } else f.workshop.reopens++;
  pay(p, f, d.capital, 'workshop capital');
  f.closed = false;
  f.workshop.site = site.id;
  site.workshop = f.id;
  site.revision++;
  f.workshop.idle = 0;
  f.workshop.ask = d.base;
  attachRosterEmployment(worker, 'industry', f);
  record(
    s,
    old ? 'reopened' : 'opened',
    f,
    p.name + ' invested ' + d.capital + 'd and employed ' + worker.name,
  );
}
function decide(s, item, notice) {
  const d = patterns[item];
  if (!notice.missed || !vacancy(s)) return;
  const candidates = [];
  for (const p of s.people) {
    if (
      p.homeWard !== market ||
      p.workshopDecision === s.week ||
      !ordinaryCoarseCandidate(s, p) ||
      owns(s, p) ||
      !coarseAttendance(s, p, market)
    )
      continue;
    const { reserve, risk } = finances(s, p);
    if (p.cash < reserve + d.capital || !fits(s, p, 1 + actionUnits('foundsource'))) continue;
    const { traits } = disposition(p);
    const experience = (p.namedWageEvidence || []).some((r) => r.paid > 0 && r.week >= s.week - 4);
    const score =
      risk + 0.12 * Number(experience) + 0.04 * Math.log1p(p.skill || 0) - traits.sloth * 0.25;
    const margin = notice.price * d.yield - d.cost - d.rate / d.effort - d.rent / d.effort;
    const threshold =
      0.48 + (reserve / p.cash) * 0.25 - Math.min(1, notice.missed / (d.effort * d.yield)) * 0.15;
    const staff = applicants(s, d, p);
    if (!staff.length) continue;
    spend(s, p, 1);
    const invest = margin > 0 && score >= threshold;
    const entry = {
      week: s.week,
      item,
      actor: p.name,
      capital: p.cash,
      reserve,
      score,
      threshold,
      worker: staff[0].p.name,
      decision: invest ? 'offer' : 'declined',
    };
    s.workshops.decisions.push(entry);
    if (invest) candidates.push({ p, score, entry });
  }
  // Different readers may act on one notice. Revalidate the shell, labor
  // and remaining demand before each commitment, even across trades.
  let outstanding = notice.missed;
  for (const { p, entry } of candidates.sort((a, b) => b.score - a.score)) {
    const site = vacancy(s);
    if (!site || !outstanding) break;
    if (!ordinaryCoarseCandidate(s, p) || owns(s, p)) continue;
    const worker = applicants(s, d, p)[0]?.p;
    if (!worker) continue;
    const old = shops(s, item).find((f) => f.closed && f.owner === p.id);
    spend(s, p, actionUnits('foundsource'));
    p.workshopDecision = s.week;
    entry.decision = old ? 'reopen' : 'found';
    entry.worker = worker.name;
    create(s, p, item, site, worker, old);
    outstanding = Math.max(0, outstanding - d.effort * d.yield);
  }
}
function close(s, f, why) {
  const site = address(s, f);
  if (site) {
    delete site.workshop;
    site.revision++;
  }
  for (const id of [...f.workers]) releaseIndustryJob(s, s.people[id]);
  f.closed = true;
  f.workshop.closures++;
  f.workshop.closedWeek = s.week;
  record(s, 'closed', f, why);
}
// Same existing workshop purchase plan and terms; an upstream seller may
// allocate output to actual funded standing orders, not speculative founders.
// A dated failed household purchase is not a paid firm order on its own.
export function workshopInputDemand(s, source, input) {
  if (!s.workshops || !source || source.closed || source.outside || source.owner === s.playerId ||
    !(source.shares?.[source.owner] > 50) || !live(s.people[source.owner])) return [];
  const orders = [];
  for (const [item,d] of Object.entries(patterns)) {
    if (d.input !== input || d.cost !== industryTransferPrice('processor')) continue;
    const notice = s.workshops.board[item];
    if (notice?.week !== s.week-1 || !(notice.missed > 0)) continue;
    for (const f of shops(s,item)) {
      if (f.closed || !address(s,f) || f.ward!==facilityWard(source) || f.owner===s.playerId ||
        !(f.shares?.[f.owner]>50) || !live(s.people[f.owner]) || !(f.workshop.sold>0)) continue;
      const workers=f.workers.filter(id=>{
        const p=s.people[id];return live(p)&&p.industryJob===f.id&&(
          p.rep ? (p.schedule?.work?.['industry:'+f.id]||0)>=WORK_DAYS_PER_WEEK*2 :
          p.lastCommute?.week===s.week&&p.lastCommute.work===f.ward&&coarseAttendance(s,p,f.ward)>=1);
      });
      if(!workers.length||!(f.workshop.ask>0)||Math.min(notice.missed,d.yield)*f.workshop.ask<=d.cost+d.rate+d.rent)continue;
      // A conservative subset of the standing purchase engine's ordinary
      // batches: keep rent and one full wage affordable before input expense.
      const stock=f.stock[input]||0,finished=Object.entries(f.stock).filter(([k])=>k!==input).reduce((n,[,q])=>n+q,0);
      const batches=Math.min(d.effort,Math.ceil(Math.max(0,notice.missed-finished)/d.yield),
        Math.floor((f.capacity-total(f)+stock)/d.yield),Math.floor((f.cash-d.rent-d.rate)/d.cost)+stock);
      const quantity=Math.max(0,batches-stock);
      if(quantity>0)orders.push({buyer:f.id,owner:f.owner,product:item,quantity,price:d.cost,observedWeek:notice.week,
        unmet:notice.missed,priorSold:f.workshop.sold,cash:f.cash,workers});
    }
  }
  return orders;
}
export function operate(s, item, source, { wage, markIdleLawfulPay, chain, receipt }) {
  const d = patterns[item],
    notice = s.workshops.board[item];
  const sources=Array.isArray(source)?source:null;
  if (!sources&&item === 'footwear' && !(source.stock.leather > 0)) source = s.region;
  for (const f of shops(s, item)) {
    if (f.closed) continue;
    const b = f.workshop;
    beginMakerWork(s,f,d.input);
    f.weekly = [];
    f.weeklyEffort = 0;
    f.weeklyWeek = s.week;
    markIdleLawfulPay(s, f);
    const sales = b.sold - (b.priorSold || 0);
    b.priorSold = b.sold;
    // Use the shop's realized cost per finished article, including idle rent.
    const finished = b.made + (f.durableRepair?.performed || 0);
    const unitCost = finished ? Math.ceil((b.materialCost + b.wages + b.rent) / finished) : d.base;
    const pressure = notice?.missed && !f.stock[item] && (sales || unitCost > b.ask);
    b.ask = Math.max(d.base, Math.min(d.base + 1, b.ask + (pressure ? 1 : !sales ? -1 : 0)));
    if (!address(s, f)) {
      close(s, f, 'lost tenancy');
      continue;
    }
    if (f.cash < d.rent) {
      close(s, f, 'cannot cover site rent');
      continue;
    }
    pay(f, s.town, d.rent, 'workshop rent');
    b.rent += d.rent;
    if (!f.workers.length) {
      const worker = applicants(s, d, s.people[f.owner])[0]?.p;
      if (worker) attachRosterEmployment(worker, 'industry', f);
    }
    const repairs = f.footwear ? eligibleRepairOrders(s,f).slice(0,d.yield) : [];
    const quality=qualityByBase(s,item)?.variant;
    const carefulWanted=!!quality&&notice?.week===s.week-1&&notice.qualityMissed>0&&!f.stock[quality.product]&&quality.workUnits<=d.effort&&quality.price>=d.cost+Math.ceil((d.rate+d.rent)*quality.workUnits/d.effort);
    const target = Math.max(carefulWanted?1:0,Math.ceil(repairs.length / d.yield),Math.ceil((sales + (notice?.missed || 0) - (f.stock[item] || 0)) / d.yield));
    const lots = Math.max(
      0,
      Math.min(
        d.effort,
        target,
        Math.floor((f.capacity - total(f) + f.stock[d.input] + repairs.length) / d.yield),
        Math.floor((f.cash - d.rate) / d.cost) + f.stock[d.input],
      ),
    );
    b.plan = lots;
    if (!lots || !f.workers.length || f.cash < d.rate) {
      b.idle++;
      continue;
    }
    if(sources){source=rankNetworkSuppliers(s,f,sources.filter(q=>!q.closed&&q.stock[d.input]>0),d.input,Math.max(0,lots-f.stock[d.input]))[0]??(item==='footwear'?s.region:null);}
    else if (item === 'footwear' && !source.stock.leather) source = s.region;
    if (source && !source.closed && source.stock[d.input] > 0 && lots > f.stock[d.input]) {
      const bought = trade(source, f, d.input, d.cost, lots - f.stock[d.input]);
      recordMakerInput(s,f,d.input,source,bought,d.cost);
      receipt(
        s,
        chain,
        'workshop materials',
        source === s.region ? 'regional exchange' : source.name,
        f.name,
        d.input,
        bought,
        bought * d.cost,
        [source.owner, f.owner].filter((id) => id != null),
      );
      if (f.footwear && source !== s.region) chain.delivered += bought;
      b.inputs += bought;
      b.materialCost += bought * d.cost;
      if (f.footwear) {
        const channel = source === s.region ? 'exchangeLeather' : 'namedLeather';
        f.footwear[channel] = (f.footwear[channel] || 0) + bought;
        f.footwear.bought += bought;
        f.footwear.materialsPaid += bought * d.cost;
      }
    }
    if (!f.stock[d.input]) {
      b.idle++;
      continue;
    }
    const ledger = { wages: 0, wageRate: d.rate };
    wage(s, f, ledger);
    b.wages += ledger.wages;
    for (const id of f.weekly) b.paid[id] = (b.paid[id] || 0) + s.people[id].lastLawfulPay.amount;
    if (f.footwear) f.footwear.wages += ledger.wages;
    const priorCredit=b.credit||0,workers=recordMakerLabour(s,f);
    b.credit = (b.credit || 0) + ledger.wages * d.effort;
    const paidRepairs = ledger.wages >= d.rate && f.weekly.length ? repairs : [];
    const capacity = Math.floor((f.capacity-total(f)+f.stock[d.input]+paidRepairs.length)/d.yield);
    const availableWork=Math.floor(b.credit/d.rate);
    let made = Math.min(lots, f.stock[d.input], availableWork,Math.max(0,capacity));
    const careful=carefulWanted&&made>0&&availableWork>=quality.workUnits;
    if(careful)made=Math.min(made,availableWork-quality.workUnits+1);
    if(quality&&made){const used=made+Number(careful)*(quality.workUnits-1);if(used>availableWork)throw Error('Workmanship exceeds paid productive capacity');const a=b.qualityWork??={ordinary:0,careful:0,workUnits:0,availableUnits:0,materialLots:0,sold:0,receipts:0};a.ordinary+=made-Number(careful);a.careful+=Number(careful);a.workUnits+=used;a.availableUnits+=availableWork;a.materialLots+=made;a.last={week:s.week,availableWork,used,ordinary:made-Number(careful),careful:Number(careful),materialLots:made,paidWages:ledger.wages};}
    b.credit %= d.rate;
    f.stock[d.input] -= made;
    if (made && !f.footwear) {
      chain.converted += made;
      const ordinaryMade=made-Number(careful);
      if(ordinaryMade){chain.byGood[item] = (chain.byGood[item] || 0) + ordinaryMade;
      receipt(s, chain, 'abstract conversion', f.name, f.name, item, ordinaryMade, 0, f.weekly);}
      if(careful){chain.byGood[quality.product]=(chain.byGood[quality.product]||0)+1;receipt(s,chain,'abstract conversion',f.name,f.name,quality.product,1,0,f.weekly);}
    }
    for (let n = 0; n < made; n++) {
      const isCareful=careful&&n===0;
      let goods = f.footwear ? batchProducts(f,s) : [isCareful?quality.product:item];
      if (f.footwear) {
        f.footwear.converted++;
        if (paidRepairs.length) {
          (f.durableRepair??={performed:0,receipts:0,lastBatch:[]}).lastBatch=[];
          goods=goods.slice(paidRepairs.length);
          for(const repair of paidRepairs)performDurableRepair(s,f,repair,f.weekly,d.input);
        }
      }
      recordMakerOutput(s,f,d.input,goods,{workers,priorCredit,weeklyWages:ledger.wages,effort:d.effort,plannedBatches:made,batchOrdinal:n+1,repairs:paidRepairs.length,...(quality?{workmanship:{workUnits:isCareful?quality.workUnits:1,serviceWeeks:isCareful?quality.serviceWeeks:qualityByBase(s,item).baseServiceWeeks}}:{})});
      for (const k of goods) {
        f.stock[k] = (f.stock[k] || 0) + 1;
        b.made++;
        if (f.footwear) {
          const row = (f.footwear.byProduct[k] ??= { made: 0, sold: 0, receipts: 0 });
          row.made++;
          f.footwear.made++;
        }
      }
    }
    b.idle = made ? 0 : b.idle + 1;
  }
}
export function failedVisit(s, p) {
  if (fits(s, p, visit)) spend(s, p, visit);
}
export function publishOrders(s, item, funded, missed, workmanship=null) {
  const notice = { week: s.week, ward: market, price: patterns[item].base, funded, missed,...(workmanship?{qualityFunded:workmanship.funded,qualityMissed:workmanship.missed}:{}) };
  s.workshops.board[item] = notice;
  decide(s, item, notice);
}
const definition = (s, k) => {
  const q=qualityDefinition(s,k);if(q)return q;
  const d = wardrobeDesign(k);
  if (d) return d;
  const h = demandDefinition(s.industry.chains.find((c) => c.id === patterns[k]?.chain) || {});
  if (h?.product === k && h.possession) return { ...h.possession, product: k, price: h.price };
};
export function offers(s, p, coarse = false) {
  if (
    !s.workshops ||
    !live(p) ||
    s.people[p.id] !== p ||
    (coarse
      ? !fits(s, p, visit) || p.rep || p.homeWard !== market || !coarseAttendance(s, p, market)
      : !p.rep || p.locationWard !== market)
  )
    return [];
  return s.industry.facilities.flatMap((f) => {
    if (!f.workshop || f.closed || !address(s, f) || f.owner === p.id) return [];
    const b = f.workshop;
    const quality=qualityByBase(s,b.item)?.variant;
    return (f.footwear ? wardrobeProducts().map((d) => d.product) : [b.item,...(quality?[quality.product]:[])]).map((product) => ({
      facility: f.id,
      seller: f.name,
      product,
      price: quality?.product===product?quality.price:definition(s, product).price + b.ask - patterns[b.item].base,
      ...(quality?{serviceWeeks:quality.product===product?quality.serviceWeeks:qualityByBase(s,b.item).baseServiceWeeks,...(quality.product===product?{workmanship:quality.labelledBenefit}:{})}:{}),
      stock: f.stock[product] || 0,
      ...(visibleMakerOrigin(s,f,product)?{makerOrigin:visibleMakerOrigin(s,f,product)}:{}),
    }));
  });
}
export function order(s, p, q, wearer = p, coarse = false) {
  if (
    s.people[wearer.id] !== wearer ||
    (wearer !== p &&
      (!(wearer.parents || []).includes(p.id) ||
        p.homeWard !== wearer.homeWard ||
        wardrobeDesign(q.product)?.category !== 'footwear'))
  )
    throw Error('Invalid recipient');
  if (
    !coarse &&
    (s.gameOver || isOccupied(p, clockUnits(s)) || forced(p) || p.restrictedUntil > clockUnits(s))
  )
    throw Error('Buyer unavailable');
  const current = offers(s, p, coarse).find((x) => x.facility === q.facility && x.product === q.product);
  if (!current || current.price !== q.price || !current.stock || p.cash < q.price)
    throw Error('No funded local offer at that price');
  const f = s.industry.facilities[q.facility],
    b = f.workshop,
    d = definition(s, q.product);
  const shoe = d.category === 'footwear';
  beginMakerWork(s,f,patterns[b.item].input);
  const x = purchaseDurable(s, {
    payer: p,
    recipient: wearer,
    seller: f,
    definition: d,
    price: q.price,
    wearNow: !!f.footwear,
    household: !f.footwear,
    replaceExpiredHousehold: coarse && !f.footwear,
    fittedFor: shoe ? wearer.id : null,
    replaceWeek: shoe
      ? s.week + (wearer.age < 18 ? Math.ceil(d.serviceWeeks / 2) : d.serviceWeeks)
      : null,
  });
  transferMakerOrigin(s,f,patterns[b.item].input,q.product,x);
  if (coarse) spend(s, p, visit);
  b.sold++;
  b.receipts += q.price;
  if(qualityDefinition(s,q.product)){const a=b.qualityWork;if(!a)throw Error('Missing actual workmanship production');a.sold++;a.receipts+=q.price;}
  if (f.footwear) {
    const a = f.footwear,
      row = a.byProduct[q.product];
    a.sold++;
    a.localSold++;
    a.receipts += q.price;
    row.sold++;
    row.receipts += q.price;
    a.lastSale = {
      week: s.week,
      payer: p.id,
      wearer: wearer.id,
      paid: q.price,
      product: q.product,
      item: x.id,
    };
  }
  const receipt = {
    week: s.week,
    buyer: p.name,
    wearer: wearer.name,
    shop: f.name,
    item: x.id,
    product: q.product,
    price: q.price,
    ...(x.makerOrigin?{makerOrigin:{maker:x.makerOrigin.maker,madeWeek:x.makerOrigin.week,batch:x.makerOrigin.batch,unit:x.makerOrigin.unit}}:{}),
  };
  b.lastSale = receipt;
  if (!f.footwear) {
    const chain = s.industry.chains.find((c) => c.id === f.chain);
    chain.durableSales ??= {};
    chain.durableSales[q.product] = (chain.durableSales[q.product] || 0) + 1;
    chain.delivered++;
  }
  return receipt;
}
export function visitWorkshop(s, p, line, advance) {
  const [cmd, id, product, extra] = line.trim().split(/\s+/);
  if (
    !s.workshops ||
    !live(p) ||
    !p.rep ||
    s.gameOver ||
    s.people[p.id] !== p ||
    p.locationWard !== market ||
    isOccupied(p, clockUnits(s)) ||
    forced(p) ||
    p.restrictedUntil > clockUnits(s)
  )
    throw Error('Visit Market Ward when free');
  const list = offers(s, p);
  if (cmd === 'makers' && !id) {
    p.makerVisit = { week: s.week, list };
    advance(s, p, { action: 'makers', executed: true }, 1);
    return {
      text:
        list
          .map((q) => q.facility + ' ' + q.seller + ' · ' + q.product + ' ' + q.price + 'd × ' + q.stock+(q.serviceWeeks?' · service '+q.serviceWeeks+' weeks':'')+(q.makerOrigin?' · next article made week '+q.makerOrigin.madeWeek:''))
          .join('\n') || 'No open workshops',
    };
  }
  const q =
    p.makerVisit?.week === s.week &&
    p.makerVisit.list.find((x) => String(x.facility) === id && x.product === product);
  if (cmd !== 'buyfrom' || extra || !q) throw Error('Inspect makers before choosing a seller');
  const receipt = order(s, p, q);
  advance(s, p, { action: 'buyshoes', executed: true }, actionUnits('buyshoes'));
  return {
    ...receipt,
    text: p.name + ' paid ' + receipt.price + 'd to ' + receipt.shop + ' for ' + product,
  };
}
