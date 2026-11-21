# Round 12: Improvements, phase 1 (21 Nov 2026)

Owner: Plo. Repo: finpilot-mobile (backend fixes in financial-app where named). Model: Sonnet. Work part by part, one commit per part, in the order below.

## Source of truth

- Design canvas: Automonie UI Direction, new row "Improvements round, 21 Nov": Home v2, Insights tab, Loan detected, Sign in (PIN), Loader with content, Avatar builder v2. Only Home v2 and Insights tab are in this round; the other four are later phases.
- Idea bank: Automonie Improvements Idea Bank. Codes in this brief (I0, O1, J11...) refer to it.
- Read both with the Artifact tool, not a web fetch. If a board and this brief disagree, the board wins on look, this brief wins on behaviour. If either clashes with something deliberate in the code, stop and list it before changing it.

## Texture

The new boards were drawn without the app's usual background texture. Apply the existing texture exactly as it is used on current screens (same asset, opacity and placement rules). Do not create a new one.

## Rules for every part

All Round 11 rules still hold: Naija English, no emoji, no em dashes in UI copy, never "Transfer" in row titles, every screen follows the active theme (Dark, Light, Teal), touch targets at least 44 px, contrast at least 4.5:1, still versions when reduce motion is on, no naira amounts on share cards, trust copy true in code, no new security claims.

New for this round:

- Screenshots are allowed by default on every screen, including sign-in and PIN screens. Only the "Block screenshots" setting turns blocking on, app-wide.
- Every amount goes through `Amount.tsx`. No raw formatted naira strings in screens.

## Part A: One source of truth for numbers (J11, audit rows 3 and 11)

The owner's phone shows Home safe to spend 258,326 naira (25,850 a day for 10 days) while Plan shows 227,326 (25,250 a day for 9 days). Home says "Bills this week: None due" while Plan lists Netflix renewing today and Spotify on 26 Nov.

1. Find every place safe to spend, per-day allowance, days left and bills due are calculated (mobile and API). List them in the commit message.
2. Replace them with one server function (or one shared mobile selector fed by one endpoint) used by Home, Plan, notifications and widgets.
3. Days left: count today, consistently. Write a test for 21 Nov to 30 Nov.
4. "Bills this week" uses the same bills query as Plan's "Coming up", for the 7 days from today.
5. Plan's "Light" row shows a SEP 22 date badge but says "usually due today". The badge must show the next due date.
6. Home refreshes on open; "Updated 3 hours ago" should be rare.

Check: Home and Plan show identical figures on all three themes.

## Part B: Hide mode hides everything

With hide on, the Home hero and "Spent today" still show inside highlight boxes. Hide must mask every amount on every screen: hero, tiles, lists, Insights, Plan, reports, notifications on the lock screen. Tap and hold an amount to peek, release to hide again. Put the masking inside `Amount.tsx` so no screen can miss it.

**Part B progress note (21 Nov, mobile commit, backend untouched).**

Why it leaked: `Amount` hid with a 30 percent `BlurView` over the real digits, which is the highlight box the owner saw. Now `Amount` draws a plain mask (`₦•••••`, no digits, no length hint) from `src/lib/hideAmounts.ts`. Peek is press and hold (250 ms) to show, release to hide, 3 s ceiling. No animation, so it is identical under reduce motion. Accessibility label is "Amount hidden. Press and hold to show it." and the figure is read only while peeking. `useMoney()` uses the same mask function. Test: `npx tsx scripts/hide-amounts.test.ts` (34 checks, no digits in text or label when hidden).

What was not going through `Amount` (inventory for Part F):
- `useMoney()` / `money(...)` text in about 118 call sites across 40-odd screens (budget, grow, index, insights, cash, cashflow, owed-to-me, subscriptions, bills, pay-bill, income-report, and others). These ARE masked (same mask), but they cannot peek and are not `Amount`. Converting the standalone ones to `Amount` is Part F; amounts inside sentences stay on `useMoney`.
- `formatNaira` used directly: `exportPdf.ts` (exported file, see below), `motionPrimitives.tsx` RollingNumber (falls back to `Amount` when hidden; its spoken label only exists when visible), `theme.tsx` (the hook).
- Fixed: `ruleLabel` in `actionCards.ts` built a raw `toLocaleString` naira string with no mask (a leak on the action-card rule checkbox); it now takes `money` and `actions.tsx` passes it. `fillTemplate`'s unmasked default is still there for callers that pass no formatter. `electricityLine` in `planView.ts` hard-coded a naira string (no caller today); it now takes a formatter.
- Hard-coded copy amounts that are not user money: Plus price on `profile.tsx`, the 77k corper preset on `budget.tsx`, `setup.tsx` input symbol, `SmsPrePermission` sample. Left as they are.

