'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { toMinor, splitEqually, computeBalances, settlePlan, formatMoney, totalSpent } = require('../split.js');

const people = [
  { id: 'a', name: 'Alice' },
  { id: 'b', name: 'Bob' },
  { id: 'c', name: 'Carol' },
];

test('toMinor converts decimals to integer cents', () => {
  assert.equal(toMinor(12.34), 1234);
  assert.equal(toMinor(10), 1000);
  assert.equal(toMinor(0.1 + 0.2), 30); // float trap handled by rounding
  assert.equal(toMinor(NaN), 0);
  assert.equal(toMinor('5'), 0);
});

test('splitEqually always sums back to the total', () => {
  assert.deepEqual(splitEqually(100, 3), [34, 33, 33]);
  assert.deepEqual(splitEqually(1000, 4), [250, 250, 250, 250]);
  assert.deepEqual(splitEqually(1, 3), [1, 0, 0]);
  assert.deepEqual(splitEqually(0, 3), [0, 0, 0]);
  assert.deepEqual(splitEqually(500, 0), []);
  assert.deepEqual(splitEqually(500, 1), [500]);
});

test('computeBalances: one dinner split equally', () => {
  const expenses = [
    { id: 'e1', title: 'Dinner', amountMinor: 9000, payerId: 'a', participantIds: ['a', 'b', 'c'] },
  ];
  assert.deepEqual(computeBalances(people, expenses), { a: 6000, b: -3000, c: -3000 });
});

test('computeBalances: payer not a participant (paid for others)', () => {
  const expenses = [
    { id: 'e1', title: 'Gift', amountMinor: 5000, payerId: 'a', participantIds: ['b', 'c'] },
  ];
  assert.deepEqual(computeBalances(people, expenses), { a: 5000, b: -2500, c: -2500 });
});

test('computeBalances: multiple expenses accumulate', () => {
  const expenses = [
    { id: 'e1', title: 'Dinner', amountMinor: 9000, payerId: 'a', participantIds: ['a', 'b', 'c'] },
    { id: 'e2', title: 'Taxi', amountMinor: 3000, payerId: 'b', participantIds: ['a', 'b'] },
  ];
  // a: +9000-3000 (dinner) -1500 (taxi) = +4500; b: -3000+3000-1500 = -1500; c: -3000
  assert.deepEqual(computeBalances(people, expenses), { a: 4500, b: -1500, c: -3000 });
});

test('computeBalances: unknown payer or no participants is ignored', () => {
  const expenses = [
    { id: 'e1', title: 'Bad', amountMinor: 1000, payerId: 'zzz', participantIds: ['a'] },
    { id: 'e2', title: 'Empty', amountMinor: 1000, payerId: 'a', participantIds: [] },
    { id: 'e3', title: 'Zero', amountMinor: 0, payerId: 'a', participantIds: ['a', 'b'] },
  ];
  assert.deepEqual(computeBalances(people, expenses), { a: 0, b: 0, c: 0 });
});

test('settlePlan: simple two-person settlement', () => {
  const plan = settlePlan({ a: 6000, b: -3000, c: -3000 });
  assert.deepEqual(plan, [
    { fromId: 'b', toId: 'a', amountMinor: 3000 },
    { fromId: 'c', toId: 'a', amountMinor: 3000 },
  ]);
});

test('settlePlan: minimal transfers (never more than n-1)', () => {
  const balances = { a: 5000, b: 3000, c: -2000, d: -6000 };
  const plan = settlePlan(balances);
  assert.ok(plan.length <= 3, `expected <= 3 transfers, got ${plan.length}`);
  // Applying the plan must zero every balance.
  const after = { ...balances };
  for (const t of plan) {
    after[t.fromId] += t.amountMinor;
    after[t.toId] -= t.amountMinor;
  }
  assert.deepEqual(after, { a: 0, b: 0, c: 0, d: 0 });
});

test('settlePlan: already settled or empty', () => {
  assert.deepEqual(settlePlan({ a: 0, b: 0 }), []);
  assert.deepEqual(settlePlan({}), []);
});

test('formatMoney formats USD and JPY', () => {
  assert.match(formatMoney(1234, 'USD', 'en-US'), /12\.34/);
  assert.match(formatMoney(500000, 'JPY', 'ja-JP'), /5,000/);
});

test('totalSpent sums expenses', () => {
  assert.equal(totalSpent([
    { amountMinor: 1000 }, { amountMinor: 250 }, { amountMinor: 0 },
  ]), 1250);
  assert.equal(totalSpent([]), 0);
});
