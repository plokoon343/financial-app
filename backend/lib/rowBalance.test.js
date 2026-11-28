// Round 16 Part C item 4 (TX11): the running balance, and the promise that it is never estimated.
const { balanceAfterFor, stampBalances } = require('./rowBalance');

let failed = 0;
const eq = (name, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) { failed += 1; console.log(`FAIL ${name}: ${JSON.stringify(got)} != ${JSON.stringify(want)}`); }
};

// No source reported a balance, so there is none. Not zero, not a sum of the rows: none.
eq('no mergedFrom at all', balanceAfterFor({}), null);
eq('mergedFrom is empty', balanceAfterFor({ mergedFrom: [] }), null);
eq('a source that carried no balance', balanceAfterFor({ mergedFrom: [{ source: 'sms', balanceAfterKobo: null }] }), null);
eq('mergedFrom is not an array', balanceAfterFor({ mergedFrom: 'nonsense' }), null);
eq('nothing passed', balanceAfterFor(undefined), null);

// The bank's own figure, in naira.
eq('one source with a balance', balanceAfterFor({ mergedFrom: [{ balanceAfterKobo: 1234567 }] }), 12345.67);
eq('a zero balance is a real balance', balanceAfterFor({ mergedFrom: [{ balanceAfterKobo: 0 }] }), 0);
eq('kobo are kept', balanceAfterFor({ mergedFrom: [{ balanceAfterKobo: 5 }] }), 0.05);

// Several sources: the latest reading wins, because a balance is true at the moment it was sent.
eq('the newer alert wins', balanceAfterFor({
  mergedFrom: [
    { balanceAfterKobo: 100000, eventTime: '2026-11-01T10:00:00Z' },
    { balanceAfterKobo: 250000, eventTime: '2026-11-01T18:00:00Z' },
  ],
}), 2500);
eq('order in the array does not decide it', balanceAfterFor({
  mergedFrom: [
    { balanceAfterKobo: 250000, eventTime: '2026-11-01T18:00:00Z' },
    { balanceAfterKobo: 100000, eventTime: '2026-11-01T10:00:00Z' },
  ],
}), 2500);
eq('a source with no balance is skipped, not preferred for being newer', balanceAfterFor({
  mergedFrom: [
    { balanceAfterKobo: 100000, eventTime: '2026-11-01T10:00:00Z' },
    { balanceAfterKobo: null, eventTime: '2026-11-01T18:00:00Z' },
  ],
}), 1000);
eq('addedAt stands in when there is no eventTime', balanceAfterFor({
  mergedFrom: [
    { balanceAfterKobo: 100000, addedAt: '2026-11-01T10:00:00Z' },
    { balanceAfterKobo: 300000, addedAt: '2026-11-02T10:00:00Z' },
  ],
}), 3000);
eq('an unreadable date does not throw', balanceAfterFor({
  mergedFrom: [{ balanceAfterKobo: 700000, eventTime: 'not a date' }],
}), 7000);

// stampBalances is additive: a row with no balance does not gain the key at all, so the client can
// tell "no balance" from "a balance of zero".
const rows = [
  { _id: 'a', mergedFrom: [{ balanceAfterKobo: 500000 }] },
  { _id: 'b', mergedFrom: [{ balanceAfterKobo: null }] },
  { _id: 'c' },
  { _id: 'd', mergedFrom: [{ balanceAfterKobo: 0 }] },
];
stampBalances(rows);
eq('a row with a balance is stamped', rows[0].balanceAfter, 5000);
eq('a row without one is left bare', 'balanceAfter' in rows[1], false);
eq('a row with no observations is left bare', 'balanceAfter' in rows[2], false);
eq('a zero balance is stamped, not dropped', rows[3].balanceAfter, 0);
eq('nothing else is touched', rows[0]._id, 'a');
eq('an empty list is fine', stampBalances([]).length, 0);
eq('no list is fine', stampBalances(undefined), undefined);

console.log(failed ? `rowBalance: ${failed} FAILED` : 'rowBalance: all checks passed');
process.exit(failed ? 1 : 0);
