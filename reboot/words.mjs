// Presentation only. The saved names and command numbers remain stable.
const types = {
  "bootleg liquor": "bootleg liquor tavern",
  opium: "opium den",
  laudanum:"laudanum dispensary",
  hashish: "hashish parlor",
  "smuggled silk": "smuggled silk warehouse",
  gambling: "illegal gambling hall",
  "adult vice": "adult vice establishment",
  fraud: "fraud operation",
  extortion: "extortion ring",
  "protection racket": "protection racket",
  freight: "freight railway",
  cloth: "cloth mill",
  bread: "bakery",
  tuition: "school",
};
export const district = (b) =>
  b.ward === "The Rookery" ? "the Rookery" : b.ward;
export const type = (b) => types[b.market] || b.market;
const signOf = (b) =>
  b.name.replace(
    / (?:smuggled silk|adult vice|protection racket|[^ ]+) \d+$/,
    "",
  );
export function business(s, b) {
  if (!b) return "an unrecorded business";
  const place = " in " + district(b);
  if (!b.branch) return b.name + " (" + type(b) + place + ")";
  // Generated names end with the trade key and database index. Use the original
  // proprietor's sign and distinguish any same-trade branches on the same street.
  const sign = signOf(b);
  const peers = s.firms.filter(
    (f) =>
      f.branch &&
      f.market === b.market &&
      f.ward === b.ward &&
      signOf(f) === sign,
  );
  const number = peers.findIndex((f) => f.id === b.id) + 1;
  const name = type(b).replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    sign + "’s " + name + (number > 1 ? " (branch " + number + ")" : "") + place
  );
}
export const person = (s, id) => s.people[id]?.name ?? "an unnamed resident";
export const group = (s, id) => s.orgs[id]?.name || "Independent";
export const firmAt = (s, id) => business(s, s.firms[id]);
export const role = (s, p) =>
  s.orgs[p.house]?.leader === p.id
    ? "leader of " + group(s, p.house)
    : p.house
      ? "member of " + group(s, p.house)
      : "independent";
export function quantity(n, item) {
  if(item==="horse"||item==="carriage")return n+" "+item+(n===1?"":"s");
  const pack =
    {
      hashish: "packet",
      opium: "packet",
      laudanum:"bottle",
      "bootleg liquor": "case",
      "smuggled silk": "bolt",
      flax: "bale",
      grain: "sack",
      coal: "sack",
      wine: "case",
      timber: "load",
      cloth: "bolt",
      bread: "batch",
    }[item] || "lot";
  return (
    n +
    " " +
    (n === 1 ? pack : pack === "batch" ? "batches" : pack + "s") +
    " of " +
    item
  );
}
export const inventory = (stock) =>
  Object.entries(stock || {})
    .filter(([, n]) => n)
    .map(([k, n]) => quantity(n, k))
    .join(", ") || "empty";
export const policy = (mode) =>
  mode === "volume" ? "compete on price" : "protect the profit margin";
export function carrier(s, name) {
  if (name === s.firms[10].name) return firmAt(s, 10);
  return name.replace(" by wagon", " driving the firm’s wagon");
}
export function expand(s, text) {
  // Unstructured legacy entries have only the original prose.
  const names = new Map(s.firms.map((b) => [b.name, business(s, b)]));
  const pattern = [...names.keys()]
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  return text.replace(new RegExp(pattern, "g"), (m) => names.get(m));
}
export const offence = (k) =>
  ({
    theft: "theft",
    robbery: "robbery",
    heist: "a bank heist",
    pickpocket: "pickpocketing",
    racket: "racketeering",
    extort: "extortion",
    protect: "a protection scheme",
    fraud: "fraud",
    opium: "trading opium",
    hashish: "trading hashish",
    "bootleg liquor": "trading bootleg liquor",
    "smuggled silk": "trading smuggled silk",
    "adult vice": "running an adult vice establishment",
    gambling: "illegal gambling",
    "protection racket": "racketeering",
    "illicit sale": "selling illicit goods",
  })[k] ||
  k ||
  "an unrecorded offence";

export function charge(s, week, id, kind) {
  if (kind === "illicit sale") {
    const trade = s.events.find(
      ([w, , f]) => w === week && f?.kind === "sell" && f.actors[0] === id,
    );
    if (trade) return "selling " + trade[2].item;
  }
  return offence(kind);
}