Notifications:
- On the phone: the in-app toast for a received push, and `notifyAttention` (the local "needs attention" notifications), now run through `maskAmountsInText` when hide is on. The setting is read from storage (`src/lib/hideSetting.ts`) because that code runs outside React. The three daily reminders have fixed text with no amounts.
- Server: NOT done. `sendExpoPush` in `backend/server.js` builds titles and bodies (new transactions, nudges, weekly insight, journey) with amounts in them, and the server does not know the hide setting, which lives only in the phone's AsyncStorage (`finpilot_hide_balance`). I did not invent a sync. A push that arrives while the app is closed shows the amount on the lock screen regardless of hide.

What hide still cannot reach:
1. Server pushes shown by the OS while the app is closed or backgrounded (above). Fix needs a decision: sync a `hideAmounts` flag to the user record and have the server send amount-free bodies, or send data-only pushes and build the text on the phone. Do not write UI copy that says hide covers the lock screen until that is done.
2. PDF exports (transactions, income report) keep real figures on purpose, because the file is the thing the user asked for.
3. Text in the Android task switcher, screenshots and screen recordings are untouched by hide (Block screenshots is the separate switch).
4. Bare numbers with no naira sign in free text are not masked by `maskAmountsInText`.
5. Not seen on a device: verified by test, tsc and lint only.

## Part C: Screenshots allowed everywhere (J7)

Remove the secure flag (FLAG_SECURE or the expo screen-capture prevention) from sign-in and every other screen. Keep the "Block screenshots" switch in Settings; when on, it blocks app-wide. Test: take a screenshot on the sign-in screen with the switch off.

## Part D: Structure (I0, Home v2 board)

- Tab bar becomes Home, Money, +, Insights, Plan. Update `PillTabBar` from Round 11.
- You is no longer a tab. The avatar at top-left of each tab's header opens You as a full screen with a back button. Settings stays under the gear inside You.
- Small dot or count on the avatar when there are new badges or cards.
- Deep links and notifications that pointed to the You tab must still land on You.
- Insights is a tab and its own stack. Keep the streak chip on You as a second way in.
- Home gets one insight card under the tiles (board: "INSIGHT, 1 OF 3"), tapping opens that insight in the Insights tab. Use existing insight data; if none exists, hide the card.
- Recap circles get clear labels: "Yesterday recap", "Last week", month name, "Badges".

## Part E: Insights tab cleanup (I13 to I15, I16, I17, Insights tab board)

- Period switcher: Week, Month, 3 months. Month arrows stay.
- "What changed" at the top: up to three largest changes versus the previous period, each tappable. Use existing insight data.
- When "Other" is above 10% of spending: a card "X% is still Other. Sort N transactions" that opens Quick look filtered to those rows.
- "People you send to" shows people only. Banks (FLUMFB, ACCESS), the user's own accounts and merchants (Chowdeck) are excluded. Names in title case, never ALL CAPS. This touches counterparty classification, which Round 11 put in the bug track: do it there and say so.
- Merchants get their own card using LogoTile.
- Ask Automonie, Cashflow forecast and Smart categorise leave Insights. Move them: Ask to the + sheet and Plan, Cashflow forecast to Plan, Smart categorise to Settings. Drop the purple styling.
- Every insight card ends with "Based on N transactions, updated X ago".
- Insights page Pidgin: the personality quote is Naija English; Pidgin only as an optional caption.
- One Share button on the personality card, opening the existing share flow with a format choice. Remove the second "Share as a story" link.

## Part F: Nothing overfills (O1 to O11)

1. `Amount.tsx`: never breaks a figure across lines. Shrinks to a minimum size, then shows short form (6.63M) with the full figure on tap.
2. Whole naira everywhere except transaction detail and statement views.
3. Names: two lines then ellipsis in lists, one line in tiles, full name on tap or long press. Example from the owner's phone: "Google Pla..." must be readable.
4. Safe area: every scroll view gets bottom padding of tab bar height plus FAB overhang plus the system nav inset. Sheets and the avatar builder keep buttons above the Android nav bar. On the owner's phone, Recaps, Quick look, the Net trend chart, the + sheet footer and the avatar builder's Background row all sit under a bar today.
5. Horizontal chip rows: 16 dp start padding, fade on the edge that has more, no chip cut at the start (Insights top row shows "y streak").
6. At font scale 1.3 and above, amount moves below its label and three-tile rows become a 2 + 1 grid.
7. Income report table becomes one card per month below 380 dp width or at large text.
8. Charts: axis labels inside the chart, min and max labels, max 40% of screen height.
9. Cap font scale at 1.3 only for tab labels and the PIN pad.
10. Add a dev-only screen-matrix script: every main screen at 320, 360 and 412 dp width and font scale 1.0, 1.3, 2.0, with a long test name ("Oluwadamilare Adebayo-Ogunleye Enterprises") and a 999,999,999.99 amount. Attach the screenshots to this round's report.

