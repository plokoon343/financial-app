'use strict';
// Insights on a schedule (Round 13 Part C). Pure: the server hands in one person's rows
// and the clock, this says which scheduled insights exist for them right now, what they
// say, and which single one (if any) may be pushed.
//
// HOW IT RUNS, and what is promised (the honest version, because there is still no
// reliable external cron):
//
//   1. ON DEMAND is the guarantee. Every item below is "open" for a window that starts at
//      its slot (Sunday 6 pm, the 1st at 9 am, ...) and lasts for days. When the app asks
//      (GET /api/insights/calendar) the server works out from the clock which items are
//      open and builds them from the user's own rows. Nothing here depends on a job
//      having run. A missed scheduler costs the push, never the insight.
//   2. THE PUSH is a bonus on top, sent by the hourly job (an external cron if one is set
//      up, else the in-process hourly stopgap while the server is awake). A push may go
//      from the slot hour until 10 pm on that day only, and only on the first run inside
//      that window, so "6 pm" means "the first run from 6 pm", not to the minute. If no
//      run lands in the window the push is simply not sent; the card is still there.
//   3. ONE PUSH A DAY is not enforced here. Every push claims the app-wide PushDay ledger
//      (lib/pushLedger) first, the same one the first-month journey and the nudge engine
//      use. Quiet hours reuse journey.inQuiet, so the floor (10 pm to 8 am) and the
//      person's own window are the same everywhere. This file adds no second limiter.
//
// Rules this file enforces on every message (validateItem): no emoji, no dashes used as
// punctuation, no naira amounts in push text (so Hide amounts holds on the lock screen),
// no word "Transfer", and no bad news without a next step. An item that fails is dropped,
// never sent.

const nudges = require('./nudges');
const journey = require('./journey');
const insightFeed = require('./insightFeed');
const compare = require('./insightCompare');
const homeSummary = require('./homeSummary');

const H = 3600000;
const DAY = 86400000;
const PUSH_UNTIL_HOUR = 22;          // the quiet floor starts here; no scheduled push after it

// Highest first: when two are due the same day, the earlier one in this list is pushed and
// the others wait on the card.
const PRIORITY = ['payday', 'monthly', 'midmonth', 'weekly', 'goodday', 'daily'];

const SPEC = {
  daily:    { label: 'Daily line',        when: 'Every day at 8 pm',            hour: 20, openHours: 16,  optIn: true,  trigger: 'clock' },
  weekly:   { label: 'Weekly recap',      when: 'Sunday at 6 pm',               hour: 18, openHours: 96,  optIn: false, trigger: 'clock' },
  monthly:  { label: 'Monthly recap',     when: 'The 1st at 9 am',              hour: 9,  openHours: 168, optIn: false, trigger: 'clock' },
  midmonth: { label: 'Mid-month check',   when: 'The 15th at 12 pm',            hour: 12, openHours: 72,  optIn: false, trigger: 'clock' },
  payday:   { label: 'Payday read',       when: 'When a salary credit lands',   hour: 8,  openHours: 72,  optIn: false, trigger: 'event' },
  goodday:  { label: 'Good-day note',     when: 'After 5 pm on a strong day',   hour: 17, openHours: 17,  optIn: false, trigger: 'event' },
};
const CALENDAR_TYPES = Object.keys(SPEC);
// Insight kinds that can get "Useful" / "Not for me": the scheduled ones, the feed's, comparisons.
const FEED_KINDS = ['category', 'other', 'week', 'weekend', 'merchant'];
const FEEDBACK_TYPES = [...CALENDAR_TYPES, ...FEED_KINDS, 'compare'];
const STRIKES = 2;                   // "Not for me" this many times and the type is hidden

// ── clock helpers (Lagos is UTC+1 all year) ─────────────────────────────────
const wall = (ms) => new Date(ms + H);
const wallToMs = (y, mo, d, h) => Date.UTC(y, mo, d, h) - H;
const dayKey = (ms) => wall(ms).toISOString().slice(0, 10);
const monthKey = (ms) => wall(ms).toISOString().slice(0, 7);
const prevMonthKey = (key) => new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (key) => MONTH_NAMES[+key.slice(5, 7) - 1];
const abs = (n) => Math.abs(Number(n) || 0);
const idOf = (t) => String(t._id || t.id || '');

