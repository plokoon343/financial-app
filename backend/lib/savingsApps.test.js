'use strict';
// Run: node backend/lib/savingsApps.test.js
// Round 13 Part H: savings and investment apps. The nine edge cases from the brief are the
// first block, then the rules one by one, the admin list rules, and the figures.
const { classifyKind, KIND_TYPES } = require('./txnKinds');
const { categorise } = require('./categorise');
const apps = require('./savingsApps');
const { savingsFigures, savingsInsight } = require('./savingsFigures');
const { countedRows } = require('./periodView');

let pass = 0, fail = 0;
const check = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else { fail++; console.log(`FAIL  ${label}\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`); }
};
const kind = (type, description) => classifyKind({ type, description });
const cat = (description, type) => { const c = categorise({ txn: { description, type } }); return [c.category, c.kind, c.guessed]; };
const d = (s) => new Date(`2026-11-${s}T10:00:00Z`);
const MONTH = { from: new Date('2026-11-01T00:00:00Z'), to: new Date('2026-12-01T00:00:00Z') };

// ── Edge case 1: a PiggyVest withdrawal that lands in an OPay wallet, then goes to the bank ──
// Rows the user could hold: PiggyVest's own alert, the OPay credit, the OPay debit to their own
// bank and the bank credit. The last two are an own-account pair (internal_transfer). The
// withdrawal must count once.
{
  const rows = [
    { id: 'a', type: 'savings_back', amount: 50000, date: d('10'), bankCode: 'piggyvest', description: 'PiggyVest withdrawal NGN50,000 successful' },
    { id: 'b', type: 'savings_back', amount: 50000, date: d('10'), bankCode: 'opay', description: 'Received from PIGGYVEST NGN50,000' },
    { id: 'c', type: 'internal_transfer', amount: -50000, date: d('10'), bankCode: 'opay', description: 'Transfer to ONUKOGU CHIDUMEBI GTBank' },
    { id: 'e', type: 'internal_transfer', amount: 50000, date: d('10'), bankCode: 'gtb', description: 'Transfer from ONUKOGU CHIDUMEBI OPay' },
    { id: 'f', type: 'savings_out', amount: -80000, date: d('02'), bankCode: 'gtb', description: 'Transfer to PIGGYVEST' },
  ];
  const f = savingsFigures({ rows, range: MONTH, monthIncome: 400000 });
  check('1 chain: taken out once, not twice', f.apps[0].takenOut, 50000);
  check('1 chain: app copy ignored', f.duplicatesIgnored, 1);
  check('1 chain: put in = 80000 - 50000', f.apps[0].putIn, 30000);
  check('1 chain: saved this month net', f.savedThisMonth.net, 30000);
  check('1 chain: the own-account pair is in no total', countedRows(rows).map((r) => r.id), ['a', 'b', 'f']);
  // Each credit classifies on its own as money back, never income.
  check('1 chain: OPay credit kind', kind('income', 'Received from PIGGYVEST NGN50,000'), 'savings_back');
  check('1 chain: OPay credit category', cat('Received from PIGGYVEST NGN50,000', 'income'), ['Savings', 'savings_back', false]);
}

// ── Edge case 2: a failed or reversed savings debit ──
check('2 failed debit never happened', kind('expense', 'Transfer to PIGGYVEST failed'), 'failed');
check('2 declined debit never happened', kind('expense', 'PiggyVest card debit declined, insufficient funds'), 'failed');
check('2 reversal credit stays a reversal', kind('income', 'Reversal of PIGGYVEST debit NGN20,000'), 'reversal');
{
  const rows = [
    { id: 'o', type: 'savings_out', amount: -20000, date: d('05'), description: 'Transfer to PIGGYVEST' },
    { id: 'r', type: 'reversal', amount: 20000, date: d('05'), description: 'Reversal of PIGGYVEST debit' },
    { id: 'x', type: 'failed', amount: -9000, date: d('06'), description: 'PiggyVest failed' },
  ];
  const f = savingsFigures({ rows, range: MONTH, monthIncome: 100000 });
  check('2 bounced debit nets to nothing put in', f.savedThisMonth.net, 0);
  check('2 bounced debit shows no put in', f.apps[0].putIn, 0);
  check('2 failed row is not a move', f.savedThisMonth.moved, 20000);
}

