// Advice only. Execution, validation and transfers stay in the existing commands.
import {heldRepresentative} from './title-holder.mjs';
import { disposition } from "./disposition.mjs";

export const FOUND_CAPITAL = 100;
export const REOPEN_CAPITAL = 240;
export const earnedReceipts = new Set(["sales", "goods", "freight", "household bread",
  "tuition", "professional tuition", "meal"]);
const serviceReceipts = new Set(["table stakes", "private bookings"]);

// An owner sees their own settlement. A casual worker learns the line and site
// where they worked, never the proprietor's books. Closed weeks cannot replace
// the last trading result with an empty statement.
export function rememberTrade(s, b) {
  const { week, received, spent } = b.statement;
  const worker = s.people[b.lastShift?.worker];
  if (spent.shift && worker && !worker.dead && !worker.departed) {
    (worker.workplaces ??= {})[b.id] = { week, market: b.market, ward: b.ward };
  }
  const p = s.people[b.owner];
  if (!p || b.corporate || p.dead || p.departed) return;
  if (b.closed && !b.premise?.state?.open) return;
  if (received.capital && !spent.rent && !spent.shift) return;
  const books = p.tradeBooks ??= {};
  const prior = books[b.id];
  if (prior?.week === week) return;
  const receipts = Object.entries(received)
    .filter(([key]) => earnedReceipts.has(key) || serviceReceipts.has(key))
    .reduce((sum,[,amount]) => sum + amount, 0);
  const costs = Object.entries(spent)
    .filter(([key]) => key !== "dividend")
    .reduce((sum,[,amount]) => sum + amount, 0);
  books[b.id] = {
    week, market: b.market, house: b.house, illicit: b.illicit,
    receipts, costs, fine: spent.fine || 0,
    wages: (spent.shift || 0) + (spent.payroll || 0),
    failures: (prior?.failures || 0) + Number(!!b.closed),
    lastSurplus: receipts > costs ? week : prior?.lastSurplus ?? null,
  };
}

// Price a household buffer in weeks of staple provisions and room rent.
// This is a preference, never a claim on a relative's money or a new bill.
export function budget(s, p) {
  const { traits, tastes } = disposition(p);
  const dependents = (p.children || []).filter(id => {
    const child = s.people[id];
    return child && !child.dead && !child.departed && child.age < 18;
  }).length;
  const risk = (traits.pride + traits.greed + 1 - tastes.savings) / 3;
  const room = p.residence?.kind === "rented" ? 4 : 0;
  const weekly = 4 * (1 + dependents) + room;
  const reserve = (p.debt || 0) + weekly * (1 + Math.ceil(3 * tastes.savings));
  return { cash: p.cash, dependents, reserve, risk };
}

// Callers supply only information available to this actor. A recent paid
// workplace is evidence of competition, not a census of current competitors.
export function appraise(s, p, { cost, site, market, experience = 0, worker = false }) {
  const account = budget(s, p);
  const book = p.tradeBooks?.[site];
  const workplaces = Object.entries(p.workplaces || {}).filter(([,v]) =>
    v.market === market && s.week - v.week <= 4);
  const rivals = workplaces.filter(([id]) => Number(id) !== site).length;
  const practiced = Object.values(p.workplaces || {}).some(v => v.market === market);
  const familiar = practiced || experience > 0;
  const result = { ...account, cost, week: s.week, experience, practiced, worker, rivals,
    book: book ?? null, invest: false };
  const decide = (invest, reason) => ({ ...result, invest, reason });
  if (p.cash < cost) return decide(false, "insufficient cash");
  if (p.cash - cost < account.reserve) return decide(false, "household reserve");
  const bold = account.risk >= 0.6;
  if (book) {
    const trading = book.receipts - book.costs + book.fine;
    if (trading > 0 && (book.failures <= 1 || book.receipts > book.costs))
      return decide(true, "paid trade covered costs before penalty");
    if (book.failures > 1 && (!worker || book.wages > 0))
      return decide(false, "repeated loss without new help");
    if (worker && !book.wages && book.lastSurplus != null)
      return decide(true, "labor available after earlier surplus");
    if (bold && (book.receipts || familiar || worker))
      return decide(true, "speculating despite losses");
    return decide(false, "loss without recovery case");
  }
  if (rivals && !bold && !worker) return decide(false, "known competition");
  if (familiar && worker) return decide(true, "trade experience and help");
  if (experience >= 4 && account.risk >= 0.35)
    return decide(true, "experienced operator");
  if (bold && (worker || familiar)) return decide(true, "speculative entry");
  return decide(false, "insufficient evidence");
}

// A retained shuttered title provides no operating role. Keep the historical
// exclusion in the countdown control. Qualifications and wages still settle
// through the ordinary firm labor market.
export function availableForFirmWork(s, p) {
  return !s.firms.some(b => heldRepresentative(b,p) && (!s.premiseWorld?.enabled || !b.closed));
}

// Advice for a *lawful local* capital opportunity whose caller has acquired
// both the dated buyer evidence and a current public supply notice. This is
// not eligibility to found, a promised income or a second employment contract.
export function ordinaryInvestmentPreference(s,p,offer){
 const account=budget(s,p),d=disposition(p);
 const recentWages=(p.namedWageEvidence||[]).filter(r=>r.week>=s.week-4&&r.week<=s.week&&r.paid>0);
 const recentReturns=(p.namedDividendEvidence||[]).filter(r=>r.week>=s.week-4&&r.week<=s.week&&r.paid>0);
 const known=!!offer&&s.people[p.id]===p&&p.locationWard===offer.ward&&
   offer.demandWeek===s.week-1&&offer.supplyWeek===s.week&&
   Number.isSafeInteger(offer.paidUnits)&&offer.paidUnits>0&&Number.isSafeInteger(offer.offeredUnits)&&offer.offeredUnits>0&&
   Number.isSafeInteger(offer.forecastUnits)&&offer.forecastUnits>0&&offer.forecastUnits<=Math.min(offer.paidUnits,offer.offeredUnits)&&
   Number.isSafeInteger(offer.capital)&&offer.capital>=0&&Number.isSafeInteger(offer.margin)&&offer.margin>0&&
   Number.isSafeInteger(offer.payroll)&&offer.payroll>=0;
 const result={week:s.week,...account,virtue:d.virtue,savings:d.tastes.savings,
   knownOpportunity:known,offer:known?{...offer}:null,
   paidWorkWeeks:recentWages.map(r=>({week:r.week,paid:r.paid})),
   investmentReturnWeeks:recentReturns.map(r=>({week:r.week,paid:r.paid})),
   projectedSurplus:known?offer.forecastUnits*offer.margin-offer.payroll:null,
   invest:false};
 const decision=(invest,reason)=>({...result,invest,reason});
 if(!known)return decision(false,'no current local paid opportunity');
 if(result.projectedSurplus<=0)return decision(false,'observed trade does not cover ordinary payroll');
 if(account.cash-offer.capital<account.reserve)return decision(false,'retain household reserve');
 // Reuse the existing .35/.6 experienced/bold appraisal bands: prior paid
 // investment returns are experience, not a guarantee. A cautious saver may
 // keep capital while a diligent actor with a genuine regular wage may prefer
 // known work rather than speculating. Age and employment do not bar title.
 if(account.risk<.35&&!recentReturns.length)return decision(false,'prefer saving to uncertain new investment');
 if(d.virtue==='diligence'&&recentWages.length>=2&&!recentReturns.length&&account.risk<.6)return decision(false,'prefer established paid work');
 return decision(true,recentReturns.length?'known investment returns and local demand':'accept uncertain local trade prospect');
}