Do Insights first, then the rest of the app.

## Part G: Small fixes from the screenshot audit

- Income report: one name everywhere, "Income report" (it is "Financial report" on the report screen). Average only over months that have tracked data (June shows zero). Explain "Irregular" in one line. Flag in the report if September's 6.6M includes transfers between the owner's own accounts; do not change dedupe logic here, put it on the bug track.
- Merchant names: "Google Play Anthropic" style raw strings get a clean display name and LogoTile.
- The + sheet: group as Quick add (Paste a bank alert, Add manually, Log cash, Speak a transaction) and Import (Upload a statement, Scan a receipt). Ask about your money becomes its own row at the bottom.
- Avatar builder: sticky Save button above the nav bar; top-right empty circle removed or made the shuffle button (board: Avatar builder v2 shows the target, but only these two fixes are in this round).
- You stats: hide "0 Sorted" and "0 Goals hit"; show "Sort your first" and "Set your first goal" instead (J12).
- Badges close to unlocking show progress, for example the 7 days badge shows "1 day to go" at a 6 day streak (J13).

## Part H: Shareables (S1, S4, S5)

1. List every share entry point and what it sends today (image, link or text). Put the list in the report.
2. Convert every text-only share to an image card using the Round 11 share card layout. No amounts.
3. Card copy comes from one reviewed strings file. Fix the Ajo Loyalist body text ("stash savings and immediately on payday" is broken). One spelling: "Ajo", not "AJO".
4. Hero stat per archetype must say something about the person. "28% Other" is never allowed; if no good stat exists, show days tracked only.
5. The Ajo card art shows dollar notes in the jar; swap for plain notes with no currency or figures.

## Not in this round

Sign-in with code, PIN and 2FA (J1 to J6), loader with content (J8 to J10), loans and debts (L1 to L18), avatar moods and fuller builder (A1 to A13), team admin and announcements (T1 to T6), insight calendar and payday moments (I8 to I11). Do not start these.

## When you finish each part

- Screenshots of changed screens in Dark, Light and Teal on a real Android phone, with the texture applied.
- Part F: the screen-matrix screenshots.
- A short list of anything that could not match the board, and why.
- Confirm no copy rule was broken: search the diff for emoji, the em dash character and "Transfer".

## Round 11 status when this was filed (21 Nov 2026)

Every part A to K is built, committed and pushed, and the level and XP engine with it. What is NOT done, and why, so Round 12 does not assume otherwise:

- **No part was ever seen on a device by the sessions that built it.** Every session lacked a test account, so there are no screenshots in Dark, Light and Teal for any part, and no reduce-motion checks. The owner's build `455f8ec5` is the first look, and this brief is largely the result of it.
- **Part B's acceptance test is unproven**: switch theme, kill, reopen, no frame in the wrong theme. It needs a device.
- **Part J is dormant by the owner's decision**: `LOGO_DEV_SECRET_KEY` is unset, so `LogoTile` falls back to glyph avatars. Logo.dev's free tier requires a public attribution credit. The service, negative cache and pinned override list are built and work without a provider.
- **Part K left the phone mockups alone** because the redesigned screens had never been run, so there was nothing real to screenshot. Its other two tasks shipped and the site is live.
- **The XP backfill has never been run**, so every user is at zero. Sharing a card earns no XP because the server never records a share.
- **Insights had no reachable door** on build `455f8ec5`; two were added on 21 Nov (`7dd22a0`) as a patch. Part D of this round replaces that patch with the real structure.

## Part A progress note (21 Nov 2026)

