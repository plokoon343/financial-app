'use strict';
// Run: node backend/lib/anonLedger.test.js
const { markOwnMoves } = require('./anonLedger');

let pass = 0, fail = 0;
const check = (label, cond) => { if (cond) pass++; else { fail++; console.log(`FAIL  ${label}`); } };

const row = (date, amount, type, description) => ({ date: new Date(`${date}T10:00:00Z`), amount: type === 'income' ? amount : -amount, type, description, category: 'Other' });

// Both legs of the same movement, the way an OPay statement lists a payment funded from OWealth.
const both = markOwnMoves([
  row('2026-10-02', 6765, 'income', 'Withdrawal and Payment'),
  row('2026-10-02', 6765, 'expense', 'Withdrawal and Payment'),
  row('2026-10-03', 7000, 'expense', 'Transfer to CHOWDECK/KOON PLO'),
]);
check('both legs of one movement stop counting', both.rows.filter((r) => r.type === 'internal_transfer').length === 2);
check('it says how many it paired', both.paired === 1);
check('a real payment is left alone', both.rows[2].type === 'expense');

// The same amount on a different day is two different things, not a pair.
const apart = markOwnMoves([
  row('2026-10-02', 5000, 'income', 'Withdrawal and Payment'),
  row('2026-10-05', 5000, 'expense', 'Withdrawal and Payment'),
]);
check('a credit and a debit days apart are not a pair', apart.paired === 0);

// Money the holder sent themselves, with the name read out of the narrations.
const self = markOwnMoves([
  row('2026-09-01', 50000, 'income', 'Transfer from ONUKOGU CHIDUMEBI VINCENT'),
  row('2026-09-02', 50000, 'income', 'Transfer from ONUKOGU CHIDUMEBI VINCENT'),
  row('2026-09-03', 20000, 'expense', 'Transfer to ONUKOGU CHIDUMEBI VINCENT'),
  row('2026-09-04', 9000, 'expense', 'Transfer to CHOWDECK/KOON PLO'),
], { holder: 'ONUKOGU CHIDUMEBI VINCENT' });
check('money from yourself is not income', self.rows[0].type === 'internal_transfer');
check('money to yourself is not spending', self.rows[2].type === 'internal_transfer');
check('money to someone else is still spending', self.rows[3].type === 'expense');
check('it says how many self moves it found', self.selfMoves === 3);

// Nothing to do, nothing changed.
const plain = markOwnMoves([row('2026-05-01', 1200, 'expense', 'MTN DATA')]);
check('an ordinary statement comes back as it went in', plain.rows[0].type === 'expense' && plain.paired === 0 && plain.selfMoves === 0);
check('the input array is never mutated', (() => { const src = [row('2026-05-01', 10, 'expense', 'X')]; markOwnMoves(src); return src[0].type === 'expense'; })());

console.log(`anonLedger: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