// ── Edge case 3: an emergency withdrawal with a fee ──
// The money that arrives is a move back. The fee is a real cost, not a move.
check('3 withdrawal credit is money back', kind('income', 'PiggyVest emergency withdrawal NGN9,500'), 'savings_back');
check('3 the fee is not savings_out', kind('expense', 'PiggyVest early withdrawal penalty NGN500'), null);
check('3 the fee stays spending', cat('PiggyVest early withdrawal penalty NGN500', 'expense')[1], null);

// ── Edge case 4: an Ajo or contribution group that pays out ──
check('4 ajo payout is not savings_back', kind('income', 'Ajo payout from Mama Ngozi group'), null);
check('4 ajo payout is not interest', cat('Ajo payout from Mama Ngozi group', 'income'), ['Other Income', null, true]);
check('4 esusu contribution payout waits for the user', cat('Esusu contribution payout', 'income'), ['Other Income', null, true]);

// ── Edge case 5: a loan disbursed by a fintech that also offers savings ──
check('5 OPay loan disbursement is loan_in', kind('income', 'OPay OKash loan disbursement NGN30,000'), 'loan_in');
check('5 Kuda overdraft is loan_in', kind('income', 'Kuda overdraft credit NGN20,000'), 'loan_in');
check('5 Palmpay loan next to a savings word is not savings', kind('income', 'Palmpay cashbox loan disbursed NGN15,000'), 'loan_in');
check('5 a lender credit with no savings word is loan_in', kind('income', 'FairMoney credit NGN40,000'), 'loan_in');
check('5 a loan the lender list does not know stays unplaced', cat('Kuda payment NGN25,000 credit', 'income')[1], null);
check('5 repayment is debt, not savings', kind('expense', 'OPay loan repayment to OWealth account'), 'debt_repayment');
check('5 bare brand never matches', apps.matchApp('Transfer to OPay'), null);
check('5 bare brand never matches (Kuda)', apps.matchApp('Kuda transfer NGN2,000'), null);

