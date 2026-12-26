import {rememberTrade} from "./business-judgment.mjs";
import {recordPoolTransfer,closePoolLedgers} from "./pool-ledger.mjs";
// Adapted from DopeWars.js Coat (assets/js/models.js). See vendor notices.
function record(b, d, category) {
  if (!b.shares || !d) return;
  b.pending ??= { opening: b.cash, received: {}, spent: {} };
  const column = d > 0 ? b.pending.received : b.pending.spent;
  column[category] = (column[category] || 0) + Math.abs(d);
}
// Independent lawful firms can receive real orders, bread purchases and tuition
// after their own operation has already settled. Reconcile retained earnings
// once with the full weekly statement, while preserving the ordinary weekly
// distribution schedule and later quarterly review.
// Financing is not operating income. The shared journal preserves its actual
// cash movements while earnings and the municipal assessment exclude capital.
export const isCapitalReceipt=category=>category.includes('capital');
export const receiptsWithoutCapital=account=>Object.entries(account.pending?.received||{}).filter(([category])=>!isCapitalReceipt(category)).reduce((n,[,amount])=>n+amount,0);
const earnedReceipts = new Set(['sales','goods','freight','household bread','tuition','professional tuition','meal']);
export const lawfulStandaloneFirm = b => !b.illicit && !b.house && !b.corporate;
export function reconcileLawfulEarnings(b){
  if(!lawfulStandaloneFirm(b))return undefined;
  const receipts=Object.entries(b.pending?.received||{}).filter(([k])=>earnedReceipts.has(k)).reduce((n,[,v])=>n+v,0);
  const expenses=Object.entries(b.pending?.spent||{}).filter(([k])=>k!=='dividend').reduce((n,[,v])=>n+v,0);
  const earnedNet=receipts-expenses;
  const distributed=b.pending?.spent?.dividend||0;
  const opening=b.weeklyRetainedOpening??b.retainedEarnings??0;
  b.retainedEarnings=Math.max(0,opening+earnedNet-distributed);
  delete b.weeklyRetainedOpening;
  return earnedNet;
}
export function closeBooks(s) {
  for (const b of [...s.firms,...(s.industry?.facilities||[])]) {
    const earnedNet=s.firms.includes(b)?reconcileLawfulEarnings(b):undefined;
    b.statement = {
      week: s.week,
      ...(b.pending || { opening: b.cash, received: {}, spent: {} }),
      closing: b.cash,
      ...(earnedNet===undefined?{}:{earnedNet}),
    };
    if(s.premiseWorld?.enabled&&s.firms.includes(b))rememberTrade(s,b);
    delete b.pending;
  }
  closePoolLedgers(s);
}
export function pay(from, to, d, category = "other") {
  if (!Number.isSafeInteger(d) || d < 0 || from.cash < d)
    throw Error("Insufficient funds");
  record(from, -d, category);
  record(to, d, category);
  recordPoolTransfer(from,-d,category);
  recordPoolTransfer(to,d,category);
  from.cash -= d;
  to.cash += d;
  return d;
}
// Cloth and freight use a just-in-time input unit when an actual final order
// settles. An offered capacity unit is not yet produced or a delivered service.
// Unfunded/uncommitted units retain their physical input; no finished goods are
// returned to raw stock. Existing posted quotes, payroll and buyer stay intact.
export function fundedLawfulOrder(b,buyer,item,offered,price,week,approved=true){
  if(!lawfulStandaloneFirm(b)||!['cloth','freight'].includes(b.market)||!Number.isSafeInteger(offered)||offered<0||!Number.isSafeInteger(price)||price<=0)throw Error('Invalid lawful final order');
  const inputBefore=b.stock[item]||0,buyerCashBefore=buyer.cash;
  const funded=approved?Math.min(offered,inputBefore,Math.floor(buyer.cash/price)):0;
  const paid=funded*price;
  pay(buyer,b,paid,'sales');b.stock[item]=inputBefore-funded;
  const last={week,item,offered,funded,uncommitted:offered-funded,price,paid,inputBefore,inputAfter:b.stock[item],buyerCashBefore,buyerCashAfter:buyer.cash};
  const history=b.lawfulFulfillment??={offered:0,funded:0,uncommitted:0,paid:0};
  for(const k of ['offered','funded','uncommitted','paid'])history[k]+=last[k];
  history.last=last;
  return paid;
}
export function trade(from, to, item, price, wanted, category="goods") {
  const room = to.capacity - Object.values(to.stock).reduce((a, b) => a + b, 0);
  const qty = Math.min(
    wanted,
    room,
    from.stock[item] || 0,
    Math.floor(to.cash / price),
  );
  pay(to, from, price * qty, category);
  from.stock[item] = (from.stock[item] || 0) - qty;
  to.stock[item] = (to.stock[item] || 0) + qty;
  return qty;
}
// Original Gangster systems/economy.ts businessProfit, weeklyEconomy,
// premises.ts protectionFee and goodsStorage.ts retail limits, adapted for penny accounts.
export function quote(b, rng, manager) {
  const location = 0.55 + b.land / 110;
  const slum = 1 - Math.min(0.35, b.squalor / 220);
  return Math.round(
    b.price *
      rng.range(0.82, 1.2) *
      location *
      slum *
      (1 + Math.min(manager.skill, 10) * 0.02),
  );
}
export function payroll(b, staff) {
  const due = (p) => b.rate + 4 * p.rank;
  const owed = staff.reduce((d, p) => d + due(p), b.rent);
  const fraction = b.cash >= owed ? 1 : b.cash >= owed / 2 ? 0.5 : 0;
  return {
    wage: new Map(staff.map((p) => [p.id, Math.floor(due(p) * fraction)])),
    rent: Math.floor(b.rent * fraction),
  };
}
export function protection(b) {
  return Math.min(b.cash, Math.round(b.sales * 0.4));
}
