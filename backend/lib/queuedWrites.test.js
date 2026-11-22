'use strict';
// Run: node backend/lib/queuedWrites.test.js
// Round 14 Part H: the offline queue meets the dedupe path, and a queued edit meets a row the
// server changed meanwhile.
const assert = require('assert');
const { queuedCreateVerdict, resolveQueuedEdit, isManualTwin } = require('./queuedWrites');
const { fingerprint, matchScore, MERGE } = require('./dedupe');

let passed = 0;
const eq = (name, a, b) => { assert.deepStrictEqual(a, b, `${name}: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`); passed += 1; };

// ── The exact case: a N5,000 payment typed offline, the bank SMS saved first, then the entry syncs ──
{
  const smsRow = { _id: 'sms1', amount: -5000, type: 'expense', date: '2026-11-20T18:42:00.000Z', bank: 'GTBank', description: 'POS CHOWDECK LAGOS NG', source: 'sms' };
  const typed = { amount: 5000, type: 'expense', date: '2026-11-20T18:10:00.000Z', bank: 'GTBank', description: 'Lunch' };
  const v = queuedCreateVerdict(typed, [smsRow]);
  eq('entry after alert: merged into the alert row, not added', v, { verdict: 'merge', existingId: 'sms1' });
}
// The other order: the entry synced first, then the alert arrives. That is the ingestion path
// (matchScore at MERGE against saved rows); prove the same pair clears it.
{
  const savedManual = { amount: -5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'POS CHOWDECK LAGOS' };
  const alert = { amount: 5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'POS CHOWDECK LAGOS' };
  const score = matchScore(fingerprint(alert), fingerprint({ ...savedManual, amount: savedManual.amount }));
  eq('alert after entry: scores as a duplicate when the names agree', score >= MERGE, true);
}
// And when the names differ ("Lunch" against the bank's text) the ingestion side still pairs them by bank, amount and day.
eq('alert after a synced entry, different names: same money', isManualTwin({ amount: -5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'Lunch', source: 'manual' }, { amount: 5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'POS CHOWDECK' }), true);
eq('a different bank is not the same money', isManualTwin({ amount: -5000, type: 'expense', date: '2026-11-20', bank: 'Access', description: 'Lunch', source: 'manual' }, { amount: 5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'POS' }), false);
eq('an imported row is not a hand entry', isManualTwin({ amount: -5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'x', source: 'sms' }, { amount: 5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'x' }), false);
// Two real payments by hand are two payments: never merged into one another.
eq('a hand entry never merges into another hand entry',
  queuedCreateVerdict({ amount: 5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'Lunch' },
    [{ _id: 'm1', amount: -5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'Lunch', source: 'manual' }]).verdict, 'new');
// Different amount, direction or a week apart: distinct.
eq('different amount is new', queuedCreateVerdict({ amount: 5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'Lunch' },
  [{ _id: 's', amount: -5100, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'Lunch', source: 'sms' }]).verdict, 'new');
eq('money in is not the same as money out', queuedCreateVerdict({ amount: 5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'Lunch' },
  [{ _id: 's', amount: 5000, type: 'income', date: '2026-11-20', bank: 'GTBank', description: 'Lunch', source: 'sms' }]).verdict, 'new');
eq('a week apart is new', queuedCreateVerdict({ amount: 5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'Lunch' },
  [{ _id: 's', amount: -5000, type: 'expense', date: '2026-11-27', bank: 'GTBank', description: 'Lunch', source: 'sms' }]).verdict, 'new');
// Same amount and day, a different bank and an unrelated name: not merged; a probable twin is flagged, not dropped.
eq('other bank, other name is new', queuedCreateVerdict({ amount: 5000, type: 'expense', date: '2026-11-20', bank: 'Access', description: 'Lunch' },
  [{ _id: 's', amount: -5000, type: 'expense', date: '2026-11-20', bank: 'GTBank', description: 'POS SHOPRITE', source: 'sms' }]).verdict === 'merge', false);

// ── A queued edit to a row the server changed in the meantime ──
{
  const server = { date: '2026-11-20', description: 'POS CHOWDECK', amount: 5000, category: 'Food', type: 'expense', note: '' };
  // The person saw Shopping and changed it to Transport and added a note. Meanwhile a statement
  // import set the category to Food. Category: server wins. Note: nobody touched it, so it applies.
  const r = resolveQueuedEdit(server, { category: 'Transport', note: 'for the trip' }, { category: 'Shopping', note: '' });
  eq('server-changed field keeps the server value', r.conflicts, ['category']);
  eq('untouched field still applies', r.apply, { note: 'for the trip' });
}
{
  const server = { date: '2026-11-20', description: 'Lunch', amount: 5000, category: 'Food', type: 'expense', note: '' };
  const r = resolveQueuedEdit(server, { category: 'Transport' }, { category: 'Food' });
  eq('nothing changed meanwhile: the edit applies', r, { apply: { category: 'Transport' }, conflicts: [] });
  const same = resolveQueuedEdit({ ...server, category: 'Transport' }, { category: 'Transport' }, { category: 'Food' });
  eq('the server already says the same: no conflict, nothing to do', same, { apply: {}, conflicts: [] });
  const old = resolveQueuedEdit(server, { category: 'Transport' }, undefined);
  eq('an old client with no snapshot behaves as before', old, { apply: { category: 'Transport' }, conflicts: [] });
  const amt = resolveQueuedEdit({ ...server, amount: 5500 }, { amount: 6000 }, { amount: 5000 });
  eq('amount changed on the server wins', amt, { apply: {}, conflicts: ['amount'] });
}

console.log(`queuedWrites: ${passed} passed`);
