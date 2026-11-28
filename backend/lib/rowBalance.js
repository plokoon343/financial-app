/**
 * Round 16 Part C item 4 (TX11): the running balance a Money row may show.
 *
 * The rule the brief sets is "only for accounts whose alerts carry a balance; never estimated",
 * and that second half is the whole point: a balance we worked out by adding rows up is a guess
 * wearing the clothes of a fact, and a wrong balance is worse than no balance. So the only figure
 * allowed here is one a bank put in its own alert.
 *
 * Nothing new is stored. Every observation merged into a transaction already keeps the
 * balanceAfterKobo its source reported (the mergedFrom sub-schema in server.js), which
 * lib/fieldWinners.js extracts. This picks the right one of those and nothing else.
 */

/**
 * The balance after this transaction, in naira, or null when no source reported one.
 * Where several sources did, the latest observation wins, because a bank's own alert states the
 * balance at the moment it sent it, and the newest reading is the one closest to the truth.
 *
 * @param {{ mergedFrom?: Array<{ balanceAfterKobo?: number|null, eventTime?: Date|string|null, addedAt?: Date|string|null }> }} txn
 * @returns {number|null}
 */
function balanceAfterFor(txn) {
  const merged = Array.isArray(txn && txn.mergedFrom) ? txn.mergedFrom : [];
  const withBalance = merged.filter((o) => o && typeof o.balanceAfterKobo === 'number' && Number.isFinite(o.balanceAfterKobo));
  if (!withBalance.length) return null;
  const at = (o) => {
    const d = o.eventTime || o.addedAt;
    const n = d ? new Date(d).getTime() : NaN;
    return Number.isFinite(n) ? n : 0;
  };
  const best = withBalance.reduce((a, b) => (at(b) >= at(a) ? b : a));
  return best.balanceAfterKobo / 100;
}

/**
 * Stamps `balanceAfter` on each row, in naira, leaving it off entirely where no source carried
 * one. Additive, like cleanName and merchantKey beside it: nothing existing changes.
 *
 * The decision about WHICH accounts may display the column belongs to the client, which is the
 * only side that knows what the user is looking at: lib/txnRowView.ts shows the column only for an
 * account where every row it holds carries a balance, so the column never reads as a sequence with
 * holes in it.
 */
function stampBalances(rows) {
  for (const t of rows || []) {
    const bal = balanceAfterFor(t);
    if (bal != null) t.balanceAfter = bal;
  }
  return rows;
}

module.exports = { balanceAfterFor, stampBalances };
