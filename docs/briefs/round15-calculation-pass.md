# Calculation pass, 28 Nov 2026

Every number the app puts on a screen, traced back to the rows that feed it. Four findings, three
fixed here, one left as a known limit. Backend suite stays at 84 of 84 files passing, with two new
checks added.

## What was checked

| Number on screen | Where it comes from | Verdict |
| --- | --- | --- |
| Hero safe to spend | `lib/homeSummary.homeSummary`, fed by `computeSafeToSpend` in server.js | correct, see finding 1 and 3 |
| "About N a day for the next N days" | same, `safeToSpend / daysLeft` rounded to the nearest 50 | correct. Checked against the owner's phone: 327,877 over 3 days reads 109,300 |
| Days left in the month | `daysLeftInMonth`, Lagos calendar date, today counted | correct |
| Bills and subscriptions still due | `billsDueThisMonth` | correct for monthly and for anything with an explicit next date, see finding 4 |
| Spent this month | sum of `type: 'expense'` rows since month start | see findings 1 and 3 |
| Money you have this month | the higher of stated income and income actually received | correct and deliberate |
| Irregular income planning amount | `lib/irregularIncome`, lowest of the last 3 full months by default | correct |
| Insight percentages (this week, this month, 3-month average, weekend) | `lib/insightCompare` | correct, Lagos days throughout, each side needs 6 rows |
| "X is up N% on last week" | `lib/insightFeed.weekComparison` | wrong, finding 2, fixed |
| Transaction day header in and out | mobile `lib/moneyView.totalsOf` | see finding 4 |
| Cash still to log, needs a category, this month's count | `lib/periodView` | correct, one definition shared by Home and Money |

## Finding 1: the month boundary trusted a clock nobody set (fixed)

`lib/periodView.monthRange` and `computeSafeToSpend` build month boundaries with the plain `Date`
constructor, which reads the process clock. The code comment says that clock runs in Africa/Lagos in
production. Nothing in the repo sets it, and a Render container defaults to UTC.

What that cost us, when the clock is UTC:

- A transaction between midnight and 1am Lagos on the 1st of a month lands in the previous month.
- During that same hour, "today" was already in the new month (it goes through `lagosCalendarDate`,
  which is correct) while "spent this month" still reached back over the whole previous month. Safe
  to spend was wrong for that hour, by the size of a whole month of spending.

Fixed by pinning the clock at the top of `server.js`, before any module loads a Date:
`process.env.TZ = process.env.TZ || 'Africa/Lagos'`. One line, and it makes the assumption the rest
of the code already documents actually true. Verified: `new Date(2026, 10, 1)` now resolves to
2026-10-31T23:00:00Z, which is midnight in Lagos.

## Finding 2: the week insight rewarded tiny numbers (fixed)

`weekComparison` picked the category with the largest percentage change, with no floor on the naira.
That is how "Bank Charges is up 429% on last week" reached the owner's Home screen: 138 naira became
732 naira. True, and worth nothing, and it pushed out a category that had actually moved.

Now a category must have moved at least 1,000 naira as well as 10%, and the winner is the biggest
naira swing among those, not the biggest percentage. Two tests lock it: the 429% charge line never
wins, and the category that moved 20,000 does.

## Finding 3: Home and Insights disagreed about what spending is (fixed)

An expense row filed under Savings was counted as spending by `lib/insightFeed` and by the safe to
spend explainer, but excluded by `lib/insightCompare`. So the Insights tab and the Home card could
describe the same week differently, and the explainer told the owner they had spent money they had
actually moved to PiggyVest. This matters here because a lot of rows in a Nigerian ledger are
savings app transfers that arrive typed as an expense.

Now:

- `insightFeed` skips Savings, the same as `insightCompare` always did.
- `computeSafeToSpend` moves savings-filed expense rows off the spending line and onto the savings
  line. **The safe to spend figure itself does not change**, because both lines are subtracted. What
  changes is that the explainer stops calling savings "what you have spent".

## Finding 4: known limits, not fixed

- **Day headers on the transactions list count only income and expense.** A savings move, a cash
  withdrawal or a loan row shows in the list with a minus sign but is not in the day's out total, so
  adding the rows by eye gives a different answer from the header. Either the header has to say what
  it counts or those rows have to be shown neutrally. This is a design decision, so it goes to the
  design chat with the rest of the transactions list work.
- **The explainer lines are each rounded on their own**, so with kobo in play they can be one naira
  off their own stated result. Nothing a user has reported, but it is real.
- **Bills that are neither monthly nor carrying an explicit next date are not counted** in bills
  still due. Weekly bills with no `nextDue` fall through.
- **A one-sided self transfer can still count as income** when the other account was never imported.
  Carried from the 28 Nov handoff. The honest fix is asking at import time, not guessing later.