// ── The rules ──
// R1 debit to an app
check('R1 PiggyVest debit', kind('expense', 'Transfer to PIGGYVEST'), 'savings_out');
check('R1 Cowrywise debit', kind('expense', 'NIP Transfer to COWRYWISE NGN10,000'), 'savings_out');
check('R1 Risevest debit', kind('expense', 'Payment to Risevest Technologies'), 'savings_out');
check('R1 Zedvest debit', kind('expense', 'FT to ZEDVEST'), 'savings_out');
check('R1 Zedcrest debit', kind('expense', 'FT to Zedcrest Capital'), 'savings_out');
check('R1 Bamboo debit', kind('expense', 'Bamboo Invest funding NGN100,000'), 'savings_out');
check('R1 Kuda Save debit', kind('expense', 'Kuda Save: moved NGN5,000 to Target savings'), 'savings_out');
check('R1 OWealth debit', kind('expense', 'OPay OWealth deposit NGN3,000'), 'savings_out');
check('R1 Cashbox debit', kind('expense', 'Palmpay CashBox top up NGN2,000'), 'savings_out');
check('R1 bank pocket debit', kind('expense', 'Moved to Safelock NGN50,000'), 'savings_out');
check('R1 category and kind', cat('Transfer to PIGGYVEST', 'expense'), ['Savings', 'savings_out', false]);
check('R1 a restaurant called Bamboo is spending', kind('expense', 'POS PURCHASE Bamboo Restaurant Lekki'), null);
// R2 credit back
check('R2 credit back', kind('income', 'Received from COWRYWISE NGN25,000'), 'savings_back');
check('R2 returns of principal at maturity is not called income', kind('income', 'Risevest investment maturity NGN200,000'), 'savings_back');
// R3 interest
check('R3 interest is income', cat('PiggyVest: interest on your savings NGN150.20', 'income'), ['Interest and returns', null, false]);
check('R3 dividend is income', cat('Bamboo Invest dividend NGN4,000', 'income'), ['Interest and returns', null, false]);
check('R3 returns is income', cat('Cowrywise returns NGN1,200 credited', 'income'), ['Interest and returns', null, false]);
check('R3 OWealth keeps its own category', cat('OWealth: You earned NGN2.99 interest today', 'income')[0], 'OWealth Interest');
check('R3 interest is not a kind', kind('income', 'PiggyVest interest NGN150'), null);
check('R3 "returned" is a reversal, not returns', kind('income', 'PiggyVest returned NGN5,000'), 'reversal');
check('R3 a credit with no interest word is not interest', cat('Received from PIGGYVEST NGN5,000', 'income')[0], 'Savings');
// R4 auto-save
check('R4 auto-save is the same kind', kind('expense', 'PiggyVest auto-save daily NGN500'), 'savings_out');
check('R4 card debit', kind('expense', 'PIGGYVEST card debit NGN1,000 weekly'), 'savings_out');
check('R4 auto flag', apps.classifySavings({ type: 'expense', description: 'PiggyVest auto-save daily NGN500' }).autoSave, true);
check('R4 one-off is not auto', apps.classifySavings({ type: 'expense', description: 'Transfer to PIGGYVEST' }).autoSave, false);
// R5 the user's own words win over the machine
check('R5 user rule wins', categorise({ txn: { description: 'Transfer to PIGGYVEST', type: 'expense' }, maps: { userRules: new Map([[require('./merchantKey').deriveCategoryKey('Transfer to PIGGYVEST'), 'Family & Friends']]) } }).source, 'rule');
// R6 a kind passed in is trusted
check('R6 kind types listed', KIND_TYPES.includes('savings_out') && KIND_TYPES.includes('savings_back'), true);

// ── Figures: auto-save grouping, share, dollar apps, entered balance, no spending ──
{
  const rows = [];
  for (let i = 1; i <= 12; i++) rows.push({ id: `p${i}`, type: 'savings_out', amount: -500, date: d(String(i).padStart(2, '0')), description: 'PiggyVest auto-save daily NGN500' });
  rows.push({ id: 'rv', type: 'savings_out', amount: -100000, date: d('08'), description: 'Transfer to RISEVEST', bankCode: 'gtb' });
  rows.push({ id: 'in', type: 'income', amount: 500000, date: d('01'), description: 'Salary' });
  const f = savingsFigures({ rows, range: MONTH, monthIncome: 500000, entered: { piggyvest: { amount: 9000, at: '2026-11-20' } } });
  check('autosave grouped', f.autoSaveGroups, [{ appId: 'piggyvest', count: 12, title: 'Auto-save to PiggyVest, 12 this month' }]);
  check('saved this month', f.savedThisMonth.saved, 106000);
  check('share of income', f.shareOfIncomePct, 21);
  check('insight line carries a percentage and no naira', savingsInsight(f), 'You moved 21% of your income to savings this month');
  const rise = f.apps.find((a) => a.id === 'risevest');
  check('dollar app: naira that left, flagged, no conversion', [rise.putIn, rise.dollar, /dollar value/.test(rise.note), 'usd' in rise], [100000, true, true, false]);
  check('Put in label', f.apps.every((a) => a.label === 'Put in'), true);
  check('You entered stays separate', f.apps.find((a) => a.id === 'piggyvest').entered, { label: 'You entered', amount: 9000, at: '2026-11-20T00:00:00.000Z' });
  check('no figure is called balance or worth', /balance|worth/i.test(JSON.stringify(f)), false);
  check('savings rows are no spending and no income', countedRows(rows).filter((r) => r.type === 'income' || r.type === 'expense').map((r) => r.id), ['in']);
}
{
  const rows = [
    { id: 'b1', type: 'savings_back', amount: 30000, date: d('04'), description: 'Received from PIGGYVEST' },
    { id: 'i1', type: 'income', amount: 150, date: d('05'), description: 'PiggyVest: interest on your savings' },
  ];
  const f = savingsFigures({ rows, range: MONTH, monthIncome: 0 });
  check('money back never counts as saved', f.savedThisMonth.saved, 0);
  check('taking out more than put in', [f.apps[0].putIn, f.apps[0].takenOutMore], [0, true]);
  check('interest is counted as returns', f.interestThisMonth, 150);
  check('no insight without income', savingsInsight(f), null);
}

