'use strict';
// Comparisons for the Insights tab and the scheduled insights (Round 13 Part C, I18).
// Every comparison is the user's own money against the user's own history: this period
// against the last one, this month against their 3-month average, weekdays against
// weekends. There is no input here that could hold another user's data, and there is
// no code path that would use it: a comparison with other people is not offered, ever.
//
// Plain arithmetic over the rows the server hands in. A comparison is left out (null)
// when either side is too thin to mean anything, never guessed. Text carries
// percentages only, so it is safe on a lock screen and with Hide amounts on; the raw
// numbers are returned alongside so the app can draw them through its amount component.

const DAY = 86400000;
const LAGOS = 3600000;
const lagosDay = (t) => new Date(new Date(t).getTime() + LAGOS).toISOString().slice(0, 10);
const lagosMonth = (t) => lagosDay(t).slice(0, 7);
const dow = (day) => new Date(`${day}T12:00:00Z`).getUTCDay(); // 0 Sunday

const MIN_SIDE_TXNS = 6;            // each side of a comparison needs at least this many expenses
const MIN_DAYS = 3;
const NOT_SPENDING = new Set(['Transfer', 'Savings']);   // own-money moves are not spending
const spend = (txns) => (txns || []).filter((t) => t.type === 'expense' && !NOT_SPENDING.has(t.category));
const amt = (t) => Math.abs(Number(t.amount) || 0);
const sum = (rows) => rows.reduce((s, t) => s + amt(t), 0);
const pctChange = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

function sentence(pct, a, b) {
  if (pct === null) return null;
  if (Math.abs(pct) < 5) return `${a} about the same as ${b}.`;
  return `${a} ${Math.abs(pct)}% ${pct > 0 ? 'higher' : 'lower'} than ${b}.`;
}

function shiftMonth(key, delta) {
  const y = +key.slice(0, 4), m = +key.slice(5, 7);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}
const daysInMonth = (key) => new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7), 0)).getUTCDate();

// This week (the last 7 days) against the 7 before, or this month so far against the
// same stretch of last month (day 1 to today's date), so a part month is never judged
// against a whole one.
function periodVsLast(txns, now, window = 'month') {
  const rows = spend(txns);
  const today = lagosDay(now);
  let cur, prev, label;
  if (window === 'week') {
    const startThis = lagosDay(new Date(now).getTime() - 6 * DAY);
    const startPrior = lagosDay(new Date(now).getTime() - 13 * DAY);
    cur = rows.filter((t) => { const d = lagosDay(t.date); return d >= startThis && d <= today; });
    prev = rows.filter((t) => { const d = lagosDay(t.date); return d >= startPrior && d < startThis; });
    label = ['This week', 'last week'];
  } else {
    const month = lagosMonth(now), pm = shiftMonth(month, -1), dom = +today.slice(8, 10);
    const cutoff = Math.min(dom, daysInMonth(pm));
    cur = rows.filter((t) => lagosMonth(t.date) === month);
    prev = rows.filter((t) => lagosMonth(t.date) === pm && +lagosDay(t.date).slice(8, 10) <= cutoff);
    label = ['This month so far', 'the same days last month'];
  }
  if (cur.length < MIN_SIDE_TXNS || prev.length < MIN_SIDE_TXNS) return null;
  const a = sum(cur), b = sum(prev), pct = pctChange(a, b);
  return { id: 'vs-last', kind: 'compare', window, current: Math.round(a), previous: Math.round(b), pct, text: sentence(pct, `${label[0]} your spending is`, label[1]) };
}

// This month's average day against the average day of the 3 full months before it.
// Per day, so the part month is fair.
function vsThreeMonthAverage(txns, now) {
  const rows = spend(txns);
  const month = lagosMonth(now), dom = +lagosDay(now).slice(8, 10);
  const cur = rows.filter((t) => lagosMonth(t.date) === month);
  const priorKeys = [1, 2, 3].map((n) => shiftMonth(month, -n));
  const prior = rows.filter((t) => priorKeys.includes(lagosMonth(t.date)));
  if (cur.length < MIN_SIDE_TXNS || prior.length < MIN_SIDE_TXNS * 2 || dom < MIN_DAYS) return null;
  // Only months that actually have data count towards the average, so a user in their
  // second month is compared with one month, not with two empty ones.
  const live = priorKeys.filter((k) => prior.some((t) => lagosMonth(t.date) === k));
  if (!live.length) return null;
  const priorDays = live.reduce((s, k) => s + daysInMonth(k), 0);
  const perDayNow = sum(cur) / dom, perDayAvg = sum(prior) / priorDays;
  const pct = pctChange(perDayNow, perDayAvg);
  return { id: 'vs-3m', kind: 'compare', window: 'month', months: live.length, current: Math.round(perDayNow), previous: Math.round(perDayAvg), pct, perDay: true,
    text: sentence(pct, 'Your average day this month is', live.length === 3 ? 'your 3-month average' : 'your recent average') };
}

// Weekends (Saturday and Sunday) against weekdays over the last 28 days, per day.
function weekdayVsWeekend(txns, now) {
  const today = lagosDay(now), start = lagosDay(new Date(now).getTime() - 27 * DAY);
  const rows = spend(txns).filter((t) => { const d = lagosDay(t.date); return d >= start && d <= today; });
  let we = 0, wd = 0;
  for (let i = 0; i < 28; i++) { const g = dow(lagosDay(new Date(now).getTime() - i * DAY)); if (g === 0 || g === 6) we += 1; else wd += 1; }
  const isWe = (t) => { const g = dow(lagosDay(t.date)); return g === 0 || g === 6; };
  const endRows = rows.filter(isWe), midRows = rows.filter((t) => !isWe(t));
  if (endRows.length < MIN_SIDE_TXNS || midRows.length < MIN_SIDE_TXNS) return null;
  const perWe = sum(endRows) / we, perWd = sum(midRows) / wd;
  const pct = pctChange(perWe, perWd);
  return { id: 'weekend-vs-weekday', kind: 'compare', window: 'month', current: Math.round(perWe), previous: Math.round(perWd), pct, perDay: true,
    text: sentence(pct, 'Your weekend days are', 'your weekdays') };
}

// Everything that can be said, for the Insights tab. Order: the period first.
function allComparisons(txns, now = new Date(), window = 'month') {
  return [periodVsLast(txns, now, window), window === 'week' ? null : vsThreeMonthAverage(txns, now), weekdayVsWeekend(txns, now)].filter(Boolean);
}

module.exports = { periodVsLast, vsThreeMonthAverage, weekdayVsWeekend, allComparisons, spend, MIN_SIDE_TXNS };
