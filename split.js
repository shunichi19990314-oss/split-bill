// split-bill core logic — pure functions, no DOM, no storage.
// Works in the browser (window.splitBill) and in Node (module.exports).
// All money is handled in integer minor units (cents) to avoid float errors.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.splitBill = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Convert a decimal amount (e.g. 12.34) to integer minor units (1234).
  function toMinor(amount) {
    if (typeof amount !== 'number' || !isFinite(amount)) return 0;
    return Math.round(amount * 100);
  }

  // Split `totalMinor` cents equally among `count` people.
  // The remainder cents go one each to the first participants,
  // so the shares always add up exactly to the total.
  // Returns an array of length `count` (empty when count <= 0).
  function splitEqually(totalMinor, count) {
    if (!Number.isInteger(totalMinor) || totalMinor < 0) totalMinor = 0;
    if (!Number.isInteger(count) || count <= 0) return [];
    const base = Math.floor(totalMinor / count);
    const remainder = totalMinor - base * count;
    const shares = new Array(count).fill(base);
    for (let i = 0; i < remainder; i++) shares[i] += 1;
    return shares;
  }

  // people: [{ id, name }]
  // expenses: [{ id, title, amountMinor, payerId, participantIds: [id, ...] }]
  // Returns: { [personId]: balanceMinor } where positive = others owe them.
  function computeBalances(people, expenses) {
    const balances = {};
    for (const p of people || []) balances[p.id] = 0;
    for (const e of expenses || []) {
      if (!e || !balances.hasOwnProperty(e.payerId)) continue;
      const participants = (e.participantIds || []).filter((id) =>
        balances.hasOwnProperty(id)
      );
      if (participants.length === 0) continue;
      const total = Number.isInteger(e.amountMinor) ? e.amountMinor : 0;
      if (total <= 0) continue;
      const shares = splitEqually(total, participants.length);
      balances[e.payerId] += total;
      participants.forEach((id, i) => {
        balances[id] -= shares[i];
      });
    }
    return balances;
  }

  // balances: { [personId]: balanceMinor }
  // Returns a minimal list of transfers [{ fromId, toId, amountMinor }]
  // that settles every balance. Greedy creditor/debtor matching.
  function settlePlan(balances) {
    const creditors = []; // owed money: [id, amount]
    const debtors = []; // owe money: [id, amount]
    for (const [id, bal] of Object.entries(balances || {})) {
      if (bal > 0) creditors.push([id, bal]);
      else if (bal < 0) debtors.push([id, -bal]);
    }
    creditors.sort((a, b) => b[1] - a[1]);
    debtors.sort((a, b) => b[1] - a[1]);
    const transfers = [];
    let i = 0;
    let j = 0;
    while (i < creditors.length && j < debtors.length) {
      const amount = Math.min(creditors[i][1], debtors[j][1]);
      if (amount > 0) {
        transfers.push({
          fromId: debtors[j][0],
          toId: creditors[i][0],
          amountMinor: amount,
        });
      }
      creditors[i][1] -= amount;
      debtors[j][1] -= amount;
      if (creditors[i][1] === 0) i++;
      if (debtors[j][1] === 0) j++;
    }
    return transfers;
  }

  // Format minor units as a localized currency string.
  function formatMoney(amountMinor, currency, locale) {
    const digits = currency === 'JPY' || currency === 'KRW' ? 0 : 2;
    const value = amountMinor / 100;
    try {
      return new Intl.NumberFormat(locale || undefined, {
        style: 'currency',
        currency: currency || 'USD',
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(value);
    } catch (_e) {
      return (currency || '') + ' ' + value.toFixed(digits);
    }
  }

  // Total spent across all expenses (minor units).
  function totalSpent(expenses) {
    return (expenses || []).reduce(
      (sum, e) => sum + (Number.isInteger(e.amountMinor) ? e.amountMinor : 0),
      0
    );
  }

  return { toMinor, splitEqually, computeBalances, settlePlan, formatMoney, totalSpent };
});
