'use strict';
// Insights that sit on Home, Money, Plan and a transaction's detail (Round 5, 10).
// Every number comes from the user's own rows with plain arithmetic here; nothing is
// calculated by an AI. Text is a template over those numbers. An insight is left out
// (never guessed) when the period has too little data, and a "Transfer" category or
// any move between the user's own accounts is never talked about.
// Percentages and counts only, so the lines are safe with Hide amounts on.

const { deriveCategoryKey, merchantGroupKey, merchantGroupLabel } = require('./merchantKey');
const { shouldShowOtherReadCard, otherReadCardCopy } = require('./categoryOps');

const DAY = 86400000;
const LAGOS = 3600000; // WAT is UTC+1, no DST
const lagosDay = (t) => new Date(new Date(t).getTime() + LAGOS).toISOString().slice(0, 10);
const lagosMonth = (t) => lagosDay(t).slice(0, 7);
const weekday = (t) => new Date(new Date(t).getTime() + LAGOS).getUTCDay(); // 0 Sun

const MIN_MONTH_TXNS = 8;      // fewer expenses than this and the month is too thin to talk about
const MIN_WEEK_TXNS = 3;       // per week, for a week-on-week comparison
// Savings sits here with Transfer: money a person moved to their own savings is not spending,
// and lib/insightCompare has always left it out. Home used to count it and the Insights tab did
// not, so the two screens described the same week differently.
const SKIP_CATEGORIES = new Set(['Transfer', 'Sent to people', 'Other', 'Savings']);
// A week-on-week category change has to be worth naira, not just a big percentage on a tiny
// base: bank charges going from 138 to 732 is 429% and tells nobody anything, while it used to
// beat a real category that moved twenty thousand. The winner is now the biggest naira swing
// among the categories that also moved at least this much and at least 10%.
const MIN_CHANGE_NAIRA = 1000;

const spend = (txns) => txns.filter((t) => t.type === 'expense' && !SKIP_CATEGORIES.has(t.category));
// Same as spend(), but keeps Other: 5.1 rule 6's card is about Other's own share of
// everything spent, which has to include Other in the total to mean anything.
const spendWithOther = (txns) => txns.filter((t) => t.type === 'expense' && t.category !== 'Transfer' && t.category !== 'Sent to people');
const abs = (t) => Math.abs(t.amount);
const sum = (rows) => rows.reduce((s, t) => s + abs(t), 0);
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
const lower = (c) => (c ? c.charAt(0).toLowerCase() + c.slice(1) : c);
const upper = (c) => (c ? c.charAt(0).toUpperCase() + c.slice(1) : c);

function byCategory(rows) {
  const m = new Map();
  rows.forEach((t) => m.set(t.category || 'Other', (m.get(t.category || 'Other') || 0) + abs(t)));
  return m;
}

function merchantName(description) {
  const key = deriveCategoryKey(description || '');
  if (!key || key.length < 3) return '';
  return key.replace(/^(term|alert|pos|pur)\s+/, '').split(' ').map(upper).join(' ');
}

