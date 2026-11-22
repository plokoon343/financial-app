# Round 13: Improvements, phase 2 (21 Nov 2026)

Owner: Plo. Repos: finpilot-mobile and financial-app. Model: Sonnet. Work part by part, one commit per part, in the order below. Round 12 (phase 1) is done; pull first and build on it.

## Source of truth

- Design canvas: Automonie UI Direction, row "Improvements round, 21 Nov". This round uses Home v2, Insights tab, Loader with content and Avatar builder v2.
- Idea bank: Automonie Improvements Idea Bank. Codes (I8, J8, A6...) refer to it.
- Read both with the Artifact tool, not a web fetch. Board wins on look, this brief wins on behaviour. Anything that clashes with deliberate code: stop and list it first.
- Apply the app's existing background texture to every new screen, as in Round 12.

## Rules for every part

All Round 11 and 12 rules hold: Naija English, Pidgin only as an optional celebration caption, no emoji, no em dashes in UI copy, never "Transfer" in row titles, every screen follows Dark, Light and Teal, touch targets at least 44 px, contrast at least 4.5:1, still versions with reduce motion, no naira amounts on share cards, trust copy true in code, all amounts through `Amount.tsx` (including hide mode), screenshots allowed by default.

New for this round:

- Rules decide amounts, money direction and moods. AI may only word an insight from numbers the rules already produced.
- Notifications: no more than one insight push a day, none from 10 pm to 7 am, and no amounts on the lock screen when hide mode is on.
- Nothing here may slow cold start. Target from Round 4 stays: under 2 s on a release build.

## Part A: Cached Home and the loader with content (J8 to J10, Loader with content board)

1. Cache the last Home payload on the device. On open, show it instantly with a thin "Updating" bar, then swap in fresh data (J9).
2. The loader screen shows only when there is no cache (first open after install or sign-in) or during a long sync. Never add a delay just to show it.
3. Content, top to bottom: avatar, greeting by time of day and first name, streak chip with "N to your next badge", one rotating card (money tip, insight teaser or announcement from Part F), progress line with a plain note ("Updating from 2 banks").
4. Tips come from a strings file of at least 30 reviewed tips, later editable by the team (Part F).
5. Moment variants (J10): birthday (only if a birthday is saved), payday (salary detected today), streak milestone, last day of the month. Same layout, different accent and art.
6. Theme-true: the native splash rules from Round 11 Part B still apply.

## Part B: Avatar moods and builder upgrade (A2 to A4, A6 to A11, Avatar builder v2 board)

1. Builder layout from the board: pinned preview, tabs Face, Hair, Outfit, Extras, Background, shuffle button, sticky Save above the nav inset.
2. More parts as layered SVG, same Soft Clay style: hair (low cut, afro, locs, braids, bun, gele, headwrap, hijab, bald fade), facial hair, three outfits to start (hoodie, corporate, Ankara shirt), extras (earrings, headphones, cap, glasses).
3. Eight starter looks and Shuffle (A3).
4. Avatar step in onboarding right after the name step, skippable, with "Start from a look" (A4).
5. Moods (A6): Calm (default), Happy, Proud, Concerned, Party. Each is a different eyes, brows and mouth layer, so draw them as parts, not separate avatars. Concerned is gentle (raised brows, small mouth), never sad or angry. Mood rules:
   - Party: birthday (saved birthday only), payday.
   - Proud: goal hit, streak milestone, badge earned that day.
   - Happy: this week's spending is under the weekly pace for safe to spend.
   - Concerned: on pace to run out before payday (status "Getting tight" or "Over").
   - Calm: everything else.
6. The avatar shows the current mood on Home, You and the loader. Tap it on Home for a one-line note explaining the mood ("Proud: you hit a 7 day streak") (A7).
7. Empty states use the avatar (A8): empty Money list, no insights yet, no bills.
8. Use the avatar face as the large icon on recap and celebration notifications (A9).
9. Streak freeze shows a scarf on the avatar for that day (A10).
10. Birthday: party hat all day, only with a saved birthday (A11).

## Part C: Insights on a schedule (I5, I6, I8 to I12, I18, I19)

1. Insight calendar (I8):
   - Daily line at 8 pm, opt-in, off by default.
   - Weekly recap every Sunday at 6 pm.
   - Monthly recap on the 1st at 9 am.
   - Mid-month check on the 15th at 12 pm.
   - Payday read when a credit matches the user's salary pattern (I9): "Salary in. Here's your plan for this month", with split suggestions for bills, savings and spending that the rules work out from safe to spend and known bills.
   - Good-day note for business and daily earners when business income beats the 7-day average (I10).
2. Quiet rules (I11): one insight push a day maximum, quiet hours 10 pm to 7 am, no push that is bad news without a next step.
3. Recap circles become full-screen stories (I5): tap through slides with a progress bar, hold to pause, swipe down to close. Unseen recaps keep the coloured ring; seen ones go grey. Use the Ankara Pop look for recap slides.
4. Insights tab dot (I6) when a new weekly or monthly insight lands; cleared on open.
5. Comparisons (I18): this period vs last, vs 3-month average, weekday vs weekend. Never comparisons with other users.
6. Feedback (I19): "Useful" and "Not for me" on each insight card. Store per user and per insight type; hide a type after two "Not for me".
7. Home insight card from Round 12 becomes a swipeable set of up to three (I4).

## Part D: Insight lines in context and search (I7, I20)

1. One line on Money ("3 Chowdeck orders this week"), on transaction detail ("4th time this month at Chowdeck"), on bill rows ("up 500 from last time").
2. One search on Money that finds transactions, people, merchants and categories. A merchant result shows total, count and a small trend for the selected period.

## Part E: Week-one checklist (J15)

A "Getting started" card on Home for the first 7 days after sign-up, hidden once all done or dismissed. Steps: allow notifications, sort "Other", set a budget, build your avatar, share a card. Each step opens the right screen. Each tick gets a small celebration (haptic plus avatar Proud for a moment). All five done unlocks a badge.

## Part F: Announcements and feature flags for the team (T3, T4)

The full content admin (T1) is phase 4. For now, a small admin page in the web app at app.automonie.com/admin, admin role only (Plo, Tobe, Ore).

1. Announcements: title, body, optional button label and link, placement (Home banner, loader card, or full screen once), audience (all, plan, platform, app version range, new users in their first 7 days), start and end date. Draft, preview on a phone frame, publish. The app fetches active announcements on open and records dismissals.
2. Copy check before publish: block emoji, the em dash character and naira amounts on anything marked shareable.
3. Replace the hard-coded PIXLCO vote banner with an announcement.
4. Feature flags: on or off, or on for a percentage of users. Use them for every part in this round so any part can be switched off without a release.
5. Loader tips (Part A) editable from the same page.
6. Log every change with who and when.

## Part G: Share cards (S2, S3, S6)