// ── The admin list ──
{
  check('list rejects a short name', apps.sanitizeApps([{ name: 'X', names: ['abc'] }]).ok, false);
  check('list rejects empty names', apps.sanitizeApps([{ name: 'Foo', names: [] }]).ok, false);
  check('list rejects duplicates', apps.sanitizeApps([{ name: 'Foo', names: ['foosave'] }, { name: 'Foo', names: ['foovest'] }]).ok, false);
  const ok = apps.sanitizeApps([{ name: 'Foo Save', names: 'foo save, foosave', group: 'savings' }]);
  check('list accepts plain names', ok.ok && ok.apps[0].names, ['foo save', 'foosave']);
  apps.setOverride(ok.apps);
  check('an edited list takes effect', kind('expense', 'Transfer to FOOSAVE NGN1,000'), 'savings_out');
  check('and replaces the old list', kind('expense', 'Transfer to PIGGYVEST'), null);
  apps.setOverride(null);
  check('back to the shipped list', kind('expense', 'Transfer to PIGGYVEST'), 'savings_out');
  check('regex characters in a name are plain text', apps.sanitizeApps([{ name: 'Odd', names: ['a.*b.*c.*'] }]).ok && apps.matchApp('xyz', apps.sanitizeApps([{ name: 'Odd', names: ['a.*b.*c.*'] }]).apps.map((a) => ({ ...a, compiled: a.names.map(apps.nameRegex) }))), null);
}

// ── Knock-on: safe to spend ──
{
  const { homeSummary } = require('./homeSummary');
  const base = { now: new Date('2026-11-10T10:00:00Z'), monthlyIncome: 300000, monthIncome: 300000, monthExpense: 50000 };
  const none = homeSummary(base);
  const put = homeSummary({ ...base, monthSaved: 100000 });
  const back = homeSummary({ ...base, monthSaved: -20000 });
  check('moving money to savings lowers safe to spend by that amount, not as an expense', none.safeToSpend - put.safeToSpend, 100000);
  check('it appears as its own line', put.breakdown.some((l) => l.label === 'Minus what you moved to savings' && l.amount === -100000), true);
  check('spent line is untouched', put.breakdown.find((l) => l.label === 'Minus what you have spent').amount, -50000);
  check('money back from savings adds to safe to spend', back.safeToSpend - none.safeToSpend, 20000);
  check('no savings, no extra line', none.breakdown.length, 4);
  const { classify } = require('./behaviourMatrix');
  check('matrix: credit from an app is an own move', classify({ direction: 'credit', description: 'Received from PIGGYVEST' }).effect, 'Own move');
  check('matrix: app interest is income', classify({ direction: 'credit', description: 'PiggyVest interest NGN150' }).effect, 'Income');
  check('matrix: OWealth withdrawal is not income', classify({ direction: 'credit', description: 'OWealth withdrawal NGN5,000' }).effect, 'Own move');
}

console.log(`${fail ? 'FAIL' : 'PASS'}  savingsApps.test.js  ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