const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10 < 4 ? n % 10 : 0]}`;

// Week windows in Lagos days: this = the 7 days ending today, prior = the 7 before.
function weekWindows(now) {
  const end = lagosDay(now);
  const startThis = lagosDay(new Date(now).getTime() - 6 * DAY);
  const startPrior = lagosDay(new Date(now).getTime() - 13 * DAY);
  return { end, startThis, startPrior };
}

function weekComparison(txns, now, { excludeTopFromChange = false } = {}) {
  const { end, startThis, startPrior } = weekWindows(now);
  const rows = spend(txns);
  const thisW = rows.filter((t) => { const d = lagosDay(t.date); return d >= startThis && d <= end; });
  const priorW = rows.filter((t) => { const d = lagosDay(t.date); return d >= startPrior && d < startThis; });
  if (thisW.length < MIN_WEEK_TXNS || priorW.length < MIN_WEEK_TXNS) return null;
  const a = byCategory(thisW), b = byCategory(priorW);
  const total = sum(thisW);
  const top = [...a.entries()].sort((x, y) => y[1] - x[1])[0];
  let change = null;
  for (const [cat, now$] of a) {
    if (excludeTopFromChange && top && cat === top[0]) continue;
    const before = b.get(cat) || 0;
    if (before <= 0 || now$ <= 0) continue;
    const delta = Math.round(((now$ - before) / before) * 100);
    const moved = Math.abs(now$ - before);
    if (Math.abs(delta) >= 10 && moved >= MIN_CHANGE_NAIRA && (!change || moved > change.moved)) change = { cat, delta, moved };
  }
  return { top: top ? { cat: top[0], share: pct(top[1], total) } : null, change };
}

// "Your week in money: Food took 38%, transport is down 12%." (Sunday push) or null.
function weeklyLine(txns, now) {
  const w = weekComparison(txns, now, { excludeTopFromChange: true });
  if (!w || !w.top) return null;
  const parts = [`${w.top.cat} took ${w.top.share}%`];
  if (w.change && w.change.cat !== w.top.cat) parts.push(`${lower(w.change.cat)} is ${w.change.delta < 0 ? 'down' : 'up'} ${Math.abs(w.change.delta)}%`);
  return `Your week in money: ${parts.join(', ')}.`;
}

function weekendLine(monthRows) {
  const wk = (t) => { const d = weekday(t.date); return d === 0 || d === 6; };
  const end = monthRows.filter(wk), mid = monthRows.filter((t) => !wk(t));
  if (end.length < 3 || mid.length < 3) return null;
  const days = new Set(monthRows.map((t) => lagosDay(t.date)));
  let we = 0, wd = 0;
  days.forEach((d) => { const g = new Date(`${d}T12:00:00Z`).getUTCDay(); if (g === 0 || g === 6) we += 1; else wd += 1; });
  if (we < 2 || wd < 4) return null;
  const perWe = sum(end) / we, perWd = sum(mid) / wd;
  if (perWe >= perWd * 1.25) return 'You spent more on weekends this month.';
  if (perWd >= perWe * 1.25) return 'You spent more on weekdays than weekends this month.';
  return null;
}

// Up to 4 insights, best first. now defaults to the present. `otherReadCardLastShownMonth`
// is 5.1 rule 6's "already shown this month" guard (categoryOps.shouldShowOtherReadCard) -
// pure in, pure out: this never writes the guard back, the caller does that once it has
// actually decided to serve this feed to the user (same "decide, then persist" split
// every other once-a-month nudge in this codebase already uses).
function buildFeed(txns, now = new Date(), { otherReadCardLastShownMonth = null } = {}) {
  const month = lagosMonth(now);
  const monthRows = spend(txns).filter((t) => lagosMonth(t.date) === month);
  if (monthRows.length < MIN_MONTH_TXNS) return [];
  const out = [];
  const total = sum(monthRows);
  const cats = [...byCategory(monthRows).entries()].sort((a, b) => b[1] - a[1]);
  if (cats[0]) out.push({ id: 'top-category', kind: 'category', route: '/insights', text: `${cats[0][0]} is ${pct(cats[0][1], total)}% of what you spent this month.` });

  // 5.1 rule 6: "Other is eating your month" - against the true total (Other included),
  // not `total` above (which excludes Other, same as every other category line here).
  const monthAll = spendWithOther(txns).filter((t) => lagosMonth(t.date) === month);
  const totalAll = sum(monthAll);
  const otherAmt = sum(monthAll.filter((t) => t.category === 'Other'));
  const otherShare = totalAll > 0 ? otherAmt / totalAll : 0;
  if (shouldShowOtherReadCard({ otherShare, monthKey: month, lastShownMonthKey: otherReadCardLastShownMonth })) {
    out.push({ id: 'other-catchall', kind: 'other', route: '/insights', text: otherReadCardCopy(otherAmt) });
  }

  const w = weekComparison(txns, now);
  if (w && w.change) out.push({ id: 'week-change', kind: 'week', route: '/insights', text: `${w.change.cat} is ${w.change.delta < 0 ? 'down' : 'up'} ${Math.abs(w.change.delta)}% on last week.` });

  const we = weekendLine(monthRows);
  if (we) out.push({ id: 'weekend', kind: 'weekend', route: '/insights', text: we });

  const counts = new Map();
  monthRows.forEach((t) => { const n = merchantName(t.description); if (n) counts.set(n, (counts.get(n) || 0) + 1); });
  const rep = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (rep && rep[1] >= 3) out.push({ id: 'repeat-merchant', kind: 'merchant', route: '/insights', text: `${rep[1]} visits to ${rep[0]} this month.` });

  return out.slice(0, 4);
}

// One line under the Money totals.
function moneyLine(txns, now = new Date()) {
  const f = buildFeed(txns, now);
  return (f.find((i) => i.kind === 'weekend') || f.find((i) => i.kind === 'week') || f[0] || null);
}

// Plan: one forecast sentence from the month's pace (plain arithmetic).
function forecastLine(txns, now = new Date()) {
  const month = lagosMonth(now);
  const rows = spend(txns).filter((t) => lagosMonth(t.date) === month);
  const day = +lagosDay(now).slice(8, 10);
  if (rows.length < MIN_MONTH_TXNS || day < 5) return null;
  const y = +month.slice(0, 4), m = +month.slice(5, 7);
  const dim = new Date(y, m, 0).getDate();
  const prevKey = lagosMonth(new Date(Date.UTC(y, m - 2, 15)));
  const prev = sum(spend(txns).filter((t) => lagosMonth(t.date) === prevKey));
  const projected = (sum(rows) / day) * dim;
  if (prev < 1) return null;
  const delta = Math.round(((projected - prev) / prev) * 100);
  if (Math.abs(delta) < 5) return 'At this pace you will spend about the same as last month.';
  return `At this pace you will spend about ${Math.abs(delta)}% ${delta > 0 ? 'more' : 'less'} than last month.`;
}

// Detail: "Your 4th Chicken Republic this month" for an expense seen at least twice.
// Round 13 Part D: rows are grouped by merchantGroupKey (the catalogue brand, else the
// categoriser's own key), so "NETFLIX.COM LAGOS NG" and "N FLX" are one merchant.
function contextLine(txn, monthTxns) {
  if (!txn || txn.type !== 'expense' || SKIP_CATEGORIES.has(txn.category)) return null;
  const key = merchantGroupKey(txn.description);
  const name = merchantGroupLabel(txn.description);
  if (!key || !name) return null;
  const same = monthTxns
    .filter((t) => t.type === 'expense' && !SKIP_CATEGORIES.has(t.category) && merchantGroupKey(t.description) === key && lagosMonth(t.date) === lagosMonth(txn.date))
    .sort((a, b) => new Date(a.date) - new Date(b.date) || String(a._id).localeCompare(String(b._id)));
  const idx = same.findIndex((t) => String(t._id) === String(txn._id));
  if (same.length < 2 || idx < 1) return null;
  return `${upper(ordinal(idx + 1))} time this month at ${name}.`;
}

module.exports = { buildFeed, moneyLine, weeklyLine, forecastLine, contextLine, merchantName };
