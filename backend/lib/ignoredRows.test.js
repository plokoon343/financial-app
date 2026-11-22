'use strict';
// "Not mine" round trip (Round 14 Part C). The promise: an ignored row moves NO total, and
// undo puts it back in every one of them. Each figure below is computed with the row
// there, ignored, and restored, and must read the same before and after.
const assert = require('assert');
const { ignorePatch, restorePatch, isIgnored } = require('./ignoredRows');
const { COUNTED_TYPES, periodFigures, countedRows, needCategoryCount } = require('./periodView');
const insightFeed = require('./insightFeed');
const { buildSummary } = require('./incomeReport');
const { typicalDailySpend } = require('./cashflowMath');
const { fingerprint, matchScore } = require('./dedupe');
const { homeSummary } = require('./homeSummary');

let n = 0;
const ok = (name, fn) => { fn(); n++; };

const NOW = new Date('2026-11-20T12:00:00Z');
const d = (day) => new Date(`2026-11-${String(day).padStart(2, '0')}T10:00:00Z`);
const base = [
  { _id: 'a', type: 'income', amount: 400000, date: d(1), description: 'Salary ACME', category: 'Salary' },
  { _id: 'b', type: 'expense', amount: -8450, date: d(5), description: 'Chowdeck', category: 'Food' },
  { _id: 'c', type: 'expense', amount: -12000, date: d(8), description: 'Shoprite', category: 'Groceries' },
  { _id: 'z', type: 'expense', amount: -31200, date: d(9), description: 'Not my POS charge', category: 'Food' },
];
const withState = (state) => base.map((r) => {
  if (r._id !== 'z') return r;
  if (state === 'ignored') return { ...r, ...ignorePatch(r) };
  if (state === 'gone') return null;
  return r;
}).filter(Boolean);

const range = { from: new Date('2026-11-01T00:00:00Z').getTime(), to: new Date('2026-12-01T00:00:00Z').getTime(), label: 'November' };
const sums = (rows) => ({
  spent: rows.filter((t) => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0),
  earned: rows.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
  food: rows.filter((t) => t.type === 'expense' && t.category === 'Food').reduce((s, t) => s + Math.abs(t.amount), 0),
});

ok('patch only applies to income and expense', () => {
  assert.strictEqual(ignorePatch({ type: 'internal_transfer' }), null);
  assert.strictEqual(ignorePatch({ type: 'cash_withdrawal' }), null);
  assert.strictEqual(ignorePatch({ type: 'ignored' }), null);
  assert.strictEqual(restorePatch({ type: 'expense' }), null);
});

ok('undo restores the exact original type, with or without ignoredFrom', () => {
  const inc = { type: 'income', amount: 5000 }; const exp = { type: 'expense', amount: -5000 };
  assert.strictEqual(restorePatch({ ...inc, ...ignorePatch(inc) }).type, 'income');
  assert.strictEqual(restorePatch({ ...exp, ...ignorePatch(exp) }).type, 'expense');
  assert.strictEqual(restorePatch({ type: 'ignored', amount: -5, ignoredFrom: '' }).type, 'expense');
  assert.strictEqual(restorePatch({ type: 'ignored', amount: 5, ignoredFrom: '' }).type, 'income');
  assert.ok(isIgnored({ type: 'ignored' }));
});

const closed = (rows) => {
  const out = rows.map((r) => (r._id === 'z' && isIgnored(r) ? { ...r, ...restorePatch(r) } : r));
  return out;
};

ok('spending, income and category totals (budgets, safe to spend inputs, Quick look)', () => {
  assert.deepStrictEqual(sums(withState('ignored')), sums(withState('gone')));
  assert.notDeepStrictEqual(sums(withState('ignored')), sums(withState('here')));
  assert.deepStrictEqual(sums(closed(withState('ignored'))), sums(withState('here'))); // undo
});

ok('period figures: transaction count, needs-category count', () => {
  // lastSyncAt is a freshness stamp (when data last arrived), not a total, so it is left out.
  const f = (rows) => { const { lastSyncAt, ...rest } = periodFigures(rows, range); return rest; };
  assert.deepStrictEqual(f(withState('ignored')), f(withState('gone')));
  assert.strictEqual(f(withState('ignored')).count, 3);
  assert.deepStrictEqual(f(closed(withState('ignored'))), f(withState('here')));
  assert.ok(!COUNTED_TYPES.includes('ignored'));
  assert.strictEqual(countedRows(withState('ignored'), range).length, 3);
  assert.strictEqual(needCategoryCount(withState('ignored'), range), needCategoryCount(withState('gone'), range));
});

ok('home summary reads the same expense total', () => {
  const run = (rows) => { const s = sums(rows); return homeSummary({ now: NOW, monthlyIncome: 400000, monthIncome: s.earned, monthExpense: s.spent }); };
  assert.deepStrictEqual(run(withState('ignored')), run(withState('gone')));
  assert.notDeepStrictEqual(run(withState('ignored')), run(withState('here')));
  assert.deepStrictEqual(run(closed(withState('ignored'))), run(withState('here')));
});

ok('insights feed', () => {
  const only = (rows) => rows.filter((t) => t.type === 'income' || t.type === 'expense'); // what the server selects
  const f = (rows) => JSON.stringify(insightFeed.buildFeed(only(rows), NOW, {}));
  assert.strictEqual(f(withState('ignored')), f(withState('gone')));
  assert.strictEqual(f(closed(withState('ignored'))), f(withState('here')));
});

ok('income report', () => {
  const f = (rows) => JSON.stringify(buildSummary(rows, { months: 3, now: NOW, userName: 'Test User' }));
  assert.strictEqual(f(withState('ignored')), f(withState('gone')));
  assert.strictEqual(f(closed(withState('ignored'))), f(withState('here')));
});

ok('cashflow daily burn (typical spend)', () => {
  const f = (rows) => typicalDailySpend(rows.filter((t) => t.type === 'expense'), NOW, 90);
  assert.strictEqual(f(withState('ignored')), f(withState('gone')));
  assert.strictEqual(f(closed(withState('ignored'))), f(withState('here')));
});

ok('the same alert arriving again still dedupes against an ignored row', () => {
  const z = withState('ignored').find((r) => r._id === 'z');
  const incoming = fingerprint({ amount: 31200, type: 'expense', date: '2026-11-09', bank: '', description: z.description });
  const stored = fingerprint({ amount: z.amount, type: z.type, date: '2026-11-09', bank: '', description: z.description });
  assert.ok(matchScore(incoming, stored) >= 80, 'ignored row must still match its own re-delivery');
});

console.log(`${n} ignoredRows checks passed`);
