'use strict';
// Run: node backend/lib/insightCalendar.test.js
const cal = require('./insightCalendar');
const compare = require('./insightCompare');
const journey = require('./journey');
const ledger = require('./pushLedger');

let pass = 0, fail = 0;
const check = (label, cond) => { if (cond) pass++; else { fail++; console.log(`FAIL  ${label}`); } };

// Lagos = UTC+1. Times below are written in Lagos wall clock and converted here.
const at = (iso) => new Date(new Date(`${iso}:00Z`).getTime() - 3600000);   // at('2026-11-22T18:00') = 6 pm Lagos
let n = 0;
const tx = (day, amount, category, type = 'expense', description = '', hour = 12) =>
  ({ _id: `t${++n}`, date: new Date(new Date(`${day}T${String(hour).padStart(2, '0')}:00:00Z`).getTime() - 3600000), amount: type === 'expense' ? -amount : amount, type, category, description });

// ── the calendar: slots and windows ─────────────────────────────────────────
const SUN6 = at('2026-11-22T18:30');
check('weekly slot is Sunday 6 pm', new Date(cal.slotStart('weekly', SUN6)).toISOString() === '2026-11-22T17:00:00.000Z');
check('weekly open Sunday 6:30 pm', cal.isOpen('weekly', SUN6));
check('weekly still open Wednesday (the push never ran: the card is there)', cal.isOpen('weekly', at('2026-11-25T10:00')));
check('weekly closed by Friday', !cal.isOpen('weekly', at('2026-11-27T10:00')));
check('weekly push window: Sunday 6 pm to 10 pm', cal.inPushWindow('weekly', at('2026-11-22T21:59')) && !cal.inPushWindow('weekly', at('2026-11-22T22:00')));
check('weekly is never pushable on Monday', !cal.inPushWindow('weekly', at('2026-11-23T10:00')));
check('weekly is not pushable at 5 pm Sunday (slot not started)', !cal.inPushWindow('weekly', at('2026-11-22T17:00')));
check('monthly slot is the 1st at 9 am', cal.slotStart('monthly', at('2026-12-01T09:30')) === Date.parse('2026-12-01T08:00:00Z'));
check('monthly open on the 5th, closed on the 10th', cal.isOpen('monthly', at('2026-12-05T10:00')) && !cal.isOpen('monthly', at('2026-12-10T10:00')));
check('monthly in January looks back to the 1st of January', cal.slotStart('monthly', at('2027-01-01T10:00')) === Date.parse('2027-01-01T08:00:00Z'));
check('midmonth slot is the 15th at 12 pm', cal.slotStart('midmonth', at('2026-11-15T12:05')) === Date.parse('2026-11-15T11:00:00Z'));
check('midmonth push window ends at 10 pm', cal.inPushWindow('midmonth', at('2026-11-15T21:00')) && !cal.inPushWindow('midmonth', at('2026-11-15T22:30')));
check('daily: 8 pm to 10 pm only', cal.inPushWindow('daily', at('2026-11-20T20:30')) && !cal.inPushWindow('daily', at('2026-11-20T19:59')));
check('schedule lists six items', cal.schedule().length === 6 && cal.schedule().every((s) => s.when && s.trigger));
check('daily is the only opt-in', cal.schedule().filter((s) => s.optIn).map((s) => s.type).join() === 'daily');