**Inventory (step 1).** Safe to spend / per-day / days left / bills due were worked out in:
1. `backend/lib/homeSummary.js` (`homeSummary`, `daysLeftInMonth`, `billsDueThisMonth`), behind `/api/home/summary`. Home hero.
2. `backend/server.js` `/api/cashflow/forecast`: its own safe-to-spend (money left this month minus bills AFTER today up to a pay day that defaults to 28). Plan hero card and the Cashflow screen.
3. `finpilot-mobile/src/app/(tabs)/grow.tsx`: its own day count (`lastDay - date`, today excluded) and its own per-day (`safeToSpend / days`).
4. `finpilot-mobile/src/lib/homeView.ts` `billsThisWeek`: bills only, by `dueDate`.
5. `finpilot-mobile/src/lib/planView.ts` `comingUp` + grow.tsx merge: Plan's Coming up (bills, subscriptions, regular payments, light).
6. `backend/lib/nudges.js` budget nudge `daysLeft` (today excluded).
7. `cashflow.tsx` copy ("before your next income, about day N").

**Diagnosis (step 2).**
- Days: Home counted today (server, 10), Plan did not (client, 9). Bug.
- Safe to spend: Home = max(stated income, income so far) minus spent minus bills and subs due today to month end. Plan = actual income minus spend minus bills strictly after today (so Netflix due today was missed) up to a guessed pay day. The 31,000 gap is bills the two windows disagreed on. Bug in Plan (and the pay day default is exactly what Part F refused to trust).
- Bills this week: Home read bills only and by `dueDate`; Plan reads `nextDue` across four sources. Netflix is a subscription, so Home said "None due". Home's bills-only choice was deliberate in Round 11.
- Light badge: `electricityUpcoming` clamped `days` to 0 but kept the past rhythm date (22 Sep). Bug.
- Home "Updated 3 hours ago": the label used the last transaction time, not the last fetch. Home already reloads on every focus.
- Server day boundary: Home used server (UTC) time, so Lagos 00:00 to 01:00 counted the previous day.

**Done.** One server function `computeSafeToSpend` (server.js) feeds both `/api/home/summary` and `/api/cashflow/forecast`, which now returns `safeToSpend`, `dailyAllowance`, `daysLeft`, `billsDue`, `breakdown` from it. Plan and Cashflow read those fields. One mobile selector `upcomingAll` / `dueThisWeek` (planView.ts) feeds Plan's Coming up and Home's Bills this week (today plus six days). Days use Lagos time and count today, tests for 21 to 30 Nov on both sides. Light badge shows today when overdue. Home's Updated label uses the last fetch while online.

**Changed knowingly.**
- Home's bills-only tile now includes subscriptions, regular payments and the light rhythm (the owner's Netflix case). Reverses the Round 11 choice.
- Plan/Cashflow safe to spend is now "rest of the calendar month", not "until the next pay day". Part F's refusal to trust the default pay day of 28 applies here too; the forecast chart itself still models pay day. Cashflow copy changed to match. A balance typed on the Cashflow screen still overrides the starting money, using the same bills window.
- Budget nudges now count today in "days to go" (threshold of 5 unchanged).
- Not touched: notification text that quotes safe to spend (none found); widgets do not exist yet.

## Part C progress note (screenshots allowed everywhere)

Removed the `useAlwaysBlockScreenCapture` hook from `PrivacyGuard.tsx` and its four call sites: sign-in (`login.tsx`, always on), register OTP step (`register.tsx`), delete-account modal (`settings.tsx`) and the app-lock screen (`AppLock.tsx`). Those were the per-screen `preventScreenCaptureAsync` calls, and the sign-in one is why capture was blocked on build 455f8ec5.

Grep of the mobile `src`, `app.json` and plugins for `useAlwaysBlock|preventScreenCapture|FLAG_SECURE`: the only remaining call is the one inside `PrivacyGuard`'s effect, which runs only when the "Block screenshots" setting (`screenSecurity`) is on, and it is mounted once, app-wide. When off, it calls `allowScreenCaptureAsync`. No other file touches capture.

Subtitle: already read "Blocks screenshots and screen recording across the app" (Round 11 wording changed earlier), which is true for the app-wide switch, so no copy change was needed.

Checks: mobile `npx tsc --noEmit` and eslint on the touched files are clean.

Not verified: this needs a new build on a device. Taking a screenshot on the sign-in screen with the switch off is the real test, and I could not do it here. It will not work on build 455f8ec5, since that binary has the old code.

## Part D progress note (21 Nov 2026, mobile commit 8acf5d2, backend untouched)