1. One share sheet everywhere: Story (9:16), Post (4:5), WhatsApp status, Save image (S2).
2. Card family on the Round 11 share layout, each with the user's avatar in its current mood (S3): personality, weekly recap, streak milestone, goal hit, badge earned, birthday, month wrapped. Percentages, days and counts only, never naira amounts.
3. Each card carries automonie.com and the user's invite code; count installs per code on the server (S6).

## Part H: Savings and investment apps (new, logic track)

This touches categorisation, so do it on the logic track, not inside the UI parts, and list every rule you add.

Money a user moves to PiggyVest, Cowrywise, Risevest, Zedvest (Zedcrest), Bamboo, Kuda Save, OPay Owealth, Palmpay CashBox, bank savings pockets and similar is still the user's money. It is not spending and it is not income when it comes back.

1. A maintained list of savings and investment apps with their payment names and sender IDs, editable from the admin page (Part F). Start with the apps above plus the user's own bank's savings pockets.
2. A debit to one of them is "Moved to savings or investments". It does not count as spending, is excluded from category spending charts, does not reduce safe to spend as an expense, and counts toward a "Saved this month" figure.
3. A credit from one of them is "Back from savings or investments". It is not income and does not raise average income in the Income report.
4. Only a credit whose alert text clearly says interest, returns or dividend counts as "Interest and returns" income. The rules read that from the alert text; AI never decides it.
5. Per app, keep a "Put in" figure: money moved in minus money taken out, from the user's own alerts. Label it "Put in", never "Balance" or "Worth", because we cannot see returns or market value. Optional: the user can type their current balance by hand, labelled "You entered" with the date.
6. Dollar platforms (Risevest, Bamboo and others): record the naira that left the bank only. No conversion, no dollar figures worked out by us.
7. Auto-save debits (PiggyVest card debits, daily or weekly) are recognised as the same kind of move, and repeated ones are grouped in Money as "Auto-save to PiggyVest, 12 this month".
8. Insights: "You moved 18% of income to savings this month" and a Savings and investments card on Plan listing each app with "Put in" totals. Share cards may show the percentage, never the amount.
9. Edge cases to test: a PiggyVest withdrawal that lands in an OPay wallet then the bank (count once); a failed or reversed savings debit; an emergency withdrawal with a fee; an Ajo or contribution group that pays out (not income from an app, confirm with the user); a loan disbursed by a fintech that also offers savings (loans are phase 3, so leave it in Quick look for the user to decide).

## Not in this round

Sign-in with code, PIN and 2FA (J1 to J6), loans and debts (L1 to L18), full content admin (T1, T2, T5, T6), unlockable avatar items (A5), avatar on all card art and stickers (A12, A13). Do not start these.

## When you finish each part

- Screenshots of changed screens in Dark, Light and Teal on a real Android phone, texture applied.
- Part A: cold start time on a release build, with and without cache.
- Part C: a list of every scheduled push with its time and one sample.
- Part H: the rule list and the test cases with results.
- Anything that could not match the board, and why.
- Confirm no copy rule was broken: search the diff for emoji, the em dash character and "Transfer".

## Standing constraints this round inherits (filed 21 Nov 2026)

- **There is still no reliable external cron.** Round 10's journey scheduler decides a user's moment on demand when the app asks, precisely so nothing silently stops. Part C's calendar (daily 8 pm, Sunday 6 pm, 1st 9 am, 15th noon) needs a trigger that actually fires: say which mechanism each scheduled item uses, and what happens when it does not run.
- **Server push cannot be masked today.** Round 12 Part B found the server builds notification text without knowing the user's hide setting, so "no amounts on the lock screen when hide mode is on" needs that gap closed first: either the setting reaches the server or amounts stay out of push text.
- **Nothing from Rounds 11 or 12 has run on a device.** No part has device screenshots, and Round 12's screen-matrix script has never been executed.
- **Sharing earns no XP** because the server never records a share, which Part G's invite-code counting will have to deal with anyway.

## Part A progress note (21 Nov 2026)

Built in the mobile repo, one commit. Design canvas "Loader with content" board read and followed (avatar, greeting, streak chip, one rotating card, progress line, background texture applied as on other screens).

**What was built**
- Cached Home, per account: `src/lib/homeCacheCore.ts` (pure, tested) and `homeCache.ts` (MMKV). Key is `home-v2:<userId>` and the record also carries the owner id, so a record is refused for anyone else. Read is synchronous, so the first frame already has it. The transaction list now also hydrates synchronously (`txnStore.hydrateSync`), so cached Home does not flash a skeleton or the empty first-run state.
- Loader with content: `src/components/LoaderContent.tsx`, `src/lib/loaderView.ts` (pure), `src/lib/loaderTips.ts` (32 tips, stable ids, plain strings, tested for length, emoji, em dash and naira amounts). It shows only when Home has no cached summary and the list is still loading. No delay is added anywhere.
- Moments: birthday (only when saved), payday (needs `salaryToday`), streak milestone (7, 30, 60, 100, 365), last day of month. Same layout, different accent and art.
- Rotating card: money tip, a count-only teaser ("N transactions need a quick look") and the current announcement title. The seed advances on the device each time the loader shows.

**How staleness is shown** (`FreshnessBar`, `freshness()`)
- Cached Home always carries a thin bar. While the refresh is in flight: sweeping bar and "Updating. Showing numbers from 3 hours ago." Reduce motion: still bar, same words.
- If the refresh fails: a warning-surface line, "Couldn't update. These numbers are from 2 days ago.", with a 44 px Try again.
- A cache from a previous calendar month is not drawn at all (safe to spend and bills due would be wrong), and a record dated in the future is ignored. Both fall through to the loader.

**Per account and sign-out**
- Per-account key plus owner check, tested (`scripts/home-cache.test.ts`).
- Sign-out (also the 401 handler) now calls `clearAllCache()` and `resetTxnStore()`. This also closes an existing gap: the old `home-v1` key and the transaction list cache were one blob for whoever was signed in and were never cleared. `home-v1` is removed on first run.

**Hide mode**: the loader draws no amounts. Cached Home draws through the same `Amount.tsx` and `useMoney()` path, and `ThemeProvider` renders nothing until the saved hide setting has loaded, so the first frame of cached Home is already masked. Not checked on a device.

**Checks**: `npx tsc --noEmit` clean; `expo lint` 0 errors (11 old warnings, none in these files); contrast audit 444 passed on Dark, Light and Teal (11 new rows per theme for the loader and freshness bar); `home-cache.test.ts` 18 passed; `loader-view.test.ts` 119 passed.

