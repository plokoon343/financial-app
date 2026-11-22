'use strict';
// Split a transaction (Round 14, Part F). Exact kobo arithmetic, the friend-share
// exclusion through the shared type-based path, and unsplit restoring the original.
const assert = require('assert');
const S = require('./splitTxn');
const { periodFigures, countedRows } = require('./periodView');
const { fingerprint } = require('./dedupe');

let n = 0;
const ok = (name, fn) => { fn(); n++; };

const orig = { _id: 'p1', userId: 'u', type: 'expense', amount: -10000, date: new Date('2026-11-10T10:00:00Z'), description: 'Shoprite', category: 'Groceries', bank: 'GTBank', bankCode: 'gtb', accountMask: '4120' };
const sumKobo = (parts) => parts.reduce((s, p) => s + p.kobo, 0);

ok('toKobo is exact for awkward floats', () => {
  assert.strictEqual(S.toKobo(0.1 + 0.2), 30);
  assert.strictEqual(S.toKobo(3333.33), 333333);
});

ok('10,000 three ways: no kobo lost, none invented', () => {
  const parts = S.evenParts(1000000, 3);
  assert.deepStrictEqual(parts, [333334, 333333, 333333]);
  assert.strictEqual(parts.reduce((a, b) => a + b, 0), 1000000);
  // the naive float way is what we are avoiding
  assert.notStrictEqual(Math.round(3333.33 * 3 * 100), 1000000);
});

ok('remainder line absorbs the difference, including a 0.01 remainder', () => {
  assert.strictEqual(S.remainderKobo(1000000, [333333, 333333]), 333334);
  assert.strictEqual(S.remainderKobo(1000000, [499999, 500000]), 1);   // 0.01 left
  assert.strictEqual(S.remainderKobo(1000000, [500000, 500001]), -1);  // 0.01 over
  const r = S.planSplit(orig, [{ category: 'Food', amount: 4999.99 }, { category: 'Transport', amount: 5000 }]);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.diff, 1);
  const r2 = S.planSplit(orig, [{ category: 'Food', amount: 4999.99 }, { category: 'Transport', amount: 5000.01 }]);
  assert.strictEqual(r2.ok, true);
  assert.strictEqual(sumKobo(r2.parts), 1000000);
});

ok('three-way awkward split validates and children sum exactly to the original', () => {
  const r = S.planSplit(orig, [{ category: 'Food', amount: 3333.34 }, { category: 'Transport', amount: 3333.33 }, { category: 'Other', amount: 3333.33 }]);
  assert.strictEqual(r.ok, true);
  const docs = S.childDocs(orig, r.parts);
  const total = docs.reduce((s, d) => s + Math.round(Math.abs(d.amount) * 100), 0);
  assert.strictEqual(total, 1000000);
  assert.strictEqual(docs.length, 3);
  assert.ok(docs.every((d) => d.splitParentId === 'p1' && d.bankCode === 'gtb' && d.accountMask === '4120'));
});

ok('blocks saving until it matches, and rejects bad parts', () => {
  assert.strictEqual(S.planSplit(orig, [{ category: 'Food', amount: 100 }, { category: 'Fun', amount: 100 }]).ok, false);
  assert.strictEqual(S.planSplit(orig, [{ category: 'Food', amount: 10000 }]).ok, false);
  assert.strictEqual(S.planSplit(orig, [{ category: 'Food', amount: 0 }, { category: 'Fun', amount: 10000 }]).ok, false);
  assert.strictEqual(S.planSplit({ ...orig, type: 'income' }, [{ category: 'a', amount: 1 }, { category: 'b', amount: 9999 }]).ok, false);
  assert.strictEqual(S.planSplit({ ...orig, splitParentId: 'x' }, [{ category: 'a', amount: 1 }, { category: 'b', amount: 9999 }]).ok, false);
});

// ── Totals: every figure must agree before and after, and friend parts are excluded ──
const range = { from: new Date('2026-11-01T00:00:00Z'), to: new Date('2026-12-01T00:00:00Z'), label: 'November' };
const other = [{ _id: 'i', type: 'income', amount: 400000, date: new Date('2026-11-01T10:00:00Z'), description: 'Salary', category: 'Salary' }];
const spent = (rows) => rows.filter((t) => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0);
const byCat = (rows, c) => rows.filter((t) => t.type === 'expense' && t.category === c).reduce((s, t) => s + Math.abs(t.amount), 0);

const splitRows = (rawParts) => {
  const plan = S.planSplit(orig, rawParts);
  assert.ok(plan.ok);
  const kids = S.childDocs(orig, plan.parts).map((d, i) => ({ ...d, _id: `k${i}` }));
  return [...other, { ...orig, ...S.parentPatch(orig) }, ...kids];
};

ok('own-category split: month spending unchanged, categories move, parent not counted twice', () => {
  const rows = splitRows([{ category: 'Food', amount: 6000 }, { category: 'Transport', amount: 4000 }]);
  assert.strictEqual(spent(rows), 10000);
  assert.strictEqual(byCat(rows, 'Groceries'), 0);
  assert.strictEqual(byCat(rows, 'Food'), 6000);
  assert.strictEqual(byCat(rows, 'Transport'), 4000);
  // the transaction count both screens show counts the parts, never the hidden original
  assert.strictEqual(periodFigures([...other, orig], range).count, 2);
  assert.strictEqual(periodFigures(rows, range).count, 3);
});

ok('friend share is excluded from spending through the type path, and carries who and how much', () => {
  const rows = splitRows([{ category: 'Food', amount: 6000.5 }, { friend: 'Tunde', amount: 3999.5 }]);
  assert.strictEqual(spent(rows), 6000.5);
  const fs = rows.find((r) => r.type === 'friend_share');
  assert.strictEqual(fs.shareFor.name, 'Tunde');
  assert.strictEqual(fs.shareFor.amountKobo, 399950);
  assert.strictEqual(fs.shareFor.status, 'open');
  // neither the original nor the friend row is a counted row (same path as savings, own moves)
  const counted = countedRows(rows, { from: range.from.getTime(), to: range.to.getTime() });
  assert.ok(!counted.some((r) => r.type === 'split' || r.type === 'friend_share'));
  // kobo: own part + friend part = the original
  assert.strictEqual(Math.round(6000.5 * 100) + fs.shareFor.amountKobo, 1000000);
});

ok('the original still dedupes against the same bank alert', () => {
  const parent = { ...orig, ...S.parentPatch(orig) };
  assert.deepStrictEqual(fingerprint(parent), fingerprint(orig));
});

ok('unsplit restores the original exactly and leaves nothing behind', () => {
  const rows = splitRows([{ category: 'Food', amount: 6000 }, { friend: 'Ada', amount: 4000 }]);
  const parent = rows.find((r) => r._id === 'p1');
  const patch = S.restorePatch(parent);
  assert.deepStrictEqual(patch, { type: 'expense', splitFrom: '' });
  const after = rows.filter((r) => r.splitParentId !== 'p1').map((r) => (r._id === 'p1' ? { ...r, ...patch } : r));
  assert.strictEqual(after.length, 2);
  const back = after.find((r) => r._id === 'p1');
  assert.strictEqual(back.type, 'expense');
  assert.strictEqual(back.amount, -10000);
  assert.strictEqual(back.category, 'Groceries');
  assert.strictEqual(spent(after), 10000);
  assert.ok(!after.some((r) => r.type === 'friend_share' || r.splitParentId));
  assert.strictEqual(S.restorePatch(back), null); // not split: nothing to restore
});

console.log(`splitTxn: ${n} checks passed`);
