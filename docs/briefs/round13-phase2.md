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