**Cold start**: not measured and no number claimed. I cannot run a release build from here. What the change does to the path: one synchronous MMKV read of one record plus the existing list cache at Home mount (both already in memory-mapped storage), no new network call before first paint, no timers, and the loader is a stand-in for waiting that was already happening. The intro splash still plays on first launch only. Cold start with and without cache must still be measured on a release build (brief's "when you finish" list).

**Not done / differs from the board**
- "Long sync" loader: there is no server or store signal for a bank sync in progress, so the loader appears only when there is no cache. Cached Home with a slow refresh stays on the Updating bar. A sync signal would be needed to do more.
- Progress line is indeterminate, because there is no honest percentage. The board shows a filled 64 percent bar.
- "Updating from N banks" uses the detected accounts count once known, otherwise "Getting your money ready". On a true first open the count is not yet known.
- Payday moment needs `salaryToday`; Home does not compute it before the list loads, so on the loader it is off (the birthday, milestone and month-end moments work). Wire it when Part F or a cached transactions read allows.
- Screenshots on a real phone in all three themes: not done (nothing here has run on a device).
- Diff searched for emoji, the em dash character and "Transfer" in the new copy: none (em dash check is in the tests; the word Transfer appears nowhere in new files (one tip said it; reworded)).

## Part B progress note (22 Nov 2026)

Built in the mobile repo, one commit (`3305612`). The "Avatar builder v2" and "Onboarding 4: avatar" boards were read from the design canvas and followed. Nothing in the backend changed: no mood needs a server field.

**What was built**
- Builder (`src/app/avatar.tsx`): pinned preview, the five moods to try, tabs Face, Hair, Outfit, Extras, Background, shuffle top right, sticky Save above the nav inset, texture applied. "Start from a look" sits at the top of Face. Hair tab has style, colour, and headwear (headwrap, gele, hijab); Extras has cap, earrings, headphones, glasses.
- Parts (`src/components/avatarParts.tsx`, pure SVG, 48 box, Soft Clay): hair low cut, afro, locs, braids, bun, bald fade; headwear cap, headwrap, gele, hijab; facial hair stubble, moustache, beard; outfits tee (the old default), hoodie, corporate, Ankara shirt; earrings, headphones, glasses; scarf and party hat. Deep skin tones draw the face features light so eyes and mouth stay readable.
- Eight starter looks and Shuffle (`lib/avatar.ts`). Avatars saved before this round still load (new fields default).
- Onboarding: optional avatar step right after the name step ("Pick a look", shuffle, Customise, "This is me", Skip). A skipped one returns in Finish setting up. Customise saves first and the step reloads it, so it never overwrites the builder's version.
- Moods are layers (eyes, brows, mouth, cheeks, a sparkle or confetti in the background), not five avatars. Home, You, the loader and empty states (Money list, no insights, no bills) draw the current mood.
- Streak freeze: scarf on the day a free freeze saved the streak. Birthday: party hat all day, only with a saved birthday.

**Where the mood is read from** (`lib/avatarMood.ts`, pure, 67 tests in `scripts/avatar-mood.test.ts`)
- Order: Party, Proud, Concerned, Happy, Calm.
- Concerned reads `homeStatus()` (`lib/homeView.ts`), the same status the hero, slim bar and Plan use: "Getting tight" or "Over". It is not recomputed. A test proves a huge week of spending with status On track is not Concerned.
- Happy compares this week's expenses (Monday to today, expense rows only) with the server's `dailyAllowance` (from the Home summary, the number safe to spend is built from) times days into the week. It needs at least one expense this week and no tight or over status.
- Party: `isBirthdayToday` (false with no saved birthday, tested) or a salary detected today by `detectSalary`. Proud: a goal reached, a streak of 7, 30, 60, 100 or 365 today, or a badge earned today.
- Home publishes the decision once per day to `avatarDayStore`; the loader and You read it, and it is cached on the device for the day so a cold start shows the right face.
- The Concerned face (raised brows, inner end never lower, small mouth, no frown) is data in `lib/avatarFaces.ts`, and a test fails if it turns sad or angry.

**Differs from the brief or the board, and why**
- **A9, notification large icon: not done.** Local notifications in the app are only daily reminders. Recap and celebration pushes come from the server, and Android's large icon needs an image URL the phone fetches; the avatar exists only on the device, so it would have to be rendered to a PNG and uploaded first. That is a design decision for a later part.
- **Tap on Home (A7) vs deliberate Round 12 Part D code.** The Home avatar already opens You. On Home only, a tap now toggles the one-line note; the note carries a 44 px "Open You" link, so You is one tap further. Other tabs unchanged. Without a saved avatar the tap still opens You.
- "Badge earned that day" is read from badges Home can prove (7 and 30 day streak, goal set, goal hit, budget set). Badges is kept on the phone, not on the server, and carry no date, so the phone stamps the day it first sees each one (first look counts as old news). Sorting, tracking, recap and share badges need counts Home does not load, so they do not make a Proud day yet.
- Payday uses the existing `detectSalary` (a large deposit, categorised Salary or at least half of stated income, or at least 30,000). It can call a large non-salary deposit payday.
- The avatar does not follow the account to a new device (still AsyncStorage per account).
- Board shows locked "sunglasses unlock at a streak" (A5): not in this round, not built. Onboarding board has no big preview; one was added so Shuffle shows its result.
- Tab label is "Background" (the board's "Back" is truncated).

**Art: drawn vs what a designer should replace**
- All parts above are drawn and were checked in a rendered contact sheet (all moods on a light and a deepest skin tone, every hair, headwear, outfit, extra, the eight looks). I would still ask a designer to redo: the **gele** (a single fan wing, reads as a headwrap with a bow at small sizes), the **hijab** (one flat drape, no folds), **locs** (stroke-drawn, uniform), **Ankara print** (a handful of dots and diamonds, not a real wax print) and the **stubble** (a faint overlay). Mood differences are small at 36 px in the builder row; they read at 48 px and up.
- Not drawn: other facial hair shapes, more headwear (kufi, durag, turban), more outfits (agbada, school uniform, NYSC), glasses shapes.

**Checks**: `npx tsc --noEmit` clean; `expo lint` 0 errors (11 old warnings, none new); contrast audit 486 passed on Dark, Light and Teal (14 new rows per theme); `avatar-mood.test.ts` 67 passed; `onboarding-flow.test.ts` and `profile-view.test.ts` updated and green. No emoji, em dash or "Transfer" in new copy. Reduce motion: the avatar and moods are still art, with no animation added.
**Not done**: screenshots on a real phone in Dark, Light and Teal (nothing has run on a device); the builder and Home flow were type-checked and the art rendered in a browser, but the screens themselves were not run. No push, no EAS build, no OTA.


## Part C progress note (22 Nov 2026)

Built in both repos, one commit each (backend `financial-app`, mobile `finpilot-mobile`). The design canvas was opened and read (Insights tab, Home v2, "Month wrapped moment"). It has no dedicated recap-story board, so the story look is the Ankara Pop circle art of the "Month wrapped moment" board over the fixed dark story ground; the swipeable Home card follows the Home v2 board's "INSIGHT 1 OF 3" card.

### What actually fires these (the hard question, answered first)

There is no reliable external cron. The only clock that exists is the hourly job `/api/cron/nudges` (an external cron if the owner has set one up; otherwise the in-process `setInterval` stopgap, which runs hourly from boot and only while the Render process is awake). Neither can hit "6 pm" to the minute. So every scheduled item is split in two:

1. **The card is computed on demand, and that is the guarantee.** `GET /api/insights/calendar` works out from the server clock which items are open (each opens at its slot and stays open for days), builds them from the user's own rows, and returns them. The app asks on Home, Insights and when it returns to the foreground. No job has to have run. A missed scheduler costs the push, never the insight.
2. **The push is a bonus from the hourly job.** `runInsightCalendarPush` sends it on the first run inside the item's push window (the slot hour to 10 pm that day; for a salary credit, its first 24 hours, 8 am to 10 pm). "6 pm" therefore means "the first run from 6 pm". If no run lands in the window the push is simply never sent, and it is not retried the next day, because a Sunday recap pushed on Monday is stale.

**Honest limit:** with no external cron set up, pushes depend on the Render process being awake at that hour. That is the owner's setup to do (an hourly call to `/api/cron/nudges` with `CRON_SECRET`); until then expect the cards to be reliable and the pushes to be best effort. The calendar does not pretend otherwise. The one item that truly needs the clock is the daily 8 pm line; with no run it appears as a card from 8 pm until noon the next day when the app is opened.

**One push a day, no second limiter.** Every scheduled insight claims the same `PushDay` ledger (unique on user + Lagos day) as the first-month journey and the nudge engine, through one shared function (`lib/pushLedger.js`; `claimPush` in `server.js` is now a thin wrapper over it). Quiet hours reuse `journey.inQuiet` (the shared floor plus the person's own window). The job order is journey push, then the insight calendar, then the nudge engine, so on a Sunday evening the recap wins over a generic nudge, and the journey wins over both for new accounts. The nudge engine's own `weekly_recap`, `month_start` and `payday_detected` are switched off in `nudgeUser` (the calendar owns them, so nobody gets the same thing twice). The old `runWeeklyInsightPush` is removed (its Sunday 6 pm slot is the weekly item now).

Quiet hours: the shared floor is 10 pm to **8 am** (journey `QUIET_FLOOR`), one hour stricter than the brief's 7 am. No slot in this calendar falls between 7 and 8 am, so it makes no practical difference; I kept one floor for the whole app rather than a second one here. Lock screen: no scheduled push contains a naira amount at all (stricter than "none when hide mode is on"), enforced by `validateItem` in code and tested.

### Every scheduled item

| Item | Time (Lagos) | Trigger | Card open for | Sample message | If the trigger never runs |
|---|---|---|---|---|---|
| Daily line (opt-in, off by default) | 8 pm, push window to 10 pm | clock, hourly job, only for people who turned it on | 8 pm until noon next day | "1 spend today, in Transport." | No push. The card shows from 8 pm when the app is opened. Nothing is said on a day with no spends. |
| Weekly recap | Sunday 6 pm, push window to 10 pm | clock, hourly job | Sunday 6 pm to Thursday 6 pm | "Your week in money": "Transport took 57%, food is up 125%. You spent 163% more than the week before. Tap to see where it moved." | No push. The card and the dot on Insights are there from Sunday 6 pm, built from the week ending that Sunday (stable if opened on Wednesday). |
| Monthly recap | 1st, 9 am, push window to 10 pm | clock, hourly job | 1st 9 am to the 8th | "October recap": "October is done. You spent 44% more than September. Tap to set a plan for November." | No push. Card and dot for 7 days. |
| Mid-month check | 15th, 12 pm, push window to 10 pm | clock, hourly job | 15th noon to the 18th | "Halfway through the month": "At this pace the money runs out about 3 days early. Tap to see what to trim." (or "You are halfway through the month and on pace. Keep it up.") | No push. Card for 3 days. |
| Payday read | when a salary credit lands | event: the credit itself (found by the hourly job within 24 h, or by the app on open within 72 h) | 72 hours after the credit | "Salary in": "Here's your plan for this month. Bills, savings and spending, worked out for you." The split is in the card data and drawn with Amount.tsx. | The push is late or never. The card is on Home and Insights for 72 hours from the credit. A real-time push on arrival would need a hook in the ingestion path; not built (the hourly job is the stopgap). |
| Good-day note (business and daily earners) | after 5 pm, push window to 10 pm | event: today's business income at least 20% above the 7-day average, with at least 3 earning days in that week | that evening to 10 am next day | "Good day for the business": "Sales are up 200% on your 7-day average. Nice one." | No push. The card shows when the app is opened that evening. |

Payday rules decide the numbers, not AI: bills known in the next 30 days first, a savings suggestion of 10% of the salary (to the nearest 500, cut to nothing rather than squeezing spending below 25% of the pay), the rest to spend, per-day figure over 30 days. A "salary pattern" credit is one categorised Salary or Allowance, one whose description says so, or one within 15% of the amount and within 4 days of the same day of the month in at least two earlier months. A gift or a one-off transfer is not payday.

### The other six items

- **Quiet rules (I11):** one a day (ledger above), quiet hours (shared floor plus the person's own window), and no bad news without a next step. The last is a code rule, not a promise: every item has a tone, and `validateItem` drops any "bad" item that lacks a next step and a place to go. All five bad-news templates (weekly up 25% or more, month up 10% or more, money running out, money used up, tight payday) carry one, and a test fails if one does not. An item that fails any copy rule (emoji, dash, amount, the word Transfer) is dropped, never sent.
- **Recap circles as stories (I5):** `recap.tsx` now plays `StoryViewer`: a progress bar with one segment per slide, tap right for next and left (30%) for back, hold to pause, swipe down or flick to close, Ankara Pop art, a close button. Unseen recaps keep the coloured ring and seen ones go grey (already in `HomeStories`; unchanged). Reduce motion or a screen reader: nothing advances by itself, the bar is still, and a screen reader gets explicit Previous and Next buttons. The last slide never auto-advances (it holds the share button). The rules are in `lib/storyPlayer.ts`, tested.
- **Insights tab dot (I6):** amber dot (warning token) on the tab while a weekly or monthly insight is open and unopened. The server decides (`insightSeen` per user per type and period); opening Insights posts `/api/insights/seen`, clears it at once, and a read in the next 5 seconds cannot bring it back. A failed read never invents a dot.
- **Comparisons (I18):** `GET /api/insights/compare`: this period vs last (this month so far against the same days of last month, so a part month is never judged against a whole one), this month's average day vs the 3-month average, weekends vs weekdays. Own history only: the module takes one person's rows and nothing else, and a test fails if it could reach another user's data or if any text mentions other people. Text is percentages; the figures are drawn through `Amount.tsx`. A comparison with a thin side is left out, never guessed.
- **Feedback (I19):** "Useful" and "Not for me" on every scheduled card, Home card and the comparisons card. Stored per user and per type (`insightFeedback`); the second "Not for me" hides that type from cards, the feed and pushes. Useful does not undo a strike. The reply says so and where to undo it; Settings, Notifications lists hidden types with a Show button (`DELETE /api/insights/feedback/:type`).
- **Home set (I4):** `HomeInsightCard` is now a swipeable "INSIGHT n OF 3": open scheduled insights first, then the feed, never a hidden type, each with its feedback row, a bad-news card showing its next step as the tap line.

Settings: Notifications now has the "Daily line at 8 pm" switch (off by default) and the old "Weekly recap" row is "Recaps and payday read" (the `recap` category switch). **Behaviour change:** the weekly insight used to follow the `spending` switch and the payday nudge the `tips` switch; all scheduled insights now follow `recap`.

### Checks

- Backend `npm test`: 76 of 76 files pass. `lib/insightCalendar.test.js` has 93 checks: slots and windows in Lagos time, every builder, the copy rules on every item, quiet hours (11 pm, 3 am, 7:30 am, a wider personal window), priority, once per occasion, the one-push-a-day rule across the journey scheduler, the calendar and a nudge (both orders, and four sources racing: exactly one wins), a week of mixed sources gives seven pushes, and the two-strikes rule (one strike keeps it, Useful is not a strike, two hides card and push, other types unaffected, unknown type refused).
- Mobile: `npx tsc --noEmit` clean; `expo lint` 0 errors (the same 11 old warnings, none new); contrast audit 535 passed on Dark, Light, Teal and the fixed story ground (49 new rows); `scripts/insight-schedule.test.ts` 49 passed (Home set, dot, feedback wording, comparison rows, story rules); the earlier Part A and B tests still pass.
- Diff searched for emoji, the em dash character and "Transfer" in new copy: none (the word appears only in code that excludes the Transfer category and in tests that check for it).

### Not done, not verified, and why

- **Nothing here has run on a device or against a real database.** The server was syntax-checked and the pure logic is tested, but the new endpoints (`/api/insights/calendar`, `seen`, `feedback`, `compare`) and `runInsightCalendarPush` were not exercised against MongoDB, and the screens (story, tab dot, Home set, Insights sections, settings) were type-checked and linted, not run. No screenshots in Dark, Light or Teal.
- **Real-time payday push** is not built (needs a hook in ingestion); the hourly job and the on-open card cover it.
- **The daily "New transactions added" summary also goes at 8 pm** and is not in the `PushDay` ledger (it is a transaction notice, not an engagement push), so an opted-in person can get both at 8 pm. Left alone on purpose; say if the two should be merged.
- The mid-month "runs out early" maths is a simple pace estimate from rules (money left over spend per day so far), not the Plan screen's forecast; with no stated income it only compares the person's own pace with last month's.
- Scheduled copy is in code (`lib/insightCalendar.js`), not editable from the admin yet (Part F).
- A9 from Part B (avatar as the notification large icon) is still not done.
- No push, no EAS build, no OTA, nothing run against production. Parts D to H not started.

## Part D progress note (22 Nov 2026)

Built in both repos, one commit each. The Money search and context lines are drawn from the existing Money screen, so no new board was needed; the design canvas was not re-opened for this part.

**What each line reads from**
- **One merchant key, stamped by the server.** `backend/lib/rowIdentity.js` stamps every row of `GET /api/transactions` with `merchantKey`, `merchantName` and `personName`. The key is `merchantKey.merchantGroupKey`: the catalogue brand slug when the narration matches any catalogue entry (subscription or shop, so Chowdeck as well as Netflix), else `deriveCategoryKey`, the categoriser's own key. The phone has no matching rule of its own. `subscriptionKey` was not enough on its own: it only knows subscription brands, so a shop like Chowdeck would not have collapsed.
- **Person test.** `personName` is set only when `personName.isPlausiblePerson` says yes (and the name is not the account holder's). A bank or shop gets a merchant key or nothing, never `personName`. A person row carries no merchant key.
- **Money, "3 Chowdeck orders this week"** (`src/lib/contextLines.ts`, `moneyContextLine`): expense rows with a key in the last 7 days (today and the 6 before, device time), grouped by `merchantKey`, top merchant with 3 or more. Noun is orders for Food, rides for Transport, else payments. Shown on the current month only, hidden while searching.
- **Transaction detail, "4th time this month at Chowdeck":** the server's `insightFeed.contextLine`, which already existed. It now counts by `merchantGroupKey` (it used raw `deriveCategoryKey`, so variants split) and the wording changed from "Your 4th X this month." Counts are within the Lagos calendar month and exclude Transfer, Sent to people and Other. Absent for a first visit.
- **Bills, "Up 500 from last time"** (`billChange`): the bill's amount against the latest expense to the same `merchantKey` inside 45 days (monthly) or 400 days (yearly). `GET /api/bills` now adds `merchantKey` from the bill name. Absent when there is no matching payment, no difference, the bill is paused, or the bill name does not key like the payment narration (a bill called "Rent" will not match "Transfer to Landlord Obi"). That miss is deliberate: absent beats guessed. The amount is drawn through `useMoney()`, so hide mode masks it.
- Rows cached on the phone before this build have no key, so no line and no group is made for them until the next fetch. Correct or absent.

**How search is scoped** (`src/lib/moneySearch.ts`, `MoneySearchResults.tsx`)
- Over the period in view (the month pill now stays on screen while searching). Chips and the filter sheet are not applied during search, because they are hidden while searching and an invisible filter would make numbers differ. Internal moves and failed rows are never results, same as the list.
- Results: Merchants (name, count, money out or in, a 6-bar trend of the period), People, Categories, up to five each, above the matching transactions. A merchant is also found by the words of any of its rows, so "n flx" finds Netflix.
- **Agreement with Money.** Every total is `totalsOf` over the group's rows, the same function that draws the Money in and Money out tiles. Tapping a result narrows Money to exactly those rows (`inFocus`), so the tiles show the same figure. A test proves it. They can only disagree if someone changes one of the two code paths, and the test would fail.
- **Differs from the previous behaviour:** search used to run over all time ("All time" eyebrow, month grouping). The brief says the period in view, so it now does, and groups by day. Switch the month pill to search another month.

**Not matched to the board / not done**
- The board's exact result-row look was not available to compare; it follows the Round 12 Money tiles and Round 11 row style (LogoTile, IconTile, card surface).
- The detail line count is the server's (Lagos month), the Money line is device time; both are WAT for Nigerian users but could differ for a user abroad.
- The trend bars are drawn without animation, so reduce motion needs no still version.
- No screenshots on a device (nothing from these rounds has run on one). No push, no EAS build, no OTA.

**Checks:** mobile `npx tsc --noEmit` clean; `expo lint` 0 errors (11 old warnings); contrast audit 556 passed on Dark, Light and Teal (7 new rows per theme); `scripts/context-search.test.ts` 35 passed (counts, variants as one merchant, people, agreement with the tiles, bill line edge cases); `money-view.test.ts` 62 passed. Backend `npm test` 77/77 files, including new `rowIdentity.test.js` and variant cases in `insightFeed.test.js`. No emoji, em dash or "Transfer" row title in the new copy.

## Part E progress note (22 Nov 2026)

Built in both repos, one commit each (mobile: card, rules, badge, tests; backend: the journey hold). No push, no build, no OTA.

**Crowding decision: the checklist takes over the overlapping journey moments while it is visible.** Home already has the journey card, the announcement slot, the Home insight card and Quick look. The checklist adds nothing to the hero area: it sits in the journey's own slot, directly above the journey card, as one compact card (progress bar, the next step, "See all steps"). While it shows:
- Journey day 2 "Teach it once" (fix a category, same job as "Sort Other") and day 3 "Set your first budget" are held. The phone asks `GET /api/journey/today?checklist=1`, the server drops those two moments from the pick (`journey.withoutChecklistOverlap`), and the phone also refuses them if an older server ignores the flag. A held moment is not consumed, so if the person closes the card, finishes it, or day 7 passes, the moment can still arrive inside its normal window.
- Day 5 "Any bank missing?" is not held: no checklist step is about banks, so nothing duplicates. The brief's wording named day 5 as overlapping; it does not, so it stays.
- Announcement slot, Home insight card and Quick look are untouched: they are not first-run jobs.
- The Profile "Finish setting up" list is a different list on a different screen and is untouched.
- Result: a person never sees "set a budget" in the checklist and as a journey card on the same screen, and at most one first-run card shows (checklist, or the journey card for a non-overlapping moment, which shows below it only for moments like day 5; day 1 and day 0 summaries still show as before).
- Tests: backend `journey.test.js` (79 pass; held pick on day 3 never offers a budget or fix-a-category card, a card already claimed today is not shown while held, day 3 is still served once the hold is off). Mobile `scripts/week-one.test.ts` (no frame has the checklist and an overlapping moment; the phone list is compared with the backend list when both repos sit side by side).

**Window and dismissal.** Sign-up time comes from the account id (an ObjectId carries its creation time, same trick as "Member since"), so no server change was needed. Visible on days 0 to 6, hidden from day 7, when dismissed, or when all five are done. If the id cannot be read the card stays away. State (dismissed, done steps, complete) is kept per account in MMKV, so Home draws or omits it on the first frame. Done steps latch: a budget from last month or a deleted card does not un-tick a step.

**How each step is detected (all real state, loaded on Home focus)**
1. Allow notifications: `Notifications.getPermissionsAsync()` is `granted`. Opens Setup check.
2. Sort Other: the on-phone sorted counter (`recordSorted`, called when a category is really saved from Money or the review screen) is at least 1. Also done if there are transactions and none left in Other (nothing to sort); with no transactions it stays open. This is the one soft rule: the counter counts any sort, not only rows that were in Other. Opens the review screen.
3. Set a budget: Home's budgets for this month, at least one. Opens Grow.
4. Build your avatar: a saved avatar config exists for the account. Opens the builder.
5. Share a card: a card record exists in the phone's shared-cards store, which is written only after a card image was captured and handed to the system share sheet. **The server records no shares (Round 11), and Android does not tell the app whether the person sent it or closed the sheet, so this means "opened the share sheet with a real card", not "delivered".** Stated that way in the code and here; it is not claimed as more.

**Celebration.** A step that turns done while Home is open or on return to Home gets a success haptic and the avatar in Proud for 4 seconds (`flashProud`, then the real mood returns). The face swap is a still change, so reduce motion needs no variant. The first look at the card celebrates nothing (what was already done is not news). All five gives the stronger haptic and the card switches to "All five done" until it is closed.

**Badge, through the existing badge engine.** New badge `week_one` ("Week one: finish all five Getting started steps in your first week") in `profileView` BADGES, earned by `earnedNow({ weekOneDone })`. `weekOneDone` is the `complete` flag the checklist sets only when all five are done inside the first 7 days, so it is genuinely earnable the way the other eleven are, and it goes through the same kept-badges store, shelf and "badge earned today" stamp that makes the avatar Proud. **No XP is paid.** The XP ledger is server-side and only pays for actions the server records; three of these five (notifications, avatar, share) live only on the phone, so the server cannot defend an award, the same reason `card_shared` has no award path. Not earnable after day 7 by design.

**Not done / not verified**
- No device screenshots (nothing from Rounds 11 to 13 has run on a device); the card is not on a board. It follows Round 11 card styling.
- The badge lives on the phone (kept list), like the other badges, so it does not follow the account to a new phone until the facts rebuild; `complete` itself is not rebuilt on a new phone.
- Existing accounts inside their first 7 days when this ships will see the card with whatever they have already done ticked, no celebration.

**Checks:** mobile `npx tsc --noEmit` clean; `expo lint` 0 errors (11 old warnings); contrast audit 574 passed on Dark, Light and Teal (6 new rows per theme); `week-one.test.ts` all pass; `profile-view.test.ts` updated for the new badge and passes. Backend `npm test` 77/77. No emoji, em dash or "Transfer" in the new copy.

## Part F progress note (22 Nov 2026)

Extend, not rebuild. Round 10 Part D's announcements system was kept whole.

**Reused as is:** the `Announcement` and `AnnouncementState` models, audience filter (`lib/announcements.js`), `GET /api/announcements/active`, seen/tap/dismiss, admin CRUD, audience count, test send, second-superadmin approval, end now, and `AnnouncementComposer.jsx` with its phone previews. Item 3 (replace the PIXLCO banner) was already done by Round 10: `import-legacy` turns it into an announcement. `/api/features` was extended, not replaced.

**Added**
- **Placement.** New `loader` channel (card on the Round 13 loader) next to `card` (Home banner) and `fullscreen`. `active` now returns `loaderCard` (`pickLoaderCard`). Full screen stays limited to outage, security and must update (Round 10 rule kept deliberately; the phone does not yet draw `loaderCard`).
- **Audience.** `newUserDays` (the composer ticks 7 for "first 7 days"), matched from `createdAt`.
- **Copy check** (`lib/copyCheck.js`, run inside `validate`, so create, edit, test and publish all hit it). Emoji and the em dash are blocked on everything; naira amounts are blocked when the announcement is marked `shareable`. Loader tips get the strict check too.
- **Feature flags** (`lib/featureFlags.js`, `FeatureFlag`, `GET /api/admin/flags`, `PUT /api/admin/flags/:name`). Modes: on, off, percent. Unset = on. Names: `r13_home_cache` (A), `r13_avatar_v2` (B), `r13_insights_schedule` (C), `r13_context_search` (D), `r13_week_one` (E), `r13_announce_loader` (F), `r13_share_cards` (G) and `r13_savings_apps` (H) reserved. `GET /api/features` returns `flags` resolved for the caller. **Percentage rule:** bucket = first 4 bytes of sha256(`flagName:userId`) mod 10000, on when below percent x 100. It depends only on the flag and the account id, so it is stable across opens; raising the percentage only adds people; each flag has its own salt.
- **Wired so far:** server side, `r13_insights_schedule` (the hourly insight push skips people the flag is off for), `r13_week_one` (the journey hold), `r13_announce_loader`. Phone side, `r13_week_one` gates the checklist card (`flagOn`). Flags only have effect where wired.
- **Loader tips editable.** `LoaderTips` row, `GET /api/loader-tips` (phone), admin GET/PUT (min 10 active, 120 characters, copy check, stable ids). No row = the built-in 30.
- **Audit log.** `AdminAudit`, written by the server for announcement create, edit, publish, delete, approve, end, import, flag changes and tip saves (who, when, summary, before and after). Append only: no route edits or deletes it and the model throws on update or delete. Each entry stores the hash of the one before; `GET /api/admin/audit-log?verify=1` reports a broken chain. **Honest limit:** this makes tampering detectable, not impossible; someone with direct database access can rewrite the whole chain, so keep database access to the owners. Writes are queued in one process; two server instances writing at once could fork the chain.
- **Admin page.** New "team" tab on `/admin` (`TeamControls.jsx`): announcements (the existing composer), flags, loader tips, audit log. Flags, tips and audit routes use `superAdminAuth`, which reads the role from the database user, so hiding the tab is not the protection. The existing announcement routes keep `newsletterAuth` (superadmins and newsletter editors); say if editors should be removed.

**Checks:** backend `npm test` 78/78 (new `featureFlags.test.js`, 50 checks: emoji, em dash, naira on shareable, new-user audience, loader pick, bucketing stability and spread, chain tamper detection, and a static check that every flag, tip and audit route requires `superAdminAuth` and none edits the log). Web `npm run build` passes. Mobile `tsc` clean.

**Not done / not verified:** nothing run against MongoDB or a browser. The phone does not draw `loaderCard`, does not fetch `/api/loader-tips`, and does not gate Parts A, B and D on their flags yet. The access test is static plus the shared middleware; no HTTP test with a real non-admin token. Role names: the app has `user` and `superadmin` only, so "admin" means superadmin.

## Part G progress note (22 Nov 2026)

Nothing here has been seen on a device or run against MongoDB. Checks: mobile `npx tsc --noEmit` clean, `expo lint` 0 errors (no warnings in touched files), contrast audit 574 passed on all three themes, `scripts/share-card-copy.test.ts` all green, backend `npm test` 79/79 (new `invite.test.js`, 16 checks).

**One share sheet.** `ShareSheet.tsx` (`useShareSheet()`): Story (9:16), Post (4:5), WhatsApp status, Save image. Every entry point Round 12 Part H listed now opens it: Insights personality and voice, Recap, Wrapped, Quests, birthday moment. A test fails if any other file calls `shareCardImage(` or draws a `<ShareCard>`. Two honest limits: Android does not let an app post to a named WhatsApp status, so that row hands the 9:16 image to the system sheet ("pick WhatsApp, then My status"); and Save image uses Android's folder picker (`Directory.pickDirectoryAsync`, no new native module, no storage permission), not the gallery, because `expo-media-library` is not in the binary. Re-sharing a saved card from My cards still goes straight to the system sheet, since it is an already-made PNG.

**Card family** (all on the one `ShareCard`, avatar drawn by the same `AvatarArt`): personality, weekly recap, month recap (the "month wrapped" card), year era, streak milestone, goal hit, badge earned, birthday, quests, voice. New specs in `shareCardCopy.ts`: `streakSpec`, `goalSpec`, `badgeSpec`, `birthdaySpec`, `badgeShareSpec`. The old `BirthdayCard` is gone; the birthday card is now a spec (Party face, hat). New share entry: "Share this badge" on an earned Profile badge (streak badges share as the streak card, Goal hit as the goal card, the rest as the badge card). A goal card never prints the goal's name or target, because the person's own words can carry an amount ("Rent 500k"). Streak is shown as "N days in a row", capped at 999.

**No amounts, including derivable ones.** The Round 12 test file is extended, not duplicated. `auditSpec()` fails a card on: any amount-like string; any number over 2100; a hero that is not a plain percentage or count; words naming a total ("total", "balance", "spent", "saved", "worth", "income of", with "of income kept/spent" the one allowed pairing); any chart, axis, series or total field; days tracked outside 0 to 999. It runs over every kind in the family, and the test proves the audit catches each failure. A source scan also asserts `ShareCard.tsx` and `ShareSheet.tsx` never touch `Amount`, number formatting or the ₦ sign, and that the card takes only a spec.

**Invite code design.**
- Generated on the server, never derived from the user id: 8 characters from a 31-letter alphabet with no 0, O, 1, I or L, drawn with bias-free rejection, stored once on the user (`inviteCode`, unique sparse index) the first time `GET /api/me/invite` is called, then stable for the life of the account. Duplicate draws retry.
- The card prints "automonie.com" and "Invite code ABCD2345". The code is typed by hand because an image cannot carry a link. Profile shows the code, a "Copy invite link" button and the counts.
- Link: `https://api.automonie.com/i/<CODE>` (`PUBLIC_API_URL`). It counts one open per visitor per day (salted hash of address and user agent, never stored raw; a refresh is not a second open), then 302s to `<SITE_URL>/download?invite=<CODE>`.
- Sign-up: `/api/register` and `/api/auth/google` accept `inviteCode`; the mobile register screen has an optional "Invite code" field. The code is held on the pending registration and written to `invitedByCode` only when the email is verified and the account is created. A code that is unknown, malformed, or the person's own is ignored without an error.
- **What is counted:** `opens` and `signups`. **What is not:** installs. Without Play Install Referrer (needs a native module, `expo-application` is not in the binary) the app cannot know which link brought an install, so an installs figure would be a guess. The Profile line says so in plain words. A sign-up is only attributed when someone typed the code or a future referrer fills it.
- **Not done, and needed to make attribution good:** (1) `automonie.com/download` (the site repo, untouched) must read `?invite=` and pass it into the Play Store link as `&referrer=invite%3DCODE`; (2) read the install referrer on first launch and prefill the field (needs `expo-application` in the next EAS build); (3) the web sign-up form and Google sign-in on mobile do not yet send `inviteCode`; (4) a rewrite so `automonie.com/i/*` reaches the API, so the link on the brand domain is the one that is copied; (5) the server still records no share event, so sharing still earns no XP.

**Avatar mood snapshot.** A card shows the face as it is at the moment the sheet opens, frozen into the PNG: `faceFor()` is read once (a ref, not live state), so nothing on the card or in a saved My cards image can change later. Celebration cards wear their own face regardless of today's mood (birthday: Party with the hat; goal, streak, badge: Proud), because that is what the card says. Every other card wears today's mood at share time. The mood name is kept on the My cards record as a label only.

**Open.** The avatar corner on illustrated cards (position over the picture, 40 px feed and 56 px story) and the two-line footer (site, then code) were sized by hand and never rendered; check all cards in feed and story on a phone. The Save image folder picker and the WhatsApp hand-off are untested on a device.

## Part H progress note (22 Nov 2026)

Logic track, built through the existing machinery: a new kind pair in `lib/txnKinds.js`, a branch in `lib/categorise.js` step 3, the app list as data (`data/savingsApps.json`, editable from the admin page), and the figures in `lib/savingsFigures.js`. No parallel classifier. Backend `npm test` 80/80, mobile `tsc` and `expo lint` clean (0 errors), web build passes. Not run against production, nothing pushed, no EAS build or OTA.

**The rules added** (each is a line in `lib/savingsApps.test.js`, 83 checks)
1. The list: 11 entries (PiggyVest, Cowrywise, Risevest, Zedvest or Zedcrest, Bamboo, Trove, Chaka, Kuda Save, OPay OWealth, Palmpay CashBox, bank savings pockets), each with payment names and sender IDs, and flags for dollar platform and "also lends". Names are plain text (escaped, spaces made flexible, 4 to 40 characters), never regular expressions, so an admin typo cannot make a wide or slow pattern.
2. Multi-product brands (Kuda, OPay, Palmpay) match only on a savings product name ("kuda save", "owealth", "cashbox"), never the bare brand. Bamboo and Trove match only with a product word, so "Bamboo Restaurant" stays spending.
3. A debit naming an app becomes `savings_out`: "Moved to savings or investments". Not spending, left out of category charts and the income and expense totals (those read `type` income and expense only), counted in "Saved this month".
4. A credit naming an app becomes `savings_back`: "Back from savings or investments". Not income.
5. A credit naming an app whose text says interest, returns, dividend or investment returns stays income, category "Interest and returns" (OWealth keeps its own "OWealth Interest"). The words are read from the text; "returned" is a reversal, not returns; a maturity payout that does not say interest is money back. AI is not involved anywhere.
6. Precedence: failed, then reversal, then loan, then savings. A reversed or failed savings debit never becomes `savings_out`; a loan word or a known lender beats savings, so a fintech disbursement is never swallowed (it stays `loan_in` or, if unrecognised, unplaced in Quick look).
7. A fee, penalty or charge on a savings app stays spending (a real cost).
8. Auto-save debits (auto-save, auto-debit, scheduled, recurring, daily, weekly, monthly) are the same kind with an auto flag; two or more in a month group as "Auto-save to PiggyVest, 12 this month" (`autoSaveGroups`).
9. Ajo, esusu, thrift, contribution or cooperative credits with no app named are never savings or interest: they stay "Other Income", guessed, so they sit in Quick look for the user to say what they were.
10. A user rule and a contact label still win (steps 1 and 2 of categorise); own-account internal transfers still win over this branch.
11. The app's own alert and the bank or wallet row for the same withdrawal (same amount, within 3 days, same app) count once, the bank or wallet row kept. A savings debit that bounced (a reversal naming the app) takes away from Put in.
12. `behaviourMatrix` agrees: a credit from an app is an own move, app interest is income (it used to read every OWealth credit as income).

**Put in.** Per app: moved in minus taken out, from the user's own alerts, never shown below zero (`takenOutMore` says so in words). Labelled "Put in"; a test fails if a figure is called balance or worth. Dollar platforms carry the naira that left the bank only, with a note, and no dollar or conversion field exists. A hand-typed balance is stored apart (`PUT /api/savings/entered/:appId`), returned as "You entered" with its date, and never added to or compared with Put in. Plan shows the card (`SavingsCard`).

**Insights.** Feed line "You moved N% of your income to savings this month" (a percentage only, from net moved over month income, capped at 100, only with income and a positive net), kind `savings`, hideable like other kinds. Share cards were not changed.

**The nine items in the brief**
1 List and admin page: done (Admin, Team, Savings apps; audit logged; reset to the starting list). 2 Debit kind: done. 3 Credit kind: done. 4 Interest: done. 5 Put in and You entered: done on the server and the Plan card; the phone has no entry field yet. 6 Dollar platforms: done. 7 Auto-save grouping: figures done (`autoSaveGroups`); the grouped row in the Money list is not drawn yet. 8 Insight and Plan card: done; the share-card percentage is not added. 9 Edge cases: below.

**Edge cases (tests, all pass)**
1. PiggyVest withdrawal into an OPay wallet then the bank: four rows (app alert, OPay credit, OPay debit to own bank, bank credit). The last two are an own-account pair and sit in no total; the app's own copy is ignored; taken out is 50,000 once, put in is 30,000 after an 80,000 deposit. Not covered: if the OPay hop was never imported, the bank credit reads "from ONUKOGU ... OPay" with no PiggyVest in the text and can still look like income. That is the Round 12 Part G one-sided self-transfer gap, unchanged.
2. A failed debit becomes `failed`; a reversal credit stays `reversal` and nets the debit to zero Put in.
3. Emergency withdrawal with a fee: the credit that arrives is money back; the fee is spending. Put in falls by the net received, so a withdrawal that loses principal to a fee understates what left Put in. We cannot see the gross.
4. Ajo or contribution payout: not savings, not interest, left as unplaced "Other Income" for the user. The existing ajo card only asks about money sent, so no new question card was added; the row shows in the "needs a category" count.
5. Fintech loan: `loan_in` (known lender or loan word, including next to a savings word); a loan repayment stays `debt_repayment`; the bare brand never matches. Loans stay phase 3.
The brief's list has five cases under item 9; the other checks (auto-save, dollar, entered balance, insight, list rules, safe to spend) are in the same test file.

**Knock-on figures that move** (deliberate)
- Safe to spend (Home, Plan and Cashflow share `computeSafeToSpend`): savings no longer count as spending, but the money has left the account, so the net moved this month is its own line, "Minus what you moved to savings" (or "Plus what came back from savings"). A debit to savings gives the same safe to spend as before; only the "spent" line is lower. What changes is credits back: before, a withdrawal was income and only raised the figure when income beat the stated monthly income; now it always adds. A user with a large withdrawal sees safe to spend rise.
- Income report and average income: `savings_back` is no longer income, so averages fall for anyone whose withdrawals were counted as income. Interest and returns still count.
- Category charts and totals: `savings_out` is no longer in the Savings slice or any spending total.
- Archetype (mobile): the Ajo reading read the Savings category among expense rows and would have gone to zero; it now adds `savings_out` rows. "Kept" rates (voice, recap) rise by what was moved to savings, which matches the brief.
- There was no "Saved this month" figure before; the only older savings signal was the Savings category.
- Existing rows are not touched until the user runs the reclassify-kinds route or a rescan; new alerts and imports pick the kind up at once (the three server call sites already use `classifyKind`). OPay statement OWealth churn is still marked internal by the statement parser and so is not counted in Put in.
- Flag `r13_savings_apps` hides the card and the insight only; rows already classified keep their kind, because reverting them would put savings back into spending.

**Left for later:** the "You entered" field on the phone, the grouped auto-save row in the Money list, a percentage on share cards, and a rescan of old history.
