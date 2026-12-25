import { pay } from "./market.mjs";
import { event, bond } from "./actor-records.mjs";
import { exposure } from "./careers.mjs";

export const creditTerms = {
  shark: { label: "loan-sharking", units: 4, principal: 16, interest: 8 },
  streetloan: {
    label: "borrow outside the chartered bank",
    units: 3,
    principal: 12,
    interest: 4,
  },
};
export function creditAvailable(s, p, q, kind) {
  const lender = kind === "shark" ? p : q,
    borrower = lender === p ? q : p;
  return (
    (lender !== p || p.cash >= creditTerms[kind].principal) &&
    !s.privateNotes?.some(
      (n) => n.balance && n.borrower === borrower.id && n.lender === lender.id,
    )
  );
}
export function issueNote(s, p, q, kind) {
  const lender = kind === "shark" ? p : q,
    borrower = lender === p ? q : p;
  const { principal, interest } = creditTerms[kind];
  // A private counterparty's means and preferences are resolved only when
  // actually asked. A refusal never discloses their account balance.
  if (
    lender.cash < principal ||
    (borrower === q && q.cash > 32) ||
    q.id === s.playerId ||
    (q.trust?.[p.id] ?? 0) < 0
  ) {
    event(
      s,
      q.name + " declined a private credit agreement with " + p.name + ".",
      "credit refused",
      [q.id, p.id],
    );
    return;
  }
  const note = {
    lender: lender.id,
    borrower: borrower.id,
    week: s.week,
    principal,
    interest,
    balance: principal + interest,
    missed: 0,
    history: [],
  };
  pay(lender, borrower, principal);
  (s.privateNotes ??= []).push(note);
  event(
    s,
    lender.name +
      " lent " +
      borrower.name +
      " " +
      principal +
      "d outside the bank. The debt is " +
      note.balance +
      "d, payable in weekly instalments of 4d.",
    "private credit",
    [lender.id, borrower.id],
    { principal, interest },
  );
  exposure(
    s,
    lender,
    3,
    kind === "shark" ? "loan-sharking" : "illegal moneylending",
    s.wards[p.locationWard].name,
  );
  return note;
}
export function settleNotes(s, p) {
  for (const n of s.privateNotes || []) {
    if (!n.balance || n.borrower !== p.id || s.week <= n.week) continue;
    const lender = s.people[n.lender];
    if (!lender || lender.dead || lender.departed) continue;
    const due = Math.min(n.balance, 4),
      paid = pay(p, lender, Math.min(due, p.cash));
    n.balance -= paid;
    n.history.push({ week: s.week, paid });
    if (paid < due) {
      n.missed++;
      bond(p, lender, -1);
    } else if (!n.balance) bond(p, lender, 1);
    event(
      s,
      p.name +
        " paid " +
        paid +
        "d to " +
        lender.name +
        ". " +
        (paid < due ? "The instalment fell short. " : "") +
        (n.balance
          ? n.balance + "d remains outstanding."
          : "The debt is clear."),
      "credit payment",
      [p.id, lender.id],
      { paid, balance: n.balance },
    );
  }
}
export function inheritNotes(s, p, heir) {
  for (const n of s.privateNotes || []) {
    if (!n.balance || ![n.lender, n.borrower].includes(p.id)) continue;
    n.history.push({ week: s.week, from: p.id, heir: heir.id });
    if (n.lender === p.id) n.lender = heir.id;
    else n.borrower = heir.id;
    if (n.borrower === n.lender) {
      n.cancelled = n.balance;
      n.balance = 0;
    }
  }
}
