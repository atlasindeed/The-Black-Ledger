// Lots are title tags on stock, never a second spendable inventory.
export function tagLoss(s, p, impact) {
  const lot = {
    id: impact.id,
    origin: impact.firm,
    owner: impact.subject,
    item: impact.stockLoss.item,
    history: [],
  };
  (s.stolenLots ??= []).push(lot);
  transfer(s, lot, "person", p.id);
}
export function transfer(s, lot, type, id, price = 0) {
  lot.type = type;
  lot.holder = id;
  lot.history.push({ unit: s.clock?.units ?? 0, type, id, price });
}
export function held(s, type, id) {
  return (s.stolenLots || []).filter((l) => l.type === type && l.holder === id);
}
export function retailTags(s, p, item, remaining, price) {
  const tags = held(s, "person", p.id).filter((l) => l.item === item);
  for (const l of tags.slice(remaining)) transfer(s, l, "retail", null, price);
}
