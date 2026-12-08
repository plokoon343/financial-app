'use strict';
// Cleaning a statement that nobody has an account behind (Round 17 Part D).
//
// A signed-in person's ledger has years of context: their own accounts, their contacts, their past
// corrections, and the cross-source dedupe. A visitor pasting one statement has none of that, so two
// kinds of row would otherwise be read as real money and inflate their year:
//
//   1. Both legs of the same movement. An OPay statement lists a payment funded from OWealth twice,
//      once as a credit into the wallet and once as the debit out, same day, same amount, same
//      narration. Counted as they stand, a quarter's "money in" and "money out" both grow by the
//      same large figure and the two totals end up suspiciously equal.
//   2. Money the person sent themselves. "Transfer from ONUKOGU CHIDUMEBI" into their own wallet is
//      not income, and the matching debit is not spending.
//
// Both become `internal_transfer`, the type this codebase already keeps out of every total, rather
// than being deleted: a visitor should still be able to see the rows if a screen ever lists them.

const { inferHolderName, paysHolder } = require('./personName');

const dayOf = (d) => new Date(new Date(d).getTime() + 3600000).toISOString().slice(0, 10);
const narration = (s) => String(s || '').split('|')[0].toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * @param {Array} rows parsed statement rows
 * @param {{holder?: string}} opts the account holder's name, when anything knows it
 * @returns {{rows: Array, paired: number, selfMoves: number, holder: string}}
 */
function markOwnMoves(rows = [], opts = {}) {
  const out = rows.map((r) => ({ ...r }));
  // The holder's name, read from the narrations themselves when nobody has told us.
  const holder = inferHolderName(opts.holder || '', out.map((r) => r.description || ''));

  // 1. Pair a credit and a debit of the same amount, on the same day, with the same narration.
  const credits = new Map();
  for (const r of out) {
    if (r.type !== 'income') continue;
    const k = `${dayOf(r.date)}|${Math.round(Math.abs(r.amount))}|${narration(r.description)}`;
    (credits.get(k) || credits.set(k, []).get(k)).push(r);
  }
  let paired = 0;
  for (const r of out) {
    if (r.type !== 'expense') continue;
    const k = `${dayOf(r.date)}|${Math.round(Math.abs(r.amount))}|${narration(r.description)}`;
    const match = (credits.get(k) || []).find((c) => c.type === 'income');
    if (!match) continue;
    match.type = 'internal_transfer';
    r.type = 'internal_transfer';
    paired += 1;
  }

  // 2. Money that went to or came from the holder themselves.
  let selfMoves = 0;
  if (holder) {
    for (const r of out) {
      if (r.type !== 'income' && r.type !== 'expense') continue;
      if (!paysHolder(r.description || '', holder)) continue;
      r.type = 'internal_transfer';
      selfMoves += 1;
    }
  }

  return { rows: out, paired, selfMoves, holder };
}

module.exports = { markOwnMoves };
