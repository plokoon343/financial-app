'use strict';
// "Not mine" (Round 14, Part C): a transaction the user says is not theirs (someone
// else's alert, a shared account, a test charge). The row is KEPT, so the same alert
// arriving again is still recognised as a duplicate and does not come back, but it is
// counted nowhere.
//
// How it is excluded: exactly like the other non-counted kinds (internal_transfer,
// failed, savings_out...), it gets its own `type`. Every total, budget, insight, income
// report and safe-to-spend figure on the server selects type 'income' or 'expense', so a
// row of type 'ignored' falls out of all of them without each one needing a new rule.
// The original type is kept in `ignoredFrom` so undo puts the row back exactly; the
// amount keeps its sign too, which is also what lets the dedupe fingerprint (it falls
// back to the sign for any type that is not income or expense) still match it.

const IGNORED = 'ignored';
const IGNORABLE = ['income', 'expense'];

const isIgnored = (row) => !!row && row.type === IGNORED;

// The fields to set to ignore a row, or null when the row cannot be ignored (a transfer
// between own accounts, cash out, a loan and the like are already outside the totals).
function ignorePatch(row, now = new Date()) {
  if (!row || !IGNORABLE.includes(row.type)) return null;
  return { type: IGNORED, ignoredFrom: row.type, ignoredAt: now };
}

// The fields to set to put an ignored row back, or null when it is not ignored.
function restorePatch(row) {
  if (!isIgnored(row)) return null;
  const type = IGNORABLE.includes(row.ignoredFrom) ? row.ignoredFrom : (Number(row.amount) >= 0 ? 'income' : 'expense');
  return { type, ignoredFrom: '', ignoredAt: null };
}

module.exports = { IGNORED, IGNORABLE, isIgnored, ignorePatch, restorePatch };