// The most recent moment this item's slot started, as a real UTC ms.
function slotStart(type, now) {
  const n = now.getTime();
  const w = wall(n), y = w.getUTCFullYear(), mo = w.getUTCMonth(), d = w.getUTCDate();
  const hour = SPEC[type].hour;
  let s;
  if (type === 'weekly') { s = wallToMs(y, mo, d - w.getUTCDay(), hour); if (s > n) s -= 7 * DAY; }
  else if (type === 'monthly') { s = wallToMs(y, mo, 1, hour); if (s > n) s = wallToMs(y, mo - 1, 1, hour); }
  else if (type === 'midmonth') { s = wallToMs(y, mo, 15, hour); if (s > n) s = wallToMs(y, mo - 1, 15, hour); }
  else { s = wallToMs(y, mo, d, hour); if (s > n) s -= DAY; }   // daily, goodday
  return s;
}

// Is this clock item's card showing at `now`? (event items are decided by their data)
const isOpen = (type, now) => now.getTime() - slotStart(type, now) < SPEC[type].openHours * H;
// Is `now` inside the one window in which a push for it may go?
function inPushWindow(type, now) {
  const s = slotStart(type, now), span = (PUSH_UNTIL_HOUR - SPEC[type].hour) * H;
  return now.getTime() - s < span;
}

// ── feedback (I19) ──────────────────────────────────────────────────────────
// feedback: { [type]: { useful: n, notForMe: n } }
const isHidden = (feedback, type) => ((feedback && feedback[type] && feedback[type].notForMe) || 0) >= STRIKES;
const hiddenTypes = (feedback) => FEEDBACK_TYPES.filter((t) => isHidden(feedback, t));
function applyFeedback(feedback, type, verdict) {
  if (!FEEDBACK_TYPES.includes(type) || !['useful', 'not_for_me'].includes(verdict)) return null;
  const cur = (feedback && feedback[type]) || {};
  return { ...(feedback || {}), [type]: { useful: (cur.useful || 0) + (verdict === 'useful' ? 1 : 0), notForMe: (cur.notForMe || 0) + (verdict === 'not_for_me' ? 1 : 0) } };
}

// ── copy rules ──────────────────────────────────────────────────────────────
const AMOUNT = /[₦]|\bNGN\b|\bN\s?\d|\d{1,3}(,\d{3})+/;
const FORBIDDEN_WORD = /\btransfer/i;
function validateItem(it) {
  if (!it || !it.title || !it.body) return false;
  const texts = [it.title, it.body, it.nextStep || ''];
  if (!texts.every((t) => journey.copyOk(t))) return false;
  if (texts.some((t) => AMOUNT.test(t) || FORBIDDEN_WORD.test(t))) return false;
  if (it.tone === 'bad' && !(it.nextStep && it.route)) return false;      // bad news always comes with a next step
  return true;
}

// ── detection helpers ───────────────────────────────────────────────────────
const PAYDAY_WORDS = /\b(salary|sal\b|payroll|allowance|stipend|nysc|wages?)\b/i;
const SALARY_CATS = new Set(['Salary', 'Allowance']);
const NOT_EARNINGS = new Set(['Salary', 'Allowance', 'Refund', 'Investment', 'OWealth Interest', 'Gift', 'Transfer', 'Savings']);

// A credit that matches this person's salary pattern: it is categorised Salary or
// Allowance, says so in its description, or looks like the same pay as earlier months
// (within 15% of the amount, within 4 days of the same day of the month, in at least two
// different earlier months).
function findSalaryCredit(txns, now, windowMs = 3 * DAY) {
  const credits = (txns || []).filter((t) => t.type === 'income' && abs(t.amount) > 0);
  const recent = credits.filter((t) => { const age = now.getTime() - new Date(t.date).getTime(); return age >= 0 && age <= windowMs; })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const older = credits.filter((t) => now.getTime() - new Date(t.date).getTime() > windowMs);
  const dom = (t) => +dayKey(new Date(t.date).getTime()).slice(8, 10);
  const mon = (t) => monthKey(new Date(t.date).getTime());
  return recent.find((c) => {
    if (SALARY_CATS.has(c.category) || PAYDAY_WORDS.test(c.description || '')) return true;
    const months = new Set(older.filter((o) => abs(Math.abs(o.amount) - abs(c.amount)) <= abs(c.amount) * 0.15 && Math.abs(dom(o) - dom(c)) <= 4 && mon(o) !== mon(c)).map(mon));
    return months.size >= 2;
  }) || null;
}

