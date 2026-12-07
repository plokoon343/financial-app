'use strict';
// Money Wrapped: the figures behind the year-in-review cards (Round 17, section 2).
//
// Rules compute every number here. Nothing in this file asks a model anything, and nothing here
// invents a figure: a card that cannot be computed honestly is left out, and the caller shows fewer
// cards rather than a made-up one. Wording lives with the client; this returns data plus the two
// wordings a line can have (gentle by default, roast only when the person asked for it).
//
// The same output feeds the website flow (statements parsed for an anonymous visitor) and the app
// (a signed-in person's own tracked rows), so neither can describe the same year differently.
//
// What is never counted as spending or income: money the person moved between their own accounts,
// money moved to or back from a savings app, cash taken out (it is not spent until it is logged),
// loans in and repayments out, reversals, and anything that failed. Those are separate types in this
// codebase precisely so every total here stays honest.

const { merchantGroupKey, merchantGroupLabel } = require('./merchantKey');

// A narration is not a name. "Transfer to PEROFAK EYE CLINIC LTD | Zenith Bank | 1225485205" carries
// a bank and an account number, and neither belongs on a card, least of all a shared one. Anything
// that reaches a card goes through this first.
const { cardName, GENERIC_NAME: GENERIC } = require('./cardName');

const LAGOS = 3600000; // WAT is UTC+1, no DST
const day = (t) => new Date(new Date(t).getTime() + LAGOS).toISOString().slice(0, 10);
const month = (t) => day(t).slice(0, 7);
const dow = (t) => new Date(`${day(t)}T12:00:00Z`).getUTCDay(); // 0 Sunday
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Categories that are not discretionary spending, so they never win a "where it went" card.
const NOT_SPENDING = new Set(['Transfer', 'Savings', 'Sent to people']);
const amt = (t) => Math.abs(Number(t.amount) || 0);
const sum = (rows) => rows.reduce((s, t) => s + amt(t), 0);
const round = (n) => Math.round(n);
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : null);

const isSpend = (t) => t.type === 'expense' && !NOT_SPENDING.has(t.category);

// What a card is allowed to say once it leaves the phone. The owner's card review asked for four
// things and they are all enforced here rather than in each client: the brand is spelled one way,
// a shared card never carries a person's name, it never carries a naira figure (percentages travel,
// amounts do not), and the eyebrow is written out properly.
const BRAND = 'AUTOMONIE';
const shareOf = (eyebrow, big, sub) => ({ brand: BRAND, eyebrow, big, sub });
const isIncome = (t) => t.type === 'income';

// A person's name is never put on a shared card (Round 17 card review). The screen may show a first
// name; the share version says "your number one person", which is what shareLabel carries.
const firstName = (s) => String(s || '').trim().split(/\s+/)[0] || '';

function byMonth(rows) {
  const m = new Map();
  for (const t of rows) m.set(month(t.date), (m.get(month(t.date)) || 0) + amt(t));
  return m;
}

function byKey(rows, keyOf) {
  const m = new Map();
  for (const t of rows) {
    const k = keyOf(t);
    if (!k) continue;
    const cur = m.get(k) || { total: 0, count: 0 };
    cur.total += amt(t); cur.count += 1;
    m.set(k, cur);
  }
  return [...m.entries()].sort((a, b) => b[1].total - a[1].total);
}

// Paydays: the income rows that look like a salary, or failing that every income row at or above
// half the biggest one, so an irregular earner still gets the "how long did it last" card.
function paydays(income) {
  const salary = income.filter((t) => /salary|payroll|wages/i.test(`${t.category} ${t.description}`));
  if (salary.length >= 2) return salary;
  const biggest = income.reduce((m, t) => Math.max(m, amt(t)), 0);
  return income.filter((t) => amt(t) >= biggest / 2);
}

// How many days a payday's money lasted: from each payday, the days until spending since it adds up
// to what came in. Averaged over the paydays that were followed by enough of the year to tell.
function daysItLasted(pays, spend) {
  const runs = [];
  const sorted = [...spend].sort((a, b) => new Date(a.date) - new Date(b.date));
  for (const p of pays) {
    const start = new Date(p.date).getTime();
    let spent = 0, lasted = null;
    for (const s of sorted) {
      const t = new Date(s.date).getTime();
      if (t < start) continue;
      spent += amt(s);
      if (spent >= amt(p)) { lasted = Math.max(1, Math.round((t - start) / 86400000)); break; }
    }
    if (lasted !== null) runs.push(lasted);
  }
  if (!runs.length) return null;
  return Math.round(runs.reduce((a, b) => a + b, 0) / runs.length);
}