**Built.** Tab bar is Home, Money, +, Insights, Plan, drawn by `PillTabBar` (now wired into `(tabs)/_layout.tsx`, which also drops the old overlay FAB; the tour's + target still points at the pill bar's button). You is the root screen `src/app/profile.tsx` with a back button (falls through to Home when opened with nothing behind it). `YouAvatar` sits top left on Home, Money, Insights and Plan, with a count for unopened recap cards. Insights is `(tabs)/insights/` with its own Stack. Home has `HomeInsightCard` ("INSIGHT · 1 OF N", first line of the same feed, opens the Insights tab, hidden when the feed is empty). Recap circles read "Yesterday recap", "Last week", the month name, and a new "Badges" circle (earned/total, opens You). Tour step for Plan moved to slot 4 and its target rect fits the pill bar.

**Routes checked (by grep and by file structure; not run on a device).** URLs did not change: `/profile` and `/insights` resolve to the new files, so `finpilot://profile` and `finpilot://insights` still land. Every reference to the You tab: Home avatar `go('/(tabs)/profile')` (the only explicit one; now YouAvatar to `/profile`). Notification `nav` values in the backend: `/goals`, `/insights`, `/email-forwarding`; none pointed at You. Insight feed routes: all `/insights`. Other callers of `/insights`: You streak tile (kept as the second way in), Money's insight line, the Home empty-feed "More insights" link. All push to the tab.

**21 Nov patch (7dd22a0).** Folded in. The always-on "See all" on the Home read is removed (the insight card is the door, plus the tab). The named Insights row on You is removed (the tab replaces it). The streak tile on You stays. The old Home carousel is replaced by the single card; the plain "The Automonie read" text only shows when the feed is empty.

**Announcement and journey cards.** Unchanged slots: `AnnouncementCard` directly under the hero (above the tiles); `JourneyCard` below the Ask bar. The new insight card sits under the tiles, above Quick look.

**Not matched to the board / open.**
- The avatar count counts unopened recap cards only. Badges are worked out from goals, budgets and tracking that only You loads, so a badge-only count would need a second copy of that logic.
- The Badges circle shows kept badges (stored when You last ran), so it can lag until You is opened.
- The row of circles is hidden when there are no recaps (as before), so Badges hides with it.
- The card opens `/insights` as a whole; there is no per-insight view to focus yet (Part E).
- Plan icon is Ionicons `disc` (board draws concentric rings). The texture is untouched: Insights and You use the same `GradientBg`/`Screen` as before.
- tsc clean, `expo lint` 0 errors (12 old warnings), contrast audit 414 passed. Not seen on a device; no screenshots.

## Part E progress note (21 Nov 2026, mobile + backend commits)

**Board read.** Canvas "Automonie UI Direction", board "Insights tab" (`Insights.dc.html`): header, Week / Month / 3 months switcher, "What changed" (three rows), the "Other" card, "People you send to" with the footer "Banks, your own accounts and shops like Chowdeck are left out here. Based on N transactions, updated X ago", pill tab bar. The texture is the app's existing `GradientBg`, untouched.

**Built (mobile `(tabs)/insights/index.tsx`, `lib/insightsView.ts`, `TopPeopleCard.tsx`).**
- Period switcher Week, Month, 3 months, month arrows kept (hidden on Week, which is always the last 7 days). Week and 3 months show the period cards only (What changed, Other, Income vs Expense, Where it went, Share of income, merchants, people). The personality, voice, spotlight, bank charges, projection, savings rate, 6-month trend, last 7 days, recaps and streak chips are month ideas and show on Month only.
- What changed: up to three largest category changes against the period before (week vs week, month vs month, 3 months vs the 3 before), from the same transactions as the rest of the screen. Under N1,000 is dropped, Other has its own card. Tapping a row scrolls to "Where it went"; there is no per-category view to open yet.
- Other card above 10 percent: "X% is still Other", "Sort N transactions", opens `/actions?kinds=category,grouped_category` (the same Quick look door Money uses). That filter is by card kind, so it opens every sort card, not only the Other rows; N counts the Other rows in the period. Narrowing to exactly those rows needs a server filter and was not done.
- Merchants: own card "Where you spend", `LogoTile`, two-line names, share of income.
- Personality: one Share button, Alert choice of Square post or Story (9:16), the "Share as a story" link removed. The tagline is Naija English; the two Pidgin lines (Ghost Spender, Ajo Loyalist) moved to an optional `caption` shown under the blurb on Insights only. Other surfaces (profile, recap, wrapped) now show the English tagline too.
- "Based on N transactions, updated X ago" ends What changed, Other, Income vs Expense, Where it went, Share of income, merchants, spotlight, bank charges, personality, voice, net trend, last 7 days and People. N is the count of rows each card really uses. The time is the transaction fetch time (`lastFetchedAt`); when only the phone cache has been read it says "Based on N transactions" with no time. The streak chips, recaps and archetype-evolution line carry no footer because they rest on no row count.