// Business and daily earners: said so in onboarding, or credits that are not pay arrive
// on at least 6 different days of the last 30.
function isDailyEarner(txns, user, now) {
  if (user && user.incomeProfile === 'hustling') return true;
  const since = dayKey(now.getTime() - 29 * DAY);
  const days = new Set((txns || []).filter((t) => t.type === 'income' && !NOT_EARNINGS.has(t.category) && dayKey(new Date(t.date).getTime()) >= since).map((t) => dayKey(new Date(t.date).getTime())));
  return days.size >= 6;
}

// Bills and subscriptions due in the next 30 days (the span a salary has to cover).
function billsNext30(now, bills = [], subs = []) {
  const end = now.getTime() + 30 * DAY;
  const inSpan = (d) => { const t = new Date(d).getTime(); return t >= now.getTime() - DAY && t <= end; };
  let total = 0;
  for (const b of bills) if (b && b.status !== 'paused' && b.amount > 0 && b.nextDue && inSpan(b.nextDue)) total += b.amount;
  for (const s of subs) if (s && s.status === 'active' && s.cost > 0 && s.nextPayment && inSpan(s.nextPayment)) total += s.cost;
  return Math.round(total);
}

// The payday split, worked out by rules: bills that are known first, then a savings
// suggestion of 10% of the salary (to the nearest 500), then what is left to spend.
// Savings is cut to nothing, never forced, when bills already take most of the pay.
function payPlan(salary, billsDue) {
  const pay = Math.round(abs(salary));
  const bills = Math.min(pay, Math.max(0, Math.round(billsDue)));
  let savings = Math.round((pay * 0.1) / 500) * 500;
  if (pay - bills - savings < pay * 0.25) savings = 0;        // never squeeze spending to find savings
  const spending = Math.max(0, pay - bills - savings);
  const tight = pay > 0 && spending < pay * 0.25;
  return { salary: pay, bills, savings, spending, daily: Math.round(spending / 30 / 50) * 50, tight, days: 30 };
}

// ── the items ───────────────────────────────────────────────────────────────
const item = (type, key, o) => ({ id: `${type}:${key}`, type, kind: type, periodKey: key, nextStep: '', tone: 'neutral', data: null, ...o, text: o.body });

function buildWeekly({ txns, now }) {
  const asOf = new Date(slotStart('weekly', now));
  const line = insightFeed.weeklyLine(txns, asOf);
  if (!line) return null;
  const cmp = compare.periodVsLast(txns, asOf, 'week');
  const up = cmp && cmp.pct !== null && cmp.pct >= 25;
  const body = line.replace(/^Your week in money:\s*/, '');
  return item('weekly', dayKey(asOf.getTime()), {
    title: 'Your week in money',
    body: up ? `${body} You spent ${cmp.pct}% more than the week before. Tap to see where it moved.` : body,
    tone: up ? 'bad' : cmp && cmp.pct !== null && cmp.pct <= -5 ? 'good' : 'neutral',
    nextStep: up ? 'See where it moved' : '', route: '/insights',
    data: cmp ? { pct: cmp.pct } : null,
  });
}

function buildMonthly({ txns, now }) {
  const start = slotStart('monthly', now);
  const done = prevMonthKey(monthKey(start));
  const rows = compare.spend(txns).filter((t) => monthKey(new Date(t.date).getTime()) === done);
  if (rows.length < 8) return null;
  const before = prevMonthKey(done);
  const prior = compare.spend(txns).filter((t) => monthKey(new Date(t.date).getTime()) === before);
  const total = rows.reduce((s, t) => s + abs(t.amount), 0), priorTotal = prior.reduce((s, t) => s + abs(t.amount), 0);
  const pct = prior.length >= compare.MIN_SIDE_TXNS && priorTotal > 0 ? Math.round(((total - priorTotal) / priorTotal) * 100) : null;
  const nextName = monthName(monthKey(start));
  let body = `${monthName(done)} is done. Your month recap is ready.`, tone = 'neutral', nextStep = '';
  if (pct !== null && Math.abs(pct) >= 5) {
    body = `${monthName(done)} is done. You spent ${Math.abs(pct)}% ${pct > 0 ? 'more' : 'less'} than ${monthName(before)}.`;
    if (pct >= 10) { tone = 'bad'; nextStep = `Set a plan for ${nextName}`; body += ` Tap to set a plan for ${nextName}.`; }
    else if (pct < 0) tone = 'good';
  }
  return item('monthly', done, { title: `${monthName(done)} recap`, body, tone, nextStep, route: nextStep ? '/(tabs)/grow' : '/insights', data: { pct } });
}

