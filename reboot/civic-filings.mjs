import { pleas, plead, pleaOptions } from "./casework.mjs";
import { publicDeskSlot, visitDesk } from "./public-desk.mjs";
import { isOccupied, clockUnits } from "./action-time.mjs";
import { pay } from "./market.mjs";
import { exposure } from "./careers.mjs";
import { event, bond } from "./actor-records.mjs";
import { roll } from "./encounters.mjs";

// Fictional municipal indemnity pool. Each filing names its subject account,
// responsible official and source document, even if the claim is refused.
const forms = {
  insure: { label: "buy thirteen weeks of municipal cover", premium: 8 },
  indemnity: { label: "claim a recorded loss", limit: 24 },
  insurancefraud: { label: "insurance fraud", limit: 32, unlawful: true },
  falseaccounts: { label: "false accounting", limit: 18, unlawful: true },
  bankruptcyfraud: { label: "bankruptcy fraud", limit: 26, unlawful: true },
  forgery: { label: "forgery", limit: 14, unlawful: true },
  bribe: { label: "bribery", fee: 6, unlawful: true },
  graft: { label: "political graft", limit: 36, unlawful: true },
  repayclaim: { label: "make restitution" },
};
export const filingCommands = new Set([
  ...Object.keys(forms),
  ...Object.keys(pleas),
]);
function source(s, b, p, kind) {
  const policy = b.indemnity,
    covered = policy && policy.until > s.week && !policy.used;
  if (kind === "insure")
    return !covered && !b.closed && b.cash >= forms.insure.premium && "policy";
  if (kind === "repayclaim")
    return b.filings?.find((f) => f.balance && b.cash > 0);
  if (kind === "indemnity")
    return (
      covered &&
      b.incidentImpacts?.find(
        (i) => i.unit >= policy.from && !i.indemnity && i.cashLoss,
      )
    );
  if (b.filings?.some((f) => f.week === s.week && f.unlawful)) return;
  if (kind === "insurancefraud") return covered && policy;
  if (kind === "bribe") return p.cash >= forms.bribe.fee && "personal funds";
  if (kind === "graft")
    return b.filings?.find((f) => f.kind === "bribe" && f.accepted && !f.spent);
  if (kind === "bankruptcyfraud") return b.closed && b.closureReason;
  if (kind === "falseaccounts")
    return (
      p.school &&
      b.statement?.received &&
      Object.values(b.statement.received).some((n) => n > 0) &&
      b.statement
    );
  if (kind === "forgery") return p.publicDeskReceipts?.find((r) => !r.void);
}
export function filingOptions(s, p) {
  if (
    !p?.rep ||
    p.dead ||
    p.departed ||
    p.age < 18 ||
    p.sick ||
    p.barred ||
    p.schedule?.awake >= 6 ||
    p.schedule?.fatigue >= 8 ||
    isOccupied(p, clockUnits(s))
  )
    return [];
  const clerk = publicDeskSlot(s, p);
  if (!clerk || clerk === p) return [];
  return [
    ...pleaOptions(s, p, clerk),
    ...s.firms
      .filter((b) => b.owner === p.id && !b.corporate)
      .flatMap((b) =>
        Object.entries(forms)
          .filter(([k]) => source(s, b, p, k))
          .map(([k, f]) => ({
            command: k + " " + b.id,
            label:
              f.label +
              " · " +
              b.name +
              " (" +
              b.market +
              ", " +
              b.ward +
              ") · " +
              clerk.name +
              ", municipal clerk · 1 hour" +
              (f.premium || f.fee ? " · " + (f.premium || f.fee) + "d" : ""),
          })),
      ),
  ];
}
export function fileDocument(s, p, line, advance) {
  if (!filingOptions(s, p).some((x) => x.command === line.trim()))
    throw Error("Choose an available filing at the staffed municipal desk");
  if (Object.hasOwn(pleas, line.trim()))
    return plead(s, p, line.trim(), visitDesk(s, p, advance));
  const [kind, id] = line.trim().split(" "),
    b = s.firms[Number(id)],
    form = forms[kind],
    g = s.government;
  const q = visitDesk(s, p, advance),
    doc = source(s, b, p, kind);
  if (!doc || b.owner !== p.id || b.corporate)
    throw Error("The account changed during the appointment");
  const history = (b.filings ??= []);
  const entry = {
    kind,
    week: s.week,
    unit: clockUnits(s),
    official: q.id,
    principal: p.id,
    firm: b.id,
    unlawful: !!form.unlawful,
    amount: 0,
    balance: 0,
  };
  let outcome;
  if (form.premium) {
    entry.amount = pay(b, g, form.premium, "insurance premium");
    b.indemnity = { from: entry.unit, until: s.week + 13, used: false };
    outcome =
      "paid " +
      entry.amount +
      "d for municipal cover through week " +
      (b.indemnity.until - 1);
  } else if (kind === "repayclaim") {
    entry.amount = pay(b, g, Math.min(b.cash, doc.balance), "restitution");
    doc.balance -= entry.amount;
    entry.sourceUnit = doc.unit;
    outcome = "returned " + entry.amount + "d to the council";
  } else if (!form.unlawful) {
    entry.amount = pay(
      g,
      b,
      Math.min(form.limit, g.cash, doc.cashLoss),
      "indemnity",
    );
    if (entry.amount) {
      doc.indemnity = entry.amount;
      b.indemnity.used = true;
    }
    entry.impact = doc.id;
    outcome =
      "received " + entry.amount + "d against a " + doc.cashLoss + "d loss";
  } else {
    entry.accepted =
      roll(s, 100) <= Math.round(35 + 30 * (q.traits?.greed ?? 0.5));
    if (kind === "bribe") {
      if (entry.accepted) {
        entry.amount = pay(p, q, form.fee);
        bond(p, q, 1);
        q.compromised = (q.compromised || 0) + 1;
      }
    } else {
      if (kind === "insurancefraud") b.indemnity.used = true;
      if (kind === "forgery") doc.void = true;
      if (kind === "graft") doc.spent = true;
      entry.sourceUnit = doc.unit ?? doc.from ?? null;
      entry.sourceWeek = doc.week ?? s.week;
      if (entry.accepted)
        entry.balance = entry.amount = pay(
          g,
          b,
          Math.min(form.limit, g.cash),
          "disputed grant",
        );
    }
    if (entry.accepted) g.trustLoss = (g.trustLoss || 0) + 1;
    else bond(p, q, -2);
    outcome = entry.accepted
      ? kind === "bribe"
        ? "paid " + entry.amount + "d to the clerk"
        : "obtained " +
          entry.amount +
          "d from the council, subject to restitution"
      : "was refused";
  }
  history.push(entry);
  event(
    s,
    p.name +
      " · " +
      form.label +
      " for " +
      b.name +
      " before municipal clerk " +
      q.name +
      " · " +
      outcome +
      ".",
    "municipal filing",
    [p.id, q.id],
    { ...entry, kind: "municipal filing", form: kind },
  );
  if (
    form.unlawful &&
    exposure(s, p, entry.accepted ? 4 : 8, form.label, b.name, b.id)
  ) {
    const judgment = p.justiceCases.at(-1);
    entry.judgment = judgment.id;
    for (const f of history.filter((f) => f.balance && f.principal === p.id)) {
      const recovered = pay(b, g, Math.min(f.balance, b.cash), "restitution");
      f.balance -= recovered;
      judgment.restitution = (judgment.restitution || 0) + recovered;
    }
  }
  return entry;
}