**People filter: both sides, one rule.** Backend (`backend/lib/peopleFilter.js`, `/api/contacts`): each contact now carries `isPerson` and `displayName`. `isPerson` is the user's own tag (family or friend) or `isPlausiblePerson` from `personName.js`, the Round 11 gate, reused as is; business and self tags and the account holder's own name (`isSelf`) are never people. `displayName` title-cases an ALL CAPS name and keeps hyphens. Mobile only lists `isPerson === true` (an older server that does not say shows nobody, not a bank) and draws `displayName`. The "Are these family?" prompt got the same gate. Test: `backend/lib/peopleFilter.test.js` (FLUMFB, ACCESS, Access Bank, UBA, ZBN, OPay, Chowdeck, shops, the holder, self and business tags all excluded) plus `scripts/insights-view.test.ts` on the mobile list. The People screen still lists every contact; only the Insights card is people-only.

**Where things landed.**
- Ask Automonie: the + sheet already had it ("Ask about your money", flag `assistant`); now also a row on Plan above Income report, same flag. Route `/assistant`.
- Cashflow forecast: already on Plan twice (the until-payday timeline and the "Where November is heading" card both open `/cashflow`). Removed from Insights only.
- Smart categorise: new Settings row under "Account and money" (and in the settings search index), route `/smart-categorize`.
- The purple (`featureColors.cashflow`) go-deeper cards are gone with them.

**Not matched to the board / open.**
- The board's People card shows an initial circle; the app card has no avatar (rows are name, count and amount). Not added.
- Week uses a fixed last 7 days, not Mon to Sun.
- The Insights tab content was never opened on a device. tsc clean, `expo lint` 0 errors (12 old warnings, none in these files), contrast audit 414 passed, new tests pass, backend `npm test` 75/75. No screenshots in Dark, Light and Teal.
- Copy check on the diff: no emoji, no em dash, no "Transfer" added.

## Part F progress note (21 Nov 2026, mobile commit "Round 12 Part F", backend untouched)

Nothing here has been seen on a device. Checks run: `npx tsc --noEmit` clean, `expo lint` 0 errors (10 old warnings, fewer than before), contrast audit 414 passed on Dark, Light and Teal, new tests `scripts/amount-fit.test.ts` (sizing, short form, whole naira, hide mask) and `scripts/layout-rules.test.ts` (thresholds, chip fade edges) pass, all other `scripts/*.test.ts` still pass.

The ten rules:
1. **Done.** `Amount.tsx` is always one line, shrinks to 60 percent, then short form (`₦6.63M`) with the full figure in an alert on tap (`src/lib/amountFit.ts`, tested to fit at widths 80 to 320 and font scale 1, 1.3, 2). Hide mode is unchanged: the mask is drawn the same way and short form shows only while peeking. This is the one place outside a chart where an amount may be short; it overrides the Round 10 rule and the exception is written at the top of `Amount.tsx` and `amountFit.ts`. Limit: the width estimate is a calibrated guess (Inter tabular digits), with the native shrink as a backstop; an amount nested inside a sentence cannot be measured and stays full.
2. **Done.** `formatNaira` is whole naira by default; kobo only with `exact`, used on transaction detail, statements, the statement reconciliation text and the PDF exports.
3. **Partly done.** New `Name` component (2 lines in lists, 1 in tiles, long press shows the full name) used in `TxnRow`, `MoneyRow`, the `ds` row and budget bar, `PersonChip`, People, Subscriptions, Insights (merchants, legend, share rows) and the income report sources. Not swept: other one-off name Text elements.
4. **Mostly done.** New `Scroll` wrapper replaces `ScrollView` in 51 files and inside `Screen`: bottom padding is the system nav inset plus a gap on stack screens, and the + overhang plus a gap inside the tabs (the pill bar is in the layout, so it already stops the content). 20 bottom sheets now add the nav inset (`useSheetInset`); notifications list too. Not done: the `FlatList`s inside People and Accounts modals, and the avatar builder's sticky Save (Part G).
5. **Done.** New `ChipRow` (16 dp start padding, fade on the edge with more) on Money filters, Cash categories and the Home recap circles. The Insights "y streak" cut was a centred non-wrapping row; it now wraps. Not changed: the cards strip on You (already padded).
6. **Partly done.** At font scale 1.3 and up: Home tiles become 2 + 1, Insights income and expense, legend, share and merchant rows put the amount below its label, the income report KPIs stack. Other screens not swept.
7. **Done.** Income report shows one card per month under 380 dp or at 1.3 and up.
8. **Done for the two shared charts.** `LineChart` draws min, max and x labels inside, and `LineChart` and `DonutChart` cap at 40 percent of the screen height (sparklines stay bare). The outside month row on Net trend is gone. `PlanForecastChart` is 70 tall already and was left alone.
9. **Done.** `maxFontSizeMultiplier` 1.3 only on the pill tab labels and the PIN pad keys; nothing else is capped.
10. **Written, never run.** `scripts/screen-matrix.mjs` (`npm run matrix`, `npm run matrix:dry`): 3 widths x 3 font scales x 23 screens, adb based, optional `--seed` for a dev test account with the long name and 999,999,999.99, restores the device settings after. This environment has no adb and no Android SDK, so only `--dry-run` was run. **No screenshots exist.** First real run needs an emulator or phone with a dev build signed in as a test account; some routes (recap, avatar) may need a param or a settle time that only a real run shows.