function buildMidmonth({ txns, now, user = {}, bills = [], subs = [] }) {
  const start = slotStart('midmonth', now), asOf = new Date(start);
  const key = monthKey(start);
  const mine = compare.spend(txns).filter((t) => monthKey(new Date(t.date).getTime()) === key && new Date(t.date).getTime() <= start);
  if (mine.length < compare.MIN_SIDE_TXNS) return null;
  const spent = mine.reduce((s, t) => s + abs(t.amount), 0);
  const day = +dayKey(start).slice(8, 10);
  const dim = new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7), 0)).getUTCDate();
  const daysLeft = dim - day + 1;
  const income = Math.max(abs(user.monthlyIncome), txns.filter((t) => t.type === 'income' && monthKey(new Date(t.date).getTime()) === key && new Date(t.date).getTime() <= start).reduce((s, t) => s + abs(t.amount), 0));
  if (!(abs(user.monthlyIncome) > 0)) {
    // No stated income, so no honest "runs out" maths: only your own pace against last month's.
    const c = compare.periodVsLast(txns, asOf, 'month');
    if (!c || c.pct === null) return null;
    const up = c.pct >= 20;
    return item('midmonth', key, {
      title: 'Halfway through the month',
      body: up ? `${c.text} Tap to see what is driving it.` : c.text,
      tone: up ? 'bad' : c.pct <= -5 ? 'good' : 'neutral', nextStep: up ? 'See what is driving it' : '', route: '/insights', data: { pct: c.pct },
    });
  }
  const billsDue = homeSummary.billsDueThisMonth(homeSummary.lagosCalendarDate(asOf), bills, subs);
  const remaining = income - spent - billsDue;
  const pace = spent / day;
  if (remaining < 0) {
    return item('midmonth', key, { title: 'Halfway through the month', body: `This month's money is used up and ${daysLeft} days are left. Tap to see what can wait.`, tone: 'bad', nextStep: 'See what can wait', route: '/(tabs)/grow', data: { daysLeft } });
  }
  const runsOutIn = pace > 0 ? remaining / pace : Infinity;
  if (runsOutIn < daysLeft - 1) {
    const early = Math.ceil(daysLeft - runsOutIn);
    return item('midmonth', key, { title: 'Halfway through the month', body: `At this pace the money runs out about ${early} ${early === 1 ? 'day' : 'days'} early. Tap to see what to trim.`, tone: 'bad', nextStep: 'See what to trim', route: '/(tabs)/grow', data: { early } });
  }
  return item('midmonth', key, { title: 'Halfway through the month', body: 'You are halfway through the month and on pace. Keep it up.', tone: 'good', route: '/(tabs)/grow', data: { daysLeft } });
}

