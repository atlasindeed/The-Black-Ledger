/* Financial domain; entity resolution supplied by simulation composition root. */
(function(root) {
  'use strict';
  function createFinance(resolveEntity) {
    function wallet(s, ref) {
      const e = resolveEntity(s, ref);
      if (!e)return null;
      if (ref.startsWith('person:'))return { object: e, key: 'cash' };
      return Object.hasOwn(s.funds, e.account) ? { object: s.funds, key: e.account }: null;
    }
    function moneyTransferPlan(s, from, to, amount) {
      const a = wallet(s, from), b = wallet(s, to);
      if (!a || !b || from === to || (a.object === b.object && a.key === b.key) || !Number.isSafeInteger(amount) || amount <= 0 ||
      !Number.isSafeInteger(a.object[a.key]) || !Number.isSafeInteger(b.object[b.key]) ||
      a.object[a.key] < amount || b.object[b.key] < 0 || !Number.isSafeInteger(b.object[b.key] + amount) ||
      (s.settlements != null && !Array.isArray(s.settlements)))return null;
      return { a, b };
    }
    function commitMoneyTransfer(s, { a, b }, from, to, amount) {
      a.object[a.key] -= amount;
      b.object[b.key] += amount;
      (s.settlements??=[]).push({ day: s.day, from, to, amount });
      return true;
    }
    function moveMoney(s, from, to, amount) {
      const plan = moneyTransferPlan(s, from, to, amount);
      return !!plan && commitMoneyTransfer(s, plan, from, to, amount);
    }
    function createObligation(s, { id, debtor, creditor, amount, dueDay, kind = 'invoice' }) {
      if (typeof id !== 'string' || !id || (s.obligations != null && !Array.isArray(s.obligations)) || s.obligations?.some(o => o.id === id) || debtor === creditor || !wallet(s, debtor) || !wallet(s, creditor) || !Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(dueDay) || dueDay < s.day || !['invoice', 'loan', 'rent', 'wages'].includes(kind))return false;
      (s.obligations??=[]).push({ id, debtor, creditor, amount, outstanding: amount, dueDay, kind, status: 'open' });
      return true;
    }
    function issueLoan(s, terms) {
      if (!terms)return false;
 // Preflight the funding and log before adding an obligation. No empty ledger
 // or partial cash movement should be observable from a rejected loan.
 const plan = moneyTransferPlan(s, terms.creditor, terms.debtor, terms.amount);
      if (!plan || !createObligation(s, { ...terms, kind: 'loan' }))return false;
      return commitMoneyTransfer(s, plan, terms.creditor, terms.debtor, terms.amount);
    }
    function settleObligation(s, id, amount) {
      const o = s.obligations?.find(o => o.id === id);
      if (!o || !Number.isSafeInteger(amount) || amount <= 0 || amount > o.outstanding || !moveMoney(s, o.debtor, o.creditor, amount))return false;
      o.outstanding -= amount;
      o.status = o.outstanding === 0 ? 'settled': s.day > o.dueDay ? 'defaulted': 'open';
      return true;
    }
    function assessObligations(s) {
      for (const o of s.obligations ?? []) {
        if (o.outstanding > 0 && s.day > o.dueDay && o.status === 'open') {
          o.status = 'defaulted';
          s.events.push({ day: s.day, text: 'Financial obligation ' + o.id + ' entered default.' });
        }
      }
    }
    function financialPosition(s, ref) {
      const w = wallet(s, ref);
      if (!w)return null;
      let receivables = 0, liabilities = 0, overdue = 0;
      for (const o of s.obligations ?? []) {
        if (o.creditor === ref)receivables += o.outstanding;
        if (o.debtor === ref) {
          liabilities += o.outstanding;
          if (s.day > o.dueDay)overdue += o.outstanding;
        }
      }
      return {
        cash: w.object[w.key],
        receivables,
        liabilities,
        overdue,
        netFinancialPosition: w.object[w.key] + receivables - liabilities
      };
    }
    function validObligations(s) {
      if (s.obligations === undefined)return true;
      if (!Array.isArray(s.obligations))return false;
      const ids = new Set();
      return s.obligations.every(o => {
        if (!o || typeof o.id !== 'string' || !o.id || ids.has(o.id) || o.debtor === o.creditor || !wallet(s, o.debtor) || !wallet(s, o.creditor) || !Number.isSafeInteger(o.amount) || o.amount <= 0 || !Number.isSafeInteger(o.outstanding) || o.outstanding < 0 || o.outstanding > o.amount || !Number.isSafeInteger(o.dueDay) || o.dueDay < 0 || !['invoice', 'loan', 'rent', 'wages'].includes(o.kind) || !['open', 'defaulted', 'settled'].includes(o.status) || (o.status === 'settled') !== (o.outstanding === 0))return false;
        ids.add(o.id);
        return true;
      });
    }
// Observer-specific claims are not authoritative world state.
return {
      wallet,
      moveMoney,
      createObligation,
      issueLoan,
      settleObligation,
      assessObligations,
      financialPosition,
      validObligations
    };
  }
  const api = { createFinance };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerFinance = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