Also: the standalone `useMoney` amounts are now `Amount` (about 45 sites in two passes, including signed ones on Insights Net, statements, transaction detail, transfer legs, goals, People, review, number explainer, budget and the Cashflow stat cells). What remains on `useMoney` is amounts inside sentences, toasts, alerts, labels and share text, which the brief leaves there; they are masked but cannot peek and have no fit logic.

## Part G progress note (21 Nov 2026)

1. **Income report: done.** Title, share dialog, paywall copy and the server HTML all say "Income report" (`income-report.tsx`, `ProPaywall.tsx`, `lib/incomeReport.js`). The average is now over tracked months only (any income or spending recorded), with "Over N months with tracked data" under it (`trackedMonths`; test `avg skips untracked months`). Irregular and the other labels carry a one-line `stability.note`, shown on screen and in the PDF. Self-transfer warning added, see below.
2. **Merchant names: done.** `prettyMerchant("Google Play Anthropic")` gives "Anthropic via Google Play", and "APPLE.COM/BILL Spotify" gives "Spotify via Apple"; an Anthropic glyph tile was added to `merchantLogos.ts` so `LogoTile` shows a branded tile. Covered by `scripts/part-g.test.ts`.
3. **+ sheet: done.** Quick add (Paste, Add manually, Log cash, Speak) and Import (Upload a statement, Scan a receipt) groups, "Ask about your money" as its own row at the bottom (`QuickAddSheet.tsx`). Not seen on a device.
4. **Avatar builder: done.** Save is now a sticky footer above the system nav bar; the empty top-right circle is the shuffle button (`avatar.tsx`). Not seen on a device.
5. **You stats: done.** A zero in Sorted or Goals hit shows "Sort your first" / "Set your first goal" (`ProfileParts.tsx`). Day streak still shows its number.
6. **Badge progress: done.** `badgeProgress` in `profileView.ts`: a locked streak or sorted badge within a small window of its target shows "1 day to go" or "5 sorts to go" under the badge and in the tap detail. Test: 6 day streak gives "1 day to go" on the 7 days badge; a day 1 user sees nothing.

**Income report and self-transfers (answer to the September 6.6M question).** Yes, it genuinely can include them. The report counts only rows with `type: income`. Own-account moves are excluded only when the internal-transfer detector (score 80 or more) or the user has already turned them into `internal_transfer`. A credit whose matching debit sits in an account that was never imported, or that scored under 80, stays `income` and is counted. I cannot see the owner's data from here, so I cannot say whether 6.6M actually contains any; the report now tells them. It flags credits whose narration names the holder (two or more name parts) or says "own account", "myself" or "self transfer", and the screen and PDF show a "Check before you share this" box with the count, the total and the months. It is a heuristic warning only: it can miss a self-transfer with a plain narration, and it does not change any figure. The PDF footer no longer claims own-account transfers are all excluded; it says only matched ones are. Rows already flagged `internal` are now skipped too.

**For the bug track (not changed here):** pair detection leaves one-sided self-transfers as income when the other account was never imported; consider asking the user at import time or surfacing unmatched "own name" credits in Action Center.

Checks: `npx tsc --noEmit` clean, `expo lint` 0 errors (no warnings in touched files), contrast audit 414 passed on all three themes, backend `npm test` 75 of 75 files. `audit:touch` lists only pre-existing files, none of mine.

## Part H progress note (21 Nov 2026)

Nothing here has been seen on a device. Checks run: mobile `npx tsc --noEmit` clean, `expo lint` 0 errors (11 old warnings, none in touched files), contrast audit 414 passed, new `scripts/share-card-copy.test.ts` passes (no card string, hero or whole spec contains a naira amount; no emoji or em dash; "Ajo" only; "28% Other" never a hero). Web: eslint clean on the touched files.

