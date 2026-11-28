'use strict';
// Run: node backend/lib/insightFeed.test.js
const { buildFeed, moneyLine, weeklyLine, forecastLine, contextLine } = require('./insightFeed');

let pass = 0, fail = 0;
const check = (label, cond) => { if (cond) pass++; else { fail++; console.log(`FAIL  ${label}`); } };

const NOW = new Date('2026-10-25T17:00:00Z'); // Sunday
let id = 0;
const e = (day, amount, category, description = '', type = 'expense') =>
  ({ _id: String(++id).padStart(4, '0'), date: new Date(`${day}T10:00:00Z`), amount: type === 'expense' ? -amount : amount, type, category, description });

// Too little data: nothing is said
check('empty -> no insights', buildFeed([], NOW).length === 0);
check('7 expenses -> no insights', buildFeed(Array.from({ length: 7 }, (_, i) => e(`2026-10-0${i + 1}`, 1000, 'Food')), NOW).length === 0);

// A month with enough rows
const month = [
  e('2026-10-02', 3000, 'Food', 'Chicken Republic'), e('2026-10-05', 3000, 'Food', 'Chicken Republic'),
  e('2026-10-09', 3000, 'Food', 'Chicken Republic'), e('2026-10-12', 3000, 'Food', 'Chicken Republic'),
  e('2026-10-14', 2000, 'Transport'), e('2026-10-15', 2000, 'Transport'),
  e('2026-10-20', 4000, 'Food'), e('2026-10-21', 1000, 'Transport'),
  e('2026-10-22', 1000, 'Transport'), e('2026-10-23', 1000, 'Transport'),
  e('2026-10-24', 9000, 'Transfer', 'Transfer to Ada'), // never talked about
];
const feed = buildFeed(month, NOW);
check('feed has at most 4', feed.length > 0 && feed.length <= 4);
check('top category is Food with a percent', /^Food is \d+% of what you spent this month\.$/.test(feed[0].text));
check('Transfer never appears', !feed.some((i) => /transfer/i.test(i.text)));
check('repeat merchant line', feed.some((i) => /4 visits to Chicken Republic/.test(i.text)));
check('no naira amounts', !feed.some((i) => /₦|\bNGN\b/.test(i.text)));

// Week on week
const wk = [
  e('2026-10-12', 1000, 'Transport'), e('2026-10-13', 1000, 'Transport'), e('2026-10-14', 1000, 'Food'),
  e('2026-10-20', 1000, 'Transport'), e('2026-10-21', 1000, 'Food'), e('2026-10-23', 3000, 'Food'),
];
const line = weeklyLine(wk, NOW);
check('weekly line shape', /^Your week in money: Food took 80%, transport is down 50%\.$/.test(line || ''));
check('weekly line hidden with a thin prior week', weeklyLine(wk.slice(2), NOW) === null);

// Context
const t4 = month[3];
check('context 4th visit', contextLine(t4, month) === '4th time this month at Chicken Republic.');
check('context none for first visit', contextLine(month[0], month) === null);
check('context none for transfers', contextLine(month[10], month) === null);
check('ordinals', contextLine({ ...t4 }, month).includes('4th'));

// Round 13 Part D: spelling variants are one merchant, and the count is exact
const nf = [
  e('2026-10-03', 4500, 'Entertainment', 'NETFLIX.COM LAGOS NG'),
  e('2026-10-10', 4500, 'Entertainment', 'POSWEB PURCHASE N FLX AMSTERDAM'),
  e('2026-10-17', 4500, 'Entertainment', 'WEB PAY NFLX'),
  e('2026-10-20', 4500, 'Entertainment', 'NETFLIX.COM LAGOS NG'),
  e('2026-09-28', 4500, 'Entertainment', 'NETFLIX.COM LAGOS NG'), // last month: not counted
];
check('variants count as one merchant (3rd)', contextLine(nf[2], nf) === '3rd time this month at Netflix.');
check('variants count as one merchant (4th)', contextLine(nf[3], nf) === '4th time this month at Netflix.');
check('a first visit says nothing', contextLine(nf[0], nf) === null);
check('last month is not counted into this month', contextLine(nf[4], nf) === null);
const cd = [
  e('2026-10-03', 3000, 'Food', 'CHOWDECK LAGOS'), e('2026-10-04', 3000, 'Food', 'Paystack*Chowdeck'),
];
check('shop merchants group by catalogue too', contextLine(cd[1], cd) === '2nd time this month at Chowdeck.');
check('a person transfer never gets a line', contextLine(e('2026-10-05', 5000, 'Sent to people', 'TRANSFER TO ADA OBI'), cd) === null);