function buildDaily({ txns, now }) {
  const start = slotStart('daily', now), key = dayKey(start);
  const rows = compare.spend(txns).filter((t) => dayKey(new Date(t.date).getTime()) === key);
  if (!rows.length) return null;
  const by = new Map();
  rows.forEach((t) => by.set(t.category || 'Other', (by.get(t.category || 'Other') || 0) + abs(t.amount)));
  const top = [...by.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const n = rows.length;
  return item('daily', key, {
    title: 'Your day in money',
    body: n === 1 ? `1 spend today, in ${top}.` : `${n} spends today. ${top} took the biggest share.`,
    route: '/(tabs)/transactions', data: { count: n, category: top },
  });
}

function buildPayday({ txns, now, user = {}, bills = [], subs = [] }) {
  const c = findSalaryCredit(txns, now, 3 * DAY);
  if (!c) return null;
  const plan = payPlan(abs(c.amount), billsNext30(now, bills, subs));
  const tight = plan.tight;
  return item('payday', idOf(c) || dayKey(new Date(c.date).getTime()), {
    title: 'Salary in',
    body: tight ? 'Bills take most of it this month. Tap to see a plan that works.' : "Here's your plan for this month. Bills, savings and spending, worked out for you.",
    tone: tight ? 'bad' : 'good', nextStep: tight ? 'See a plan that works' : '', route: '/(tabs)/grow',
    data: plan, at: new Date(c.date).getTime(),
  });
}

function buildGoodDay({ txns, now, user = {} }) {
  if (!isDailyEarner(txns, user, now)) return null;
  const start = slotStart('goodday', now), today = dayKey(start);
  const earn = (t) => t.type === 'income' && !NOT_EARNINGS.has(t.category);
  const by = new Map();
  (txns || []).filter(earn).forEach((t) => { const d = dayKey(new Date(t.date).getTime()); by.set(d, (by.get(d) || 0) + abs(t.amount)); });
  const todayTotal = by.get(today) || 0;
  let prevTotal = 0, earningDays = 0;
  for (let i = 1; i <= 7; i++) { const v = by.get(dayKey(start - i * DAY)) || 0; prevTotal += v; if (v > 0) earningDays += 1; }
  const avg = prevTotal / 7;
  if (earningDays < 3 || !(avg > 0) || todayTotal < avg * 1.2) return null;
  const pct = Math.round(((todayTotal - avg) / avg) * 100);
  return item('goodday', today, { title: 'Good day for the business', body: `Sales are up ${pct}% on your 7-day average. Nice one.`, tone: 'good', route: '/insights', data: { pct } });
}

const BUILD = { payday: buildPayday, monthly: buildMonthly, midmonth: buildMidmonth, weekly: buildWeekly, goodday: buildGoodDay, daily: buildDaily };

// Every scheduled item that is open for this person right now (cards), best first.
//   ctx: { now, txns, user: { monthlyIncome, incomeProfile }, bills, subs }
//   opts: { dailyOptIn, feedback }
// Each item carries `pushable`: true while `now` is inside its one push window.
function openItems(ctx, { dailyOptIn = false, feedback = {} } = {}) {
  const now = ctx.now;
  const out = [];
  for (const type of PRIORITY) {
    if (SPEC[type].optIn && !dailyOptIn) continue;
    if (isHidden(feedback, type)) continue;
    if (SPEC[type].trigger === 'clock' && !isOpen(type, now)) continue;
    let it = null;
    try { it = BUILD[type](ctx); } catch { it = null; }
    if (!it || !validateItem(it)) continue;
    let pushable;
    if (type === 'payday') { const age = now.getTime() - (it.at || 0); const hr = nudges.lagos(now).hour; pushable = age >= 0 && age < DAY && hr >= 8 && hr < PUSH_UNTIL_HOUR; }
    else if (type === 'goodday') pushable = isOpen('goodday', now) && inPushWindow('goodday', now);
    else pushable = inPushWindow(type, now);
    out.push({ ...it, pushable });
  }
  return out;
}

// The one item that may be pushed now, or null. `pushed` is { [type]: periodKey } of what
// this person has already been pushed, so an occasion goes out once.
function pickPush(items, { now, quiet = null, pushed = {} } = {}) {
  if (journey.inQuiet(nudges.lagos(now).hour, quiet)) return null;
  return (items || []).find((it) => it.pushable && pushed[it.type] !== it.periodKey && validateItem(it)) || null;
}

// Which users can possibly have something to push at this hour, so the hourly job does
// not read everyone's rows every hour. Event items need a recent credit; clock items need
// their window open.
function wantsAnyone(now) {
  const clock = CALENDAR_TYPES.filter((t) => SPEC[t].trigger === 'clock' && inPushWindow(t, now) && isOpen(t, now));
  return { clock, events: nudges.lagos(now).hour >= 8 && nudges.lagos(now).hour < PUSH_UNTIL_HOUR };
}

// Every scheduled item with its time, trigger and sample, for the docs and the admin view.
function schedule() {
  return PRIORITY.map((t) => ({ type: t, label: SPEC[t].label, when: SPEC[t].when, trigger: SPEC[t].trigger, optIn: !!SPEC[t].optIn, openHours: SPEC[t].openHours }));
}

module.exports = {
  SPEC, PRIORITY, CALENDAR_TYPES, FEED_KINDS, FEEDBACK_TYPES, STRIKES, PUSH_UNTIL_HOUR,
  slotStart, isOpen, inPushWindow, isHidden, hiddenTypes, applyFeedback, validateItem,
  findSalaryCredit, isDailyEarner, billsNext30, payPlan,
  buildWeekly, buildMonthly, buildMidmonth, buildDaily, buildPayday, buildGoodDay,
  openItems, pickPush, wantsAnyone, schedule,
};