**Share inventory (step 1), and what each sends now.**

| Entry point | Sent before | Sends now |
|---|---|---|
| Mobile Insights, personality Share (square or story) | image, text fallback | image card, no text fallback |
| Mobile Insights, voice ("Automonie read") share icon | **text** | image card; icon hidden when the line quotes an amount |
| Mobile Recap (day, week, month, year), Share my recap and story link | image for month only; **text** for day, week, year and on any failure | image card for every window (personality art for month, dominant personality for year, plain recap card for day and week) |
| Mobile Wrapped, Share my Wrapped | **text** | image card (dominant personality, else a plain year card) |
| Mobile birthday moment, Get your birthday card | image, text fallback | image (BirthdayCard unchanged), no text fallback |
| Mobile Quests, Share your win | **text** ("I finally know where my money goes - Automonie") | image card |
| Mobile Profile, My cards re-share | image | unchanged (re-shares the saved card) |
| Web Insights, personality and voice Share | **text** | image card (PNG share sheet, or download on desktop) |
| Web Recap, Share | **text** | image card |
| Web Money Wrapped, Share | image with text caption, text fallback | image card, no text, no emoji |

A failed capture now says "Could not make your card" instead of sending a line of text, everywhere.

**Not converted, and why.**
- `owed-to-me.tsx` "remind" opens WhatsApp with a typed message to one named person that includes the amount owed (and a smiley emoji, which breaks the no-emoji rule). It is a private payment reminder, not a shareable; an image card cannot carry what it is for. Left as is. The emoji should come out; not done as it is outside Part H.
- PDF exports (income report, transactions, statements) and the Gmail filter XML are documents whose purpose is the figures. Left as is. If the owner means "nothing leaves the app with an amount" literally, the income report is a deliberate exception that needs a decision.
- The public quiz on the site (`automonie-web/src/pages/quiz.astro`, `finpilot-site/assets/quiz.js`) already shares an image first, but falls back to text if the canvas fails and sends the text as a caption. Not touched (separate repos, the quiz card is its own design). Needs the same treatment.
- Web cards have no illustration (the art lives in the app) and show a hero only for detonator, Ajo, soft life, sapa and detty, because the web archetype exposes fewer signals. The web copy in `frontend/src/lib/shareCard.js` is a hand copy of the mobile strings file and must be kept in step.

**What the audit of the old cards found (step 3 to 5).** The personality artwork had its title and body text baked into the picture, so the words could not be fixed in code. Besides the Ajo body ("stash savings and immediately on payday") and "AJO", the Last-Week art spelt DETONATOR as "DETINATOR", "Softlife" had no hyphen, and the **Subscription Collector art showed naira prices** (Netflix, Spotify and the rest) on its phone widgets, which broke the no-amounts rule on a card already shipping. So the old art is no longer used on cards. `scripts/build-share-art.py` crops each illustration to the person only into `assets/share-art/`, repaints the Ajo notes as plain pale notes (no dollar sign, no portrait, no figures) and paints the subscription widgets out; all words are now drawn in code from `src/lib/shareCardCopy.ts`, the one reviewed strings file (new Ajo line: "You pay yourself first, the moment payday lands, and you build small small, consistently."). The originals in `assets/personalities` are untouched and still used by the app screens.

**Hero stat per archetype** (`heroFor`): ghost, share sent on or withdrawn (never Other); last-week, share in the final 7 days; subscriptions, count of charges (2 or more); Ajo, share of income kept (else share to savings); soft life, share on the good life; sapa and detty, share of income spent; steady, top category only if it is a real one between 10 and 90 percent. Anything else shows days tracked only. No chart, axis or total appears, and no percentage travels with its total.

**Layout and themes.** The card uses the Round 11 share card layout (Ankara frame, dark inner card, eyebrow, picture, name, line, hero, days tracked, footer), the same as the birthday card. It reads only fixed dark tokens, never the active theme, so Dark, Light and Teal produce identical pixels; text is white or 84 percent white on `shareCardBg` and the mint eyebrow, well over 4.5:1. It is captured at 1080 px wide by explicit size, so output is sharp at any pixel density. Archetype colours are used only as fills and borders, never as text (some fail 4.5:1 on the dark card).

**Open.** Layout (feed text block height, art crop focus per personality) was sized by hand and never rendered on a device; check each of the eight cards in feed and story on a phone, in particular the longest title and line (Subscription Collector) in the 4:5 feed.