// ── fixtures ────────────────────────────────────────────────────────────────
function history(extra = []) {
  const rows = [];
  ['2026-11-09', '2026-11-10', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15'].forEach((d, i) => rows.push(tx(d, 2000, i % 2 ? 'Food' : 'Transport')));
  ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22'].forEach((d, i) => rows.push(tx(d, 4500, i % 2 ? 'Food' : 'Transport', 'expense', 'Chowdeck')));
  rows.push(tx('2026-11-07', 1500, 'Food'), tx('2026-11-08', 1500, 'Food'));
  for (let i = 1; i <= 12; i++) rows.push(tx(`2026-10-${String(i + 1).padStart(2, '0')}`, 3000, i % 3 ? 'Food' : 'Transport'));
  for (let i = 1; i <= 10; i++) rows.push(tx(`2026-09-${String(i + 1).padStart(2, '0')}`, 2500, i % 3 ? 'Food' : 'Transport'));
  for (let i = 1; i <= 9; i++) rows.push(tx(`2026-08-${String(i + 1).padStart(2, '0')}`, 2500, 'Food'));
  return rows.concat(extra);
}
const ctx = (now, extra = [], more = {}) => ({ now, txns: history(extra), user: { monthlyIncome: 0, incomeProfile: '' }, bills: [], subs: [], ...more });

// ── weekly ──────────────────────────────────────────────────────────────────
const wk = cal.buildWeekly(ctx(SUN6));
check('weekly builds', !!wk && wk.type === 'weekly' && /took \d+%/.test(wk.body));
check('weekly: spending up 25%+ is bad news WITH a next step', wk.tone === 'bad' && !!wk.nextStep && wk.route === '/insights' && /Tap to see/.test(wk.body));
check('weekly is anchored to its slot, not to the day it is opened', cal.buildWeekly(ctx(at('2026-11-25T10:00'), [tx('2026-11-24', 90000, 'Shopping')])).body === wk.body);
check('weekly with too little data says nothing', cal.buildWeekly({ now: SUN6, txns: [tx('2026-11-20', 1000, 'Food')] }) === null);

// ── monthly ─────────────────────────────────────────────────────────────────
const m1 = cal.buildMonthly(ctx(at('2026-11-01T09:30')));
check('monthly builds for October', !!m1 && m1.title === 'October recap' && m1.periodKey === '2026-10');
check('monthly: up on September is bad news with a plan as the next step', m1.tone === 'bad' && /Tap to set a plan for November/.test(m1.body) && m1.route === '/(tabs)/grow');
check('monthly with under 8 rows says nothing', cal.buildMonthly({ now: at('2026-11-01T09:30'), txns: [tx('2026-10-03', 1000, 'Food')] }) === null);

// ── mid-month ───────────────────────────────────────────────────────────────
const mid = cal.buildMidmonth(ctx(at('2026-11-15T12:30'), [], { user: { monthlyIncome: 60000 } }));
check('midmonth with income is never silent', !!mid && /Halfway through/.test(mid.title));
const six = (amt, cat2 = 'Shopping') => [2, 3, 5, 7, 9, 12].map((d, i) => tx(`2026-11-${String(d).padStart(2, '0')}`, amt, i === 3 ? cat2 : 'Food'));
const midTight = cal.buildMidmonth({ now: at('2026-11-15T12:30'), txns: six(20000), user: { monthlyIncome: 200000 }, bills: [], subs: [] });
check('midmonth: running out is bad news WITH a next step', midTight.tone === 'bad' && /runs out about \d+ days? early/.test(midTight.body) && !!midTight.nextStep && midTight.route === '/(tabs)/grow');
const midOver = cal.buildMidmonth({ now: at('2026-11-15T12:30'), txns: six(50000), user: { monthlyIncome: 200000 }, bills: [], subs: [] });
check('midmonth: money used up is bad news with a next step', midOver.tone === 'bad' && /used up/.test(midOver.body) && !!midOver.nextStep);
const midOk = cal.buildMidmonth({ now: at('2026-11-15T12:30'), txns: six(2000, 'Transport'), user: { monthlyIncome: 200000 } });
check('midmonth on pace is good news', midOk.tone === 'good');
const midNoIncome = cal.buildMidmonth(ctx(at('2026-11-15T12:30')));
check('midmonth with no stated income compares only with the person\'s own last month', !midNoIncome || /last month|about the same as/.test(midNoIncome.body));

// ── daily ───────────────────────────────────────────────────────────────────
const todayRows = [tx('2026-11-20', 1000, 'Food'), tx('2026-11-20', 500, 'Transport'), tx('2026-11-20', 2500, 'Food')];
const dly = cal.buildDaily({ now: at('2026-11-20T20:30'), txns: todayRows });
check('daily line: a count and the top category, no amounts', dly.body === '3 spends today. Food took the biggest share.');
check('daily with nothing today says nothing', cal.buildDaily({ now: at('2026-11-20T20:30'), txns: [] }) === null);
check('daily is OFF unless opted in', !cal.openItems({ now: at('2026-11-20T20:30'), txns: todayRows }, { dailyOptIn: false }).some((i) => i.type === 'daily'));
check('daily appears once opted in', cal.openItems({ now: at('2026-11-20T20:30'), txns: todayRows }, { dailyOptIn: true }).some((i) => i.type === 'daily'));

// ── payday ──────────────────────────────────────────────────────────────────
const NOV25 = at('2026-11-25T10:00');
const salary = tx('2026-11-25', 250000, 'Salary', 'income', 'SALARY NOV', 9);
const pay = (more = {}) => cal.buildPayday({ now: NOV25, txns: [salary, tx('2026-11-03', 5000, 'Food')], bills: [{ amount: 60000, nextDue: new Date('2026-12-05'), status: 'active' }], subs: [], user: {}, ...more });
const p = pay();
check('payday: a salary-categorised credit is found', !!p && p.type === 'payday' && p.title === 'Salary in');
check('payday split adds up: bills, savings, spending', p.data.bills + p.data.savings + p.data.spending === p.data.salary && p.data.bills === 60000 && p.data.savings === 25000 && p.data.spending === 165000);
check('payday text carries no number (lock screen safe)', !/\d/.test(p.body));
check('payday is good news when bills leave room', p.tone === 'good');
const tight = pay({ bills: [{ amount: 200000, nextDue: new Date('2026-12-05'), status: 'active' }] });
check('payday tight: bad news carries a next step; savings is cut, never forced', tight.tone === 'bad' && !!tight.nextStep && tight.data.savings === 0);
check('payday: a gift is not a salary', cal.buildPayday({ now: NOV25, txns: [tx('2026-11-25', 250000, 'Gift', 'income', 'From Tunde', 9)], bills: [], subs: [], user: {} }) === null);
const patt = [tx('2026-09-26', 120000, 'Other Income', 'income', 'NIP FROM ACME', 9), tx('2026-10-25', 121000, 'Other Income', 'income', 'NIP FROM ACME', 9), tx('2026-11-25', 120500, 'Other Income', 'income', 'NIP FROM ACME', 9)];
check('payday: matches the person\'s own salary pattern (same pay, same day, two earlier months)', !!cal.findSalaryCredit(patt, NOV25));
check('payday: one earlier month is not a pattern', !cal.findSalaryCredit([patt[1], patt[2]], NOV25));
const payItem = (now) => cal.openItems({ now, txns: [salary], user: {}, bills: [], subs: [] }).find((i) => i.type === 'payday');
check('payday pushable the same morning; not two days later', payItem(NOV25).pushable === true && payItem(at('2026-11-27T10:00')).pushable === false);
check('payday card still open two days later (the push never ran)', !!payItem(at('2026-11-27T10:00')));
check('payday card gone after 3 days', !payItem(at('2026-11-29T10:00')));

// ── good day ────────────────────────────────────────────────────────────────
const biz = [];
for (let i = 1; i <= 7; i++) biz.push(tx(`2026-11-${String(20 - i).padStart(2, '0')}`, 10000, 'Business', 'income', 'POS sales', 15));
const hustler = { incomeProfile: 'hustling' };
const gd = cal.buildGoodDay({ now: at('2026-11-20T18:00'), txns: biz.concat([tx('2026-11-20', 30000, 'Business', 'income', 'POS sales', 16)]), user: hustler });
check('good day: income beats the 7-day average', !!gd && /up \d+% on your 7-day average/.test(gd.body) && gd.tone === 'good');
check('good day: a salaried person with no business income never gets it', cal.buildGoodDay({ now: at('2026-11-20T18:00'), txns: [tx('2026-11-20', 300000, 'Salary', 'income', 'SALARY', 16)], user: {} }) === null);
check('good day: an ordinary day is not announced', cal.buildGoodDay({ now: at('2026-11-20T18:00'), txns: biz.concat([tx('2026-11-20', 10000, 'Business', 'income', 'POS sales', 16)]), user: hustler }) === null);
check('good day needs 3 earning days before there is an average', cal.buildGoodDay({ now: at('2026-11-20T18:00'), txns: [tx('2026-11-19', 10000, 'Business', 'income', 'x', 15), tx('2026-11-20', 90000, 'Business', 'income', 'x', 16)], user: hustler }) === null);

// ── copy rules on every item ────────────────────────────────────────────────
const everything = [wk, m1, mid, midTight, midOver, midOk, dly, p, tight, gd];
const bad = everything.filter((i) => i.tone === 'bad');
check('every item passes the copy rules', everything.every((i) => cal.validateItem(i)));
check('no scheduled text carries a naira amount', everything.every((i) => !/[₦]|\d{1,3},\d{3}/.test(`${i.title} ${i.body} ${i.nextStep}`)));
check('no emoji, em dash or "Transfer"', everything.every((i) => !/[\u2013\u2014\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(`${i.title} ${i.body}`) && !/transfer/i.test(`${i.title} ${i.body}`)));
check('EVERY bad-news item has a next step and somewhere to go', bad.length >= 5 && bad.every((i) => i.nextStep && i.route));
check('validate rejects bad news with no next step', !cal.validateItem({ title: 'Heads up', body: 'You overspent.', tone: 'bad', nextStep: '', route: '' }));
check('validate rejects an amount', !cal.validateItem({ title: 'Salary in', body: 'You got ₦250,000.', tone: 'good' }));
check('validate rejects an em dash and an emoji', !cal.validateItem({ title: 'Hi', body: 'Well done \u2014 keep going', tone: 'good' }) && !cal.validateItem({ title: 'Hi', body: 'Well done \u{1F389}', tone: 'good' }));
check('validate rejects "Transfer"', !cal.validateItem({ title: 'Hi', body: 'Transfer received', tone: 'good' }));

// ── comparisons: the person\'s own history only ─────────────────────────────
const cmpAll = compare.allComparisons(history(), at('2026-11-22T10:00'), 'month');
check('comparisons: this period vs last', cmpAll.some((c) => c.id === 'vs-last' && Number.isFinite(c.pct)));
check('comparisons: vs the 3-month average', cmpAll.some((c) => c.id === 'vs-3m' && c.months >= 1));
check('comparisons: weekday vs weekend', cmpAll.some((c) => c.id === 'weekend-vs-weekday'));
check('comparisons: the week window has no 3-month line', !compare.allComparisons(history(), at('2026-11-22T10:00'), 'week').some((c) => c.id === 'vs-3m'));
check('comparison text is percentages, never amounts', cmpAll.every((c) => !/[₦]|\d{1,3},\d{3}/.test(c.text)));
check('comparison text never mentions other people', cmpAll.every((c) => !/other (people|users)|most people|average (user|person)|everyone/i.test(c.text)));
check('a thin side gives no comparison', compare.periodVsLast([tx('2026-11-20', 100, 'Food')], at('2026-11-22T10:00'), 'month') === null);
check('this month so far is judged against the SAME DAYS of last month', (() => {
  const rows = [];
  for (let i = 1; i <= 8; i++) { rows.push(tx(`2026-11-0${i}`, 1000, 'Food')); rows.push(tx(`2026-10-0${i}`, 1000, 'Food')); }
  for (let i = 20; i <= 28; i++) rows.push(tx(`2026-10-${i}`, 50000, 'Food'));
  return compare.periodVsLast(rows, at('2026-11-10T10:00'), 'month').pct === 0;
})());
check('Transfer and Savings are not spending', compare.spend([tx('2026-11-01', 1, 'Transfer'), tx('2026-11-01', 1, 'Savings'), tx('2026-11-01', 1, 'Food')]).length === 1);
check('the comparison module has no way to reach another person\'s data', !/userId|\.find\(|mongoose|\bUser\b/.test(require('fs').readFileSync(require('path').join(__dirname, 'insightCompare.js'), 'utf8').replace(/\/\/.*$/gm, '')));

// ── quiet hours ─────────────────────────────────────────────────────────────
const wkItems = cal.openItems(ctx(at('2026-11-22T18:30')));
const forcePushable = wkItems.map((i) => ({ ...i, pushable: true }));
check('weekly is pushed at 6:30 pm Sunday', cal.pickPush(wkItems, { now: at('2026-11-22T18:30') })?.type === 'weekly');
check('quiet: nothing at 11 pm', cal.pickPush(forcePushable, { now: at('2026-11-22T23:00') }) === null);
check('quiet: nothing at 3 am', cal.pickPush(forcePushable, { now: at('2026-11-23T03:00') }) === null);
check('quiet: nothing at 7:30 am (the shared floor runs to 8)', cal.pickPush(forcePushable, { now: at('2026-11-23T07:30') }) === null);
check('quiet: the person\'s own wider window is honoured', cal.pickPush(wkItems, { now: at('2026-11-22T18:30'), quiet: { from: 17, to: 20 } }) === null);
check('quiet: outside their window it goes', cal.pickPush(wkItems, { now: at('2026-11-22T18:30'), quiet: { from: 22, to: 7 } })?.type === 'weekly');
check('an occasion is pushed once', cal.pickPush(wkItems, { now: at('2026-11-22T18:30'), pushed: { weekly: wkItems[0].periodKey } }) === null);
check('next week is a new occasion', cal.pickPush(wkItems, { now: at('2026-11-22T18:30'), pushed: { weekly: '2026-11-15' } })?.type === 'weekly');
check('a card outside its push window is never pushed', cal.pickPush(cal.openItems(ctx(at('2026-11-24T10:00'))), { now: at('2026-11-24T10:00') }) === null);
check('priority: payday beats weekly on the same Sunday', cal.pickPush(cal.openItems(ctx(at('2026-11-22T18:30'), [tx('2026-11-22', 250000, 'Salary', 'income', 'SALARY', 12)])), { now: at('2026-11-22T18:30') })?.type === 'payday');

// ── ONE push a day, across the journey scheduler AND this calendar ──────────
(async () => {
  const day = '2026-11-22';
  const moment = journey.sanitizeMoment({ trigger: 'day', day: 0, dayTo: 60, card: { title: 'Welcome', body: 'Hi' }, push: { text: 'A journey push', fromHour: 9, toHour: 21 } }, 'welcome_test').moment;
  check('setup: the journey and the calendar both want to push at the same moment', journey.pushNow(moment, at('2026-11-22T18:30'), null) && !!cal.pickPush(wkItems, { now: at('2026-11-22T18:30') }));

  let s = ledger.memoryStore();
  const j = await ledger.claim(s, 'u1', day, 'journey:welcome');
  const c = await ledger.claim(s, 'u1', day, 'insight:weekly');
  check('journey first: the calendar is refused', j === true && c === false);
  s = ledger.memoryStore();
  const c2 = await ledger.claim(s, 'u1', day, 'insight:weekly');
  const j2 = await ledger.claim(s, 'u1', day, 'journey:welcome');
  const nz = await ledger.claim(s, 'u1', day, 'nudge:bill_due');
  check('calendar first: the journey and a nudge are refused', c2 === true && j2 === false && nz === false);
  s = ledger.memoryStore();
  const race = await Promise.all([ledger.claim(s, 'u1', day, 'journey:a'), ledger.claim(s, 'u1', day, 'insight:weekly'), ledger.claim(s, 'u1', day, 'nudge:x'), ledger.claim(s, 'u1', day, 'insight:payday')]);
  check('four sources racing: exactly one wins the day', race.filter(Boolean).length === 1 && s.rows.size === 1);
  check('another person is not affected', (await ledger.claim(s, 'u2', day, 'insight:weekly')) === true);
  check('the next day the same person can be pushed again', (await ledger.claim(s, 'u1', '2026-11-23', 'insight:daily')) === true);
  check('a real database error is not swallowed as "already pushed"', await ledger.claim({ insert: async () => { throw Object.assign(new Error('db down'), { code: 1 }); } }, 'u', day, 's').then(() => false, () => true));
  s = ledger.memoryStore();
  for (let d = 16; d <= 22; d++) for (const src of ['journey:x', 'insight:weekly', 'nudge:y', 'insight:daily']) await ledger.claim(s, 'u1', `2026-11-${d}`, src);
  check('a week of four sources: seven days, seven pushes', s.rows.size === 7);

  // ── two strikes (I19) ─────────────────────────────────────────────────────
  let fb = {};
  check('no feedback: nothing hidden', cal.hiddenTypes(fb).length === 0);
  fb = cal.applyFeedback(fb, 'weekly', 'not_for_me');
  check('one "Not for me" keeps the type', !cal.isHidden(fb, 'weekly'));
  check('one strike: the weekly card still shows', cal.openItems(ctx(SUN6), { feedback: fb }).some((i) => i.type === 'weekly'));
  fb = cal.applyFeedback(fb, 'weekly', 'useful');
  check('"Useful" is not a strike and does not erase one', !cal.isHidden(fb, 'weekly') && fb.weekly.useful === 1 && fb.weekly.notForMe === 1);
  fb = cal.applyFeedback(fb, 'weekly', 'not_for_me');
  check('the second "Not for me" hides the type', cal.isHidden(fb, 'weekly') && cal.hiddenTypes(fb).join() === 'weekly');
  check('hidden: no weekly card', !cal.openItems(ctx(SUN6), { feedback: fb }).some((i) => i.type === 'weekly'));
  check('hidden: no weekly push', cal.pickPush(cal.openItems(ctx(SUN6), { feedback: fb }), { now: SUN6 }) === null);
  check('hiding weekly leaves the other types alone', cal.openItems({ now: at('2026-11-25T10:00'), txns: [salary], user: {}, bills: [], subs: [] }, { feedback: fb }).some((i) => i.type === 'payday') && !cal.isHidden(fb, 'monthly'));
  check('feed kinds take feedback too', cal.isHidden(cal.applyFeedback(cal.applyFeedback({}, 'merchant', 'not_for_me'), 'merchant', 'not_for_me'), 'merchant'));
  check('an unknown type or verdict is refused', cal.applyFeedback({}, 'nonsense', 'useful') === null && cal.applyFeedback({}, 'weekly', 'meh') === null);
  check('feedback does not mutate the old map', (() => { const a = { weekly: { useful: 0, notForMe: 1 } }; cal.applyFeedback(a, 'weekly', 'not_for_me'); return a.weekly.notForMe === 1; })());

  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