// Spending in the five days after a payday against an ordinary day, as a percentage.
function paydayLift(pays, spend, dailyAverage) {
  if (!pays.length || !(dailyAverage > 0)) return null;
  let total = 0, days = 0;
  for (const p of pays) {
    const from = new Date(p.date).getTime();
    const to = from + 5 * 86400000;
    total += sum(spend.filter((s) => { const t = new Date(s.date).getTime(); return t >= from && t < to; }));
    days += 5;
  }
  if (!days) return null;
  return Math.round(((total / days) / dailyAverage - 1) * 100);
}

/**
 * @param {Array} txns  the year's rows, any order
 * @param {{year:number, roast?:boolean, budgets?:Array, income?:number}} opts
 * @returns {{year:number, cards:Array, counts:object}}
 */
function yearWrapped(txns = [], opts = {}) {
  const year = opts.year || new Date().getFullYear();
  const inYear = (txns || []).filter((t) => t && t.date && month(t.date).slice(0, 4) === String(year));
  const spend = inYear.filter(isSpend);
  const income = inYear.filter(isIncome);
  const cards = [];
  const add = (card) => { if (card) cards.push(card); };

  const spentTotal = sum(spend);
  // What left the account, which is a wider question than what was spent: money sent to people left
  // too, and the in-and-out card would be wrong without it. Own-account moves are their own type and
  // are not here at all.
  const outTotal = sum(inYear.filter((t) => t.type === 'expense' && t.category !== 'Transfer'));
  const inTotal = sum(income);
  const monthsSeen = new Set(inYear.map((t) => month(t.date))).size;
  const daysSeen = new Set(inYear.map((t) => day(t.date))).size;
  const dailyAverage = daysSeen ? spentTotal / daysSeen : 0;

  // 1. Money in and money out. Own-account moves are excluded by type, and the card says so, because
  //    without that line both figures look inflated to anyone who moves money between their banks.
  if (inTotal > 0 || outTotal > 0) {
    add({
      id: 'in-and-out', kind: 'totals',
      data: { received: round(inTotal), sent: round(outTotal) },
      note: 'Moves between your own accounts not counted',
      lines: { gentle: 'What came in, and what went out.', roast: 'Howw??' },
    });
  }

  // 2. Top category, and the roast version of the top four.
  // "Other is your top category" tells nobody anything, and Other is where an unrecognised merchant
  // lands, so it is left out of the category cards while staying in the totals.
  const cats = byKey(spend.filter((t) => (t.category || 'Other') !== 'Other'), (t) => t.category);
  if (cats.length) {
    const [name, { total }] = cats[0];
    add({
      share: shareOf('TOP SPEND CATEGORY', name, `${pct(total, spentTotal)}% of what I spent this year.`),
      id: 'top-category', kind: 'category',
      data: { category: name, total: round(total), share: pct(total, spentTotal) },
      lines: { gentle: `${name} took the biggest share of your year.`, roast: `${name}. You should start a restaurant.` },
    });
    add({
      id: 'category-roasts', kind: 'categories',
      data: { categories: cats.slice(0, 4).map(([c, v]) => ({ category: c, total: round(v.total), count: v.count })) },
      lines: { gentle: 'Where the year actually went.', roast: 'The category roasts.' },
    });
    add({
      id: 'biggest-opp', kind: 'category',
      data: { category: name, total: round(total), perMonth: monthsSeen ? round(total / monthsSeen) : null },
      lines: { gentle: `${name} was your largest category.`, roast: `${name} was your biggest opp.` },
    });
  }

  // 3. The single largest purchase, with when it happened, which is half the joke and all the point.
  const impulse = spend.reduce((m, t) => (!m || amt(t) > amt(m) ? t : m), null);
  if (impulse) {
    add({
      share: shareOf('THE IMPULSE AWARD', 'My biggest single buy', `One ${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][dow(impulse.date)]} decision.`),
      id: 'impulse', kind: 'purchase',
      data: {
        amount: round(amt(impulse)), description: cardName(impulse.description), category: impulse.category || '',
        date: day(impulse.date), weekday: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dow(impulse.date)],
      },
      lines: { gentle: 'Your biggest single purchase.', roast: 'The impulse award.' },
    });
  }

  // 4. How long a payday lasted, and how hard the first five days after it hit.
  const pays = paydays(income);
  const lasted = pays.length >= 2 ? daysItLasted(pays, spend) : null;
  if (lasted !== null) {
    add({
      share: shareOf('PAYDAY VS BROKE DAY', `${lasted} days`, 'That is how long payday lasted.'),
      id: 'money-lasted', kind: 'payday',
      data: { days: lasted, paydays: pays.length },
      lines: {
        gentle: `Most of it went in the first ${lasted} days.`,
        roast: `Your money lasted ${lasted} days. That is how quickly it disappears after payday.`,
      },
    });
  }
  const lift = pays.length >= 2 ? paydayLift(pays, spend, dailyAverage) : null;
  if (lift !== null && lift >= 10) {
    add({
      id: 'payday-lift', kind: 'flag',
      data: { percent: lift, window: 5 },
      lines: {
        gentle: `Your spending rises ${lift}% in the five days after payday.`,
        roast: `Payday confidence, up ${lift}%. We need to talk.`,
      },
    });
  }

  // 5. Weekends against weekdays, per day so a two-day weekend is judged fairly.
  const weekendRows = spend.filter((t) => dow(t.date) === 0 || dow(t.date) === 6);
  const weekdayRows = spend.filter((t) => dow(t.date) !== 0 && dow(t.date) !== 6);
  const weDays = new Set(weekendRows.map((t) => day(t.date))).size;
  const wdDays = new Set(weekdayRows.map((t) => day(t.date))).size;
  if (weDays >= 4 && wdDays >= 8 && sum(weekendRows) / weDays > sum(weekdayRows) / wdDays * 1.1) {
    const perWe = sum(weekendRows) / weDays, perWd = sum(weekdayRows) / wdDays;
    add({
      id: 'weekend-spikes', kind: 'rhythm',
      data: { perWeekendDay: round(perWe), perWeekday: round(perWd), percent: pct(perWe - perWd, perWd) },
      lines: { gentle: 'Weekends cost more than weekdays.', roast: 'Your wallet has a weekend job.' },
    });
  }

  // 6. The month that got away, against the average month.
  const months = byMonth(spend);
  if (months.size >= 3) {
    const entries = [...months.entries()].sort((a, b) => b[1] - a[1]);
    const avg = [...months.values()].reduce((a, b) => a + b, 0) / months.size;
    const [topKey, topVal] = entries[0];
    const [lowKey] = entries[entries.length - 1];
    add({
      id: 'wildest-month', kind: 'month',
      data: { month: MONTHS[+topKey.slice(5) - 1], total: round(topVal), percentAboveAverage: pct(topVal - avg, avg) },
      lines: { gentle: `${MONTHS[+topKey.slice(5) - 1]} was your biggest month.`, roast: `${MONTHS[+topKey.slice(5) - 1]} was a movie.` },
    });
    add({
      share: shareOf('MOST DISCIPLINED', MONTHS[+lowKey.slice(5) - 1], 'My steadiest month.'),
      id: 'most-disciplined', kind: 'month',
      data: { month: MONTHS[+lowKey.slice(5) - 1], total: round(months.get(lowKey)) },
      lines: { gentle: `${MONTHS[+lowKey.slice(5) - 1]} was your steadiest month.`, roast: 'See? You can. You just chose chaos the other months.' },
    });
  }

  // 7. The person money went to most. The name never leaves the screen: the share version says
  //    "your number one person" (Round 17 card review).
  // Only rows that carry a real counterparty count. Falling back to the narration gives cards that
  // say "Transfer" is your number one person, which is worse than no card at all.
  const people = byKey(inYear.filter((t) => t.type === 'expense' && t.category === 'Sent to people' && t.counterparty), (t) => t.counterparty);
  if (people.length) {
    const [who, v] = people[0];
    add({
      share: shareOf('MOST FREQUENT TRANSFER', 'Your number one person', 'They know themselves.'),
      id: 'number-one-person', kind: 'person',
      data: { name: firstName(who), shareLabel: 'Your number one person', total: round(v.total), count: v.count },
      lines: { gentle: `You sent the most to ${firstName(who)}.`, roast: 'The love is real. Send them a thank you card.' },
    });
  }

  // 8. The merchant visited most, counted by how often rather than how much.
  const merchants = byKey(spend, (t) => {
    const name = merchantGroupLabel ? (merchantGroupLabel(merchantGroupKey(t.description || '')) || cardName(t.description)) : cardName(t.description);
    return name && !GENERIC.test(name) && name.length >= 3 ? name.slice(0, 40) : '';
  }).sort((a, b) => b[1].count - a[1].count);
  if (merchants.length && merchants[0][1].count >= 5) {
    const [name, v] = merchants[0];
    add({
      share: shareOf('RIDE OR DIE', name, `${v.count} times this year.`),
      id: 'ride-or-die', kind: 'merchant',
      data: { name, visits: v.count, total: round(v.total) },
      lines: { gentle: `${v.count} visits. Your most regular spend.`, roast: 'Loyalty like this is rare.' },
    });
  }

  // 9. What was actually kept. savings_out less savings_back, which is the money that left for a
  //    savings app and stayed there, not a balance we would be guessing at.
  const saved = sum(inYear.filter((t) => t.type === 'savings_out')) - sum(inYear.filter((t) => t.type === 'savings_back'));
  if (saved > 0) {
    const perMonth = byMonth(inYear.filter((t) => t.type === 'savings_out'));
    const best = [...perMonth.entries()].sort((a, b) => b[1] - a[1])[0];
    add({
      id: 'total-saved', kind: 'savings',
      data: {
        total: round(saved), bestMonth: best ? MONTHS[+best[0].slice(5) - 1] : null,
        monthsSaved: perMonth.size, monthsSeen, shareOfIncome: pct(saved, inTotal),
      },
      lines: { gentle: 'You actually kept some money.', roast: 'You actually kept some money. Character development.' },
    });
  }

  // 10. Next year, from this year. Three realistic cuts of a tenth each on the biggest categories,
  //     projected over twelve months. Never rounded up, never a promise.
  if (cats.length >= 3 && monthsSeen >= 3) {
    const cuts = cats.slice(0, 3).map(([c, v]) => ({
      category: c, cut: 10, saves: Math.floor((v.total / monthsSeen) * 12 * 0.1),
    }));
    add({
      id: 'next-year', kind: 'prediction',
      data: { cuts, total: cuts.reduce((s, c) => s + c.saves, 0), basis: `${monthsSeen} months of your own records, cut by a tenth each` },
      lines: { gentle: 'Here is how next year could go.', roast: 'Here is how next year goes.' },
    });
  }

  // 11. A card for each category the person actually spends in, which is what the owner's category
  //     designs ask for: the share of spending on one variant, the year total and a monthly average
  //     on the other. A category with too little behind it is left out rather than padded.
  const CATEGORY_MIN_SHARE = 3;      // percent of everything spent
  const CATEGORY_MIN_ROWS = 3;
  for (const [name, v] of cats.slice(0, 8)) {
    const share = pct(v.total, spentTotal);
    if (v.count < CATEGORY_MIN_ROWS || !share || share < CATEGORY_MIN_SHARE) continue;
    add({
      share: shareOf(name.toUpperCase(), `${share}% of my spending`, `My ${name.toLowerCase()} year.`),
      id: `category-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, kind: 'category-card',
      data: {
        category: name, share, total: round(v.total), count: v.count,
        perMonth: monthsSeen ? round(v.total / monthsSeen) : null,
      },
      lines: {
        gentle: `${name} took ${share}% of what you spent.`,
        roast: `${name}. ${share}% of your year, gone.`,
      },
    });
  }

  // 12. The green flag: the category the person held steadiest, measured as the longest run of
  //     months at or below that category's own median month. Their own record, not a target
  //     somebody set for them, because a visitor has no budgets for us to judge them against.
  let steady = null;
  for (const [name] of cats.slice(0, 6)) {
    const perMonth = byMonth(spend.filter((t) => t.category === name));
    if (perMonth.size < 3) continue;
    const keys = [...perMonth.keys()].sort();
    const values = [...perMonth.values()].sort((a, b) => a - b);
    const median = values[Math.floor(values.length / 2)];
    let run = 0, best = 0;
    for (const k of keys) { if (perMonth.get(k) <= median) { run += 1; best = Math.max(best, run); } else run = 0; }
    if (best >= 3 && (!steady || best > steady.months)) steady = { category: name, months: best };
  }
  if (steady) {
    add({
      share: shareOf('GREEN FLAG', steady.category, `${steady.months} steady months in a row.`),
      id: 'consistency', kind: 'flag',
      data: { category: steady.category, months: steady.months },
      lines: {
        gentle: `You held ${steady.category} steady ${steady.months} months in a row.`,
        roast: `${steady.months} steady months on ${steady.category}. We love character development.`,
      },
    });
  }

  // 13. The year on one card, built from the cards that were actually earned. A line it has no card
  //     for is left out, so the summary can never say something the story did not.
  const pick = (id) => cards.find((c) => c.id === id);
  const summary = {
    topCategory: pick('top-category') ? pick('top-category').data.category : null,
    biggestOpp: pick('biggest-opp') ? round(pick('biggest-opp').data.total) : null,
    saved: pick('total-saved') ? pick('total-saved').data.total : null,
    rideOrDie: pick('ride-or-die') ? pick('ride-or-die').data.name : null,
    redFlag: pick('payday-lift') ? `Payday confidence, up ${pick('payday-lift').data.percent}%` : null,
    greenFlag: steady ? `${steady.months} steady months on ${steady.category}` : null,
    wildestMonth: pick('wildest-month') ? pick('wildest-month').data.month : null,
  };
  if (Object.values(summary).filter(Boolean).length >= 3) {
    add({
      id: 'summary', kind: 'summary', data: summary,
      lines: { gentle: 'Your year on one card.', roast: 'Your year, in one card. No hiding.' },
    });
  }


  return {
    year,
    cards,
    counts: { transactions: inYear.length, spending: spend.length, income: income.length, months: monthsSeen, days: daysSeen },
  };
}

module.exports = { yearWrapped, MONTHS };
