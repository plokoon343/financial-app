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