// Money line and forecast
check('money line exists for a full month', !!moneyLine(month, NOW));
const prev = Array.from({ length: 8 }, (_, i) => e(`2026-09-${String(i + 1).padStart(2, '0')}`, 1000, 'Food'));
check('forecast needs a previous month', forecastLine(month, NOW) === null);
check('forecast sentence', /^At this pace you will spend about \d+% (more|less) than last month\.$/.test(forecastLine([...prev, ...month], NOW) || ''));

// 5.1 rule 6, wired into buildFeed: "Other is eating your month" - the one feed line
// that carries a naira amount on purpose (categoryOps.otherReadCardCopy's own exact
// wording, tested there), unlike every other card here.
const otherMonth = [
  // 8 non-Other rows (buildFeed's MIN_MONTH_TXNS gate counts these only - Other is
  // excluded from that count the same way it is from every other card's totals).
  e('2026-10-01', 2000, 'Food'), e('2026-10-02', 2000, 'Food'), e('2026-10-03', 2000, 'Food'), e('2026-10-04', 2000, 'Food'),
  e('2026-10-05', 2000, 'Transport'), e('2026-10-06', 2000, 'Transport'), e('2026-10-07', 2000, 'Transport'), e('2026-10-08', 2000, 'Transport'),
  e('2026-10-20', 1500, 'Other'), e('2026-10-21', 1500, 'Other'), e('2026-10-22', 1500, 'Other'), // Other: 4500 of 20500 = ~22%
];
const otherFeed = buildFeed(otherMonth, NOW);
check('Other card fires past 15%', otherFeed.some((i) => i.kind === 'other' && i.text === '₦4,500 is in Other this month. Sort a few?'));
check('Other card suppressed once already shown this month', !buildFeed(otherMonth, NOW, { otherReadCardLastShownMonth: '2026-10' }).some((i) => i.kind === 'other'));
check('Other card fires again in a new month', buildFeed(otherMonth, NOW, { otherReadCardLastShownMonth: '2026-09' }).some((i) => i.kind === 'other'));
check('Other card does not fire under 15%', !buildFeed(month, NOW).some((i) => i.kind === 'other'));

// Round 15, the calculation pass: a week-on-week change must be worth naira, and Savings is not
// spending. Both weeks need enough rows (MIN_WEEK_TXNS) for a comparison to happen at all.
const WK = new Date('2026-10-25T17:00:00Z');
const noise = [
  // last week (12 to 18 Oct) against this week (19 to 25 Oct)
  e('2026-10-13', 20000, 'Food'), e('2026-10-14', 138, 'Bank Charges'), e('2026-10-15', 5000, 'Transport'),
  e('2026-10-20', 40000, 'Food'), e('2026-10-21', 732, 'Bank Charges'), e('2026-10-22', 5000, 'Transport'),
  // enough rows in the month for the feed to speak at all
  e('2026-10-02', 3000, 'Food'), e('2026-10-05', 3000, 'Food'), e('2026-10-09', 3000, 'Food'), e('2026-10-10', 3000, 'Food'),
];
const noiseFeed = buildFeed(noise, WK).find((i) => i.kind === 'week');
check('a 429% rise on 594 naira never wins the week line', !noiseFeed || !/Bank Charges/.test(noiseFeed.text));
check('the biggest naira swing is what the week line reports', !!noiseFeed && /Food is up 100% on last week\./.test(noiseFeed.text));

const savingsMonth = [
  e('2026-10-02', 3000, 'Food'), e('2026-10-05', 3000, 'Food'), e('2026-10-09', 3000, 'Food'), e('2026-10-12', 3000, 'Food'),
  e('2026-10-14', 2000, 'Transport'), e('2026-10-15', 2000, 'Transport'), e('2026-10-16', 2000, 'Transport'), e('2026-10-17', 2000, 'Transport'),
  e('2026-10-18', 50000, 'Savings', 'Moved to PiggyVest'),
];
check('Savings is never called spending', !buildFeed(savingsMonth, WK).some((i) => /Savings/.test(i.text)));

console.log(`insightFeed: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
