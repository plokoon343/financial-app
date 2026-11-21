'use strict';
// Run: node backend/lib/homeSummary.test.js
const { homeSummary, billsDueThisMonth, daysLeftInMonth, safeToSpendFor, lagosCalendarDate } = require('./homeSummary');

let pass = 0, fail = 0;
const check = (label, cond, extra = '') => { if (cond) pass++; else { fail++; console.log(`FAIL  ${label}`, extra); } };
const now = new Date(2026, 9, 16); // 16 Oct 2026 (31-day month)

check('days left counts today (16..31 = 16)', daysLeftInMonth(now) === 16);
check('last day of month is 1 day left', daysLeftInMonth(new Date(2026, 9, 31)) === 1);

check('monthly bill later this month counts', billsDueThisMonth(now, [{ amount: 5000, frequency: 'monthly', dueDate: 20, status: 'active' }]) === 5000);
check('monthly bill already past does not', billsDueThisMonth(now, [{ amount: 5000, frequency: 'monthly', dueDate: 10, status: 'active' }]) === 0);
check('bill due today counts', billsDueThisMonth(now, [{ amount: 700, frequency: 'monthly', dueDate: 16 }]) === 700);
check('paused bill ignored', billsDueThisMonth(now, [{ amount: 5000, frequency: 'monthly', dueDate: 20, status: 'paused' }]) === 0);
check('nextDue next month ignored', billsDueThisMonth(now, [{ amount: 5000, nextDue: new Date(2026, 10, 3) }]) === 0);
check('nextDue this month counts', billsDueThisMonth(now, [{ amount: 5000, nextDue: new Date(2026, 9, 28) }]) === 5000);
check('active subscription counts, cancelled does not', billsDueThisMonth(now, [], [
  { cost: 2000, status: 'active', frequency: 'monthly', renewalDay: 25 },
  { cost: 9000, status: 'cancelled', frequency: 'monthly', renewalDay: 25 },
]) === 2000);
check('yearly subscription without a date is skipped', billsDueThisMonth(now, [], [{ cost: 9000, status: 'active', frequency: 'yearly', renewalDay: 25 }]) === 0);

const s = homeSummary({ now, monthlyIncome: 100000, monthIncome: 80000, monthExpense: 40000, bills: [{ amount: 10000, frequency: 'monthly', dueDate: 20 }], monthTxnCount: 12, lastSyncAt: '2026-10-16T08:00:00Z' });
check('safe to spend = income - spent - bills', s.safeToSpend === 50000, s);
check('daily allowance rounds to 50', s.dailyAllowance === 3150, s);
check('not over', s.over === 0);
check('carries count and sync time', s.monthTxnCount === 12 && s.lastSyncAt === '2026-10-16T08:00:00.000Z');
check('breakdown lines add up to safe to spend', s.breakdown.slice(0, -1).reduce((n, l) => n + l.amount, 0) === s.safeToSpend, s.breakdown);
check('breakdown ends on the result line', s.breakdown[s.breakdown.length - 1].isResult && s.breakdown[s.breakdown.length - 1].amount === 50000, s.breakdown);

const o = homeSummary({ now, monthlyIncome: 50000, monthExpense: 60000 });
check('overspent: safe is 0 and over is reported', o.safeToSpend === 0 && o.over === 10000 && o.dailyAllowance === 0, o);
check('overspent breakdown says "You are over by"', o.breakdown[o.breakdown.length - 1].label === 'You are over by' && o.breakdown[o.breakdown.length - 1].amount === -10000, o.breakdown);

const hi = homeSummary({ now, monthlyIncome: 50000, monthIncome: 90000, monthExpense: 30000 });
check('actual income above the stated one is used', hi.safeToSpend === 60000, hi);

const n = homeSummary({ now, monthIncome: 90000, monthExpense: 30000 });
check('no stated income gives no safe-to-spend', n.incomeSet === false && n.safeToSpend === null && n.dailyAllowance === null && n.over === 0, n);

// --- B4 (round 6): the one rule, shared with the cashflow forecast ----------
// Home, Plan and Cashflow all ask this, so none of them can show a safe-to-spend
// figure while another says the income is not set.
check('no income: no figure, whatever is on hand', safeToSpendFor(0, 45000) === null);
check('no income: not even when nothing is committed', safeToSpendFor(0, 0) === null);
check('income set: the figure is the money left', safeToSpendFor(77000, 45000) === 45000);
check('income set: never below zero', safeToSpendFor(77000, -5000) === 0);
check('income set: rounded to whole naira', safeToSpendFor(77000, 45000.4) === 45000);

// Round 12 Part A: days left counts today, 21 Nov to 30 Nov is 10 (Plan used to say 9).
check('21 Nov to 30 Nov is 10 days, today counted', daysLeftInMonth(new Date(2026, 10, 21)) === 10);
check('30 Nov is 1 day left', daysLeftInMonth(new Date(2026, 10, 30)) === 1);
const nov21 = homeSummary({ now: new Date(2026, 10, 21), monthlyIncome: 300000, monthIncome: 0, monthExpense: 0,
  bills: [{ amount: 4400, nextDue: new Date(2026, 10, 21), status: 'active' }], subs: [{ cost: 3000, nextPayment: new Date(2026, 10, 26), status: 'active' }] });
check('bill due today is inside the safe-to-spend window', nov21.billsDue === 7400 && nov21.safeToSpend === 292600, nov21);
check('allowance spreads over 10 days', nov21.dailyAllowance === 29250 && nov21.daysLeft === 10, nov21);
// Lagos is UTC+1: 23:30 UTC on 20 Nov is already 21 Nov in Lagos.
const lg = lagosCalendarDate(new Date(Date.UTC(2026, 10, 20, 23, 30)));
check('lagos date rolls over at 23:00 UTC', lg.getDate() === 21 && lg.getMonth() === 10, lg);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
