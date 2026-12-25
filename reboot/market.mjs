// Adapted from DopeWars.js Coat (assets/js/models.js). See vendor notices.
function record(b, d, category) {
  if (!b.shares || !d) return;
  b.pending ??= { opening: b.cash, received: {}, spent: {} };
  const column = d > 0 ? b.pending.received : b.pending.spent;
  column[category] = (column[category] || 0) + Math.abs(d);
}
export function closeBooks(s) {
  for (const b of [...s.firms,...(s.industry?.facilities||[])]) {
    b.statement = {
      week: s.week,
      ...(b.pending || { opening: b.cash, received: {}, spent: {} }),
      closing: b.cash,
    };
    delete b.pending;
  }
}
export function pay(from, to, d, category = "other") {
  if (!Number.isSafeInteger(d) || d < 0 || from.cash < d)
    throw Error("Insufficient funds");
  record(from, -d, category);
  record(to, d, category);
  from.cash -= d;
  to.cash += d;
  return d;
}
export function trade(from, to, item, price, wanted) {
  const room = to.capacity - Object.values(to.stock).reduce((a, b) => a + b, 0);
  const qty = Math.min(
    wanted,
    room,
    from.stock[item] || 0,
    Math.floor(to.cash / price),
  );
  pay(to, from, price * qty, "goods");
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
