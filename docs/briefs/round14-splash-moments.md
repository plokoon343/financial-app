# Round 14: Splash, moments and more UX (21 Nov 2026)

Owner: Plo. Repos: finpilot-mobile and financial-app. Model: Sonnet. Start after Round 13 (phase 2) is committed. Work part by part, one commit per part, in the order below.

## Source of truth

- Design canvas: Automonie UI Direction, row "Splash screens, moments and more UX": Splash Dark, Splash Light, Splash Teal, Moment: payday, Moment: month wrapped, Transaction detail v2, Notification centre, Widget and app shortcuts. Read the texture note beside that row.
- Idea bank: Automonie Improvements Idea Bank, section U (U1 to U15).
- Read both with the Artifact tool, not a web fetch. Board wins on look, this brief wins on behaviour. Anything that clashes with deliberate code: stop and list it first.

## The texture

The boards use a drawn stand-in. Use the real file from the website repo, `assets/texture.png` (440 x 440 px), copied into the mobile assets. Match the website:

- Dark and Teal: texture tiled at 300 px under a deep teal tint, about `rgba(5,30,28,0.7)` to `rgba(5,30,28,0.8)`, or the teal gradient `rgba(14,124,127,0.78)` to `rgba(8,61,55,0.88)` on teal panels.
- Light: texture tiled at 320 px under `rgba(244,249,246,0.9)`.

Put these in the theme file as tokens (`textureTint`, `textureSize`), never hard-coded per screen. Keep it subtle on busy screens; never under amounts or body text without the tint.

## Rules for every part

All earlier rules hold: Naija English, Pidgin only as an optional celebration caption, no emoji, no em dashes in UI copy, never "Transfer" in row titles, Dark, Light and Teal on every screen, touch targets at least 44 px, contrast at least 4.5:1, still versions with reduce motion, no naira amounts on share cards, trust copy true in code, all amounts through `Amount.tsx` with hide mode, screenshots allowed by default, cold start under 2 s.

## Part A: Splash (U1)

1. Native splash (expo-splash-screen): app icon only, on the theme colour. Light and dark variants follow the system, as set in Round 11 Part B. Android does not allow more than this on the system splash.
2. First app screen while the saved theme and cached Home load: the board layout (mark in a rounded tile, wordmark, "Take control of every naira") on the texture with the active theme's tint. Cross-fade to Home as soon as it is ready. Never hold it longer than needed.
3. If the Round 13 cached Home is available, skip this screen entirely and open straight to Home.
4. Check: on each theme, kill and reopen the app. No frame in the wrong theme, no flash of a different colour.

## Part B: Moment screens (U2)

1. Payday moment: on the first open after salary is detected (Round 13 Part C rules). Ankara Pop header, avatar in Party mood, "PAYDAY, {date}", "Salary in, {first name}", "Your plan for this month is ready. Bills first, savings next, the rest is yours.", optional Pidgin caption "E don land" (off if the user turned Pidgin captions off). Buttons: See my plan, Go to Home.
2. Month wrapped: on the first open on the 1st. Days tracked, percentage saved, badges earned, last month's personality. Buttons: Play my wrap (opens the recap story), Later. No naira amounts.
3. Each shows once, is always skippable, and never stacks with another moment on the same open (priority: birthday, payday, month wrapped).

## Part C: Transaction detail v2 (U3)

Board layout: large LogoTile, merchant, amount, date and source account, one context line from rules ("4th Chowdeck order this month, 31,200 so far"). Rows: Category (tinted tag), Note, Receipt (Add photo, Plus plan), Split. One-tap actions: Always this category (creates the rule), Not mine (moves it to an "Ignored" list, undoable), Set a limit (opens a budget for that category prefilled). Footer: "From an SMS alert, See original alert" showing the raw alert text.

## Part D: Notification centre (U4)

Bell on Home opens a full list. Filters: All, To do, Insights, News. Unread dot, "Mark all read", an action button on items that have one (Keep or cancel, Sort now, Add an app). Round 13 announcements appear under News. Keep 90 days of history. The bell shows a dot when anything is unread.

## Part E: Widget and app shortcuts (U5, U6)

1. Android home screen widgets (use a maintained library such as react-native-android-widget with an Expo config plugin; report which and why):
   - Safe to spend: amount, status, per day, bills this week. Refreshes when the app syncs and at most every 30 minutes.
   - Hidden version: shows a masked figure and "Tap to open" when hide mode is on, or when the user picks it.
   - Quick add: Paste, Cash, Say, each deep-linking into the + flows.
2. App icon shortcuts (expo-quick-actions or equivalent): Paste a bank alert, Log cash, Quick look (with count), Hide amounts.
3. Neither may show amounts if the user has hide mode on.

## Part F: Split a transaction (U7)

Split one payment across categories (for example Food and Transport), amounts must add up to the original exactly; the app works out the last line as the remainder and blocks saving until it matches. "Split with friends" lets the user mark parts as other people's share. For now those parts are excluded from the user's spending; turning them into "owed to you" reminders is phase 3 (loans, L14), so store who and how much in a way that phase can use.

## Part G: Everyday polish (U8 to U13)

1. Undo (U8): every sort, delete, edit, ignore and rule creation shows a 5-second Undo snackbar.
2. Errors with a fix (U9): every error message says what happened and offers one action. Audit all current error strings and list them in the report with their new copy.
3. Amount keypad (U10): custom number pad for every amount field, live comma formatting, quick chips 1,000, 5,000, 10,000, no system keyboard.
4. Swipe actions on Money rows (U11): left for Category, right for Note, with a long-press menu offering the same so swiping is never the only way.
5. Quick hide (U12): double-tap the Home hero to toggle hide mode. Optional setting "Hide when phone is turned face down" using the accelerometer, off by default.
6. Pull to refresh on Home (U13): rechecks sources and shows one plain line ("2 new from GTBank" or "You're up to date").

## Part H: Offline and accessibility (U14, U15)

1. Offline (U14): cached Home, Money and Plan work with no connection. Manual entries and edits queue locally with a small "Waiting to sync" tag and sync when back online. The offline state from Round 11 Part B stays.
2. TalkBack (U15): every icon button, chart, avatar and amount has a spoken label ("Safe to spend, two hundred and twenty seven thousand, three hundred and twenty six naira"). Charts get a one-sentence summary label. Test the main flows with TalkBack on and report anything that cannot be reached.

## Not in this round

Sign-in with code and PIN, 2FA, the full new onboarding, loans and debts (phase 3), full content admin and unlockable avatar items (phase 4).

## When you finish each part

- Screenshots in Dark, Light and Teal on a real Android phone, real texture applied.
- Part A: a screen recording or frame-by-frame screenshots of a cold start on each theme.
- Part E: widget screenshots on the home screen.
- Part H: TalkBack findings.
- Anything that could not match the board, and why.
- Confirm no copy rule was broken: search the diff for emoji, the em dash character and "Transfer".

## Notes filed with this brief (21 Nov 2026)

- **Part E needs a native module**, so the widget and the app shortcuts can never reach phones by an OTA. They require an EAS build, and the library choice changes the runtime fingerprint.
- **Part A item 3 depends on Round 13 Part A** (cached Home). If that cache does not exist, the splash screen cannot be skipped, so these two parts must not be reordered.
- **Part H's offline queue touches ingestion**: a queued manual entry that syncs later must go through the same dedupe path as everything else, or a user who adds a row offline and also gets the bank alert ends up with two.
- **Round 12's screen-matrix script has never been run**, and several of this round's parts (the keypad, the widget, Transaction detail v2) are exactly the kind of dense screens it exists to catch.

## Part A progress note (splash, 22 Nov 2026)

Built in finpilot-mobile, committed there, not pushed, no EAS build, no OTA, no backend change. `npx tsc --noEmit` clean, `expo lint` 0 errors (11 warnings, none new), contrast audit 586 passed 0 failed, `scripts/last-user.test.ts` and `scripts/home-cache.test.ts` pass.

**Tokens.** `textureTint` and `textureSize` now live in all three palettes in `src/constants/colors.ts`: Dark and Teal `rgba(5,30,28,0.75)` at 300, Light `rgba(244,249,246,0.9)` at 320. `textureSize` is a number, so the palette type was widened for that one key. `assets/texture.png` in mobile was already byte-identical to the website's file (same md5, 440 x 440), so nothing was copied. New `TextureBackdrop` tiles it by hand (not resizeMode repeat, so tile size is the same on every Android version) and reads both tokens from the theme.

**First screen.** `BrandCover` (mounted in the root layout over the navigator) draws the board: mark in a 132 px rounded tile, "automonie", "Take control of every naira", on the texture. Ground is the theme canvas (the colour the native splash uses), the texture fades in over it in 240 ms, and the cover cross-fades out the moment auth finishes loading. No timer and no minimum time. Under reduce motion both fades are cuts. Deviations from the board, all for the theme system: tile is the `card` colour rather than white at 8%; ground is the theme `canvas` (Light `#f4f6fa`, not the board's `#f4f9f6`) so it matches the native splash; Teal uses the app's teal ground with the deep tint, not the board's `#0b6e71` gradient; the tagline is `textPrimary` because `textMuted` and `textSecondary` fail 4.5:1 on the lightest texture pixel in Dark and Teal.

**Skip when cached.** The cache alone could not skip anything: Home only renders once `/api/me` has returned a user, which is a network call (and a sleeping Render server). So the auth provider now keeps the last profile beside the cached Home (`lib/lastUser.ts`, MMKV, wiped by `clearAllCache` on sign-out) and starts a returning user already signed in, only when that same account has this month's cached Home. Then `loading` is false on the first frame, `BrandCover` renders nothing, and the user lands on Home. The token and `/api/me` still run on every launch, a 401 or 403 signs out as before, and a missing token clears the early session. One behaviour change to know about: a user who opened on cached Home no longer has their token cleared when `/api/me` fails for a network or server reason. Before, any failure cleared it. Users with no cache keep the old behaviour. On the first of a month the cache is dropped (Round 13 rule), so that launch shows the brand screen.

**Cost of the texture (not measured).** One 77 KB PNG, decoded once to about 0.8 MB and shared by the 6 to 12 tile views. I cannot measure a release cold start from here, so I give no number. The path that matters is that a returning user with a cache never mounts it at all, so their cold start gets no texture cost; the cost lands only on first run and no-cache launches.

**Not changed:** `app.json` (native splash light/dark pair from Round 11 Part B stays as it was, no native change, so this is OTA-able). The first-run `AnimatedSplash` keeps its animation and now sits on the texture too.

**Device checks still owed (Round 11 Part B's test has also never been run).**
1. For each theme (Dark, Light, Teal): set it, kill the app, reopen. Watch for any frame in the wrong theme or a colour jump at the native-splash handoff.
2. Teal cannot be followed by the native splash, which only knows the system light or dark. A Teal user on a Light phone will see the light native splash, then teal. Decide whether that is acceptable.
3. `android.backgroundColor` in `app.json` is a single `#0B0E11`. On a Light theme, check there is no dark frame between native splash and first paint. Fixing it needs a native build.
4. Returning user with a cached Home: confirm no brand screen at all and Home straight away. Then airplane mode on a cached launch: stays signed in on cached Home.
5. A user with no cache (fresh install after sign-in, or the 1st of the month): brand screen shows, then cross-fades to Home.
6. Reduce motion on: cuts, no fades.
7. Texture strength under the tint on a real panel in all three themes, and cold-start time on a release build against the 2 s budget.


## Part B progress note (moment screens, 22 Nov 2026)

Built in finpilot-mobile and committed there, plus one small backend change committed in financial-app. Not pushed, no EAS build, no OTA. `npx tsc --noEmit` clean, `expo lint` 0 errors (10 warnings, none new), contrast audit 601 passed 0 failed, new `scripts/moments.test.ts` passes, `birthday-view` and `home-cache` tests still pass. All OTA-able (no native change).

**The interruption order (one place decides: `lib/momentsView.ts` `decideMoment`, run by `components/MomentHost.tsx`).**
1. Full-screen announcement (outage, security, must update). A must-update or a security notice outranks a party, and Round 10 Part E already lets these pre-empt the journey card, so this keeps one ordering everywhere. The brief's own order (birthday, payday, month wrapped) is unchanged beneath it.
2. Birthday (Round 11 Part I).
3. Payday.
4. Month wrapped.
5. Journey card: inline, never takes the screen, but it now hides on an open where any of the above showed.
Birthday, payday and wrap wait while first-run setup is running (as the birthday always did); an announcement does not.

**One per open.** An open is a launch or a return to the foreground. `OpenSession.claim()` hands out one moment per open and refuses a second, and refuses any claim while a moment screen is still up. Closing the screen does not free the open. A moment that loses (birthday beaten by an outage notice, say) is not consumed: each screen writes its own "shown" key only when it appears, so the loser can still show on the next open. Announcement answers are awaited up to 2.5 s before deciding, so a late outage notice cannot arrive after a birthday and stack. After 10 s an open is left alone, so nothing pops up mid-use when slow data lands.

**Rerouted.**
- `AnnouncementHost` is deleted; `MomentHost` replaces it in `app/_layout.tsx` and still does the announcement fetch and foreground refresh. The announcement push now goes through the session.
- The Home effect that pushed `/birthday-moment` (Round 11 Part I) is removed from `app/(tabs)/index.tsx`; the host decides. Home's "days to your birthday" chip still opens the birthday screen on tap, which is a user action, not an interruption.
- `birthday-moment.tsx` and `announcement.tsx` release the session on unmount.
- `JourneyCard` hides when the session has shown a moment this open.
- The salary card on Home ("lock something away") is a different, inline surface and was left alone.

**Payday.** Reads `detectSalary` in `lib/salaryDay.ts`, the same detector Home's salary card, the avatar's Party mood and the loader use. Nothing new. Shown once per detected deposit (the hit id is the key). I could not find a separate "Round 13 Part C payday rule" on the phone; Part C's payday read is a server insight, and the on-device detector is the one every other payday surface uses, so I used that. Eyebrow is "PAYDAY, 25 NOV" from the deposit's own date.

**Month wrapped.** First open on the 1st, once per month. Days tracked from `archetypeStats`, personality from `computeArchetype` for last month, badges from the kept badge list on the phone, percentage saved from Part H's `/api/savings/summary`. That endpoint only knew "this month", which on the 1st is the new, empty month, so I added an optional `?month=YYYY-MM` (backend/server.js) and the response now echoes `month`. The phone ignores the figure if the echo does not match, so an older server leaves the saved tile out rather than showing a wrong 0%. Tiles are counts and a percentage only. "Play my wrap" opens last month's recap story; "Later" closes it (the recap stays in Insights).

**Pidgin caption.** No caption setting existed (the loader shows "E don land" unconditionally), so I added a "Pidgin captions" switch in Settings (default on, phone only). The payday moment respects it. The loader's caption does not read it yet; say if it should.

**Could not match the board, and why.**
- Title on month wrapped is "Your month in review", not "Your month in 6 slides": the recap's slide count varies, so "6" would not be true.
- Badges tile counts all badges earned so far, not only last month's (the phone keeps no earn dates for badges).
- Saved tile is omitted when savings figures are off for the person.
- Colours come from theme tokens, so Light and Teal differ from the dark-only board. All copy on the texture is `textPrimary` (the audited colour); the board's mint eyebrow and amber caption fail 4.5:1 on the lightest texture pixel, so eyebrow and caption are differentiated by weight and italic instead.
- Avatar is the user's own `UserAvatar` in Party mood, not the board's fixed drawing.
- Not seen on a device. No screenshots in the three themes yet.

**Owed.** Device pass in Dark, Light and Teal on both screens; kill and reopen to confirm each shows once; a day with an outage notice plus a birthday to confirm only the notice shows, then the birthday on the next open.

## Part C progress note (Transaction detail v2, 22 Nov 2026)

Built in finpilot-mobile and financial-app, committed in each, not pushed, no EAS build, no OTA. `npx tsc --noEmit` clean, `expo lint` 0 errors (10 warnings, none new), contrast audit 601 passed 0 failed, touch-target audit unchanged (31, none in these files), backend `npm test` 81/81 including the new `lib/ignoredRows.test.js`, mobile `scripts/txn-detail-view.test.ts` passes. New in the mobile build: `expo-file-system` and `expo-image-picker` were already in the binary, so this is OTA-able. Not seen on a device; no screenshots yet.

**The board.** Large `LogoTile`, merchant (full name, no cap), amount through `Amount.tsx`, "date, from {account}", one context line (the Round 13 Part D line). Card rows: Category (tinted tag), Note, Receipt, Split. Three one-tap tiles: Always {category}, Not mine, Set a limit. Footer "From an SMS alert, See original alert". The texture is not applied: the board has none on this screen and the texture note is about splash and moment screens.

**1. Where "Why this category?" went.** Inside the Category row, as a second line under the tag ("Why this category?" then your rule, a contact label, learned twice, the catalogue or "Our guess"), with the amber "Check it" button still on guesses, which opens the category picker. The `categorySource` data and `whyCategory.ts` are unchanged. The old separate "Always put X in Y" switch card is gone: the Always tile does the same job through the same `apply-rule` call Quick look uses.

**2. What "Not mine" means.** The row is kept and its `type` becomes `ignored` (original kept in `ignoredFrom`, amount sign untouched, `ignoredAt` stamped). It works only on income and expense rows; transfers, cash out, loans and the like are already outside the totals and the server answers 400. Because every figure selects `type` income or expense (the same rule Round 13 Part H used for savings kinds), an ignored row is left out of: spending and income totals, category totals and budget "spent" (including the 80% and over alerts), safe to spend, the cashflow forecast and daily burn, Insights and the insight feed, the Quick look figures, the income report and its PDF, the people and family ledger (one explicit guard added in `aggregateCounterparties`, which read every row regardless of type), refund and transfer pairing (the link detector skips it), subscription and regular payment detection, Money and Home lists and counts (the list endpoint never returns it; mobile also filters it in `applyView` and Home "Today"). It stays in your data export. It is NOT left out of: the dedupe check, on purpose, so the same alert arriving again is recognised as the row you ignored and does not come back as a new one (tested: the fingerprint falls back to the amount sign). It does not stop future different alerts from the same sender, and it does not create a rule. Undo: a 10 s Undo bar straight after (the request is held until the 10 s pass, like delete); after that, Profile, Ignored transactions, "Put back" restores the original type and the row returns to every figure above. `backend/lib/ignoredRows.test.js` runs spending, income, category, period count, home summary, insight feed, income report and daily burn with the row present, ignored and restored: ignored equals deleted, restored equals present. Not covered by a test: the `server.js` list route and the ledger guard (server.js cannot be loaded without a database); both are one-line filters. One honest gap: the freshness stamp "last updated" still counts an ignored row's arrival, since it says when data last arrived, not a total.

**3. Set a limit.** Opens the existing New budget sheet on that category. The amount is prefilled only when the user has spending in that category in at least two of the last three full months: the average of those months, rounded to the nearest 500 (the existing `budgetSuggestion`). With one month or none it opens empty (one month still shows as the tap-to-use hint inside the sheet, never prefilled). The current month is never part of the basis, and ignored rows never feed it. A category that already has a budget this month sends the user to Plan instead of creating a second. Income rows have no Set a limit tile.

**4. The raw alert.** Checked: the stored text is NOT redacted. The observation ledger keeps the alert exactly as it arrived (`mergedFrom[].raw`), so account numbers are in it. The old screen's "Original alert" box actually showed the parsed description, not the alert. The footer now calls a new owner-only `GET /api/transactions/:id/original-alert` that returns the stored text. It reveals the alert as received, but the phone masks any run of 8 or more digits to its last 4 by default, with a "Show account numbers" toggle for the exact text (amounts have commas or decimals so stay readable). Rows from before the ledger existed have no text and say "The original text was not kept for this one." The server does not log it. Manual and scanned-receipt rows have no link.

**Things the board asked for that did not exist, and what I did.**
- Note: there was no note field. Added `note` (200 chars) to the transaction and to the existing PUT, and a small editor.
- Receipt "Add photo": no per-transaction photo existed (the Plus receipt scan reads text and deletes the photo). Built a local-only attachment: the photo is copied into the app's private folder, never uploaded, not in the export, not on a new phone, and the screen says so. Free users see a Plus pill and the paywall.
- Split: Part F builds it. The row is shown as "Coming soon", not pressable, so the layout matches the board without a fake control.
- "Not a transaction" (deletes the row) moved from the page into the More menu so it is not confused with Not mine.

**Owed.** Device pass in Dark, Light and Teal; the Ignored list; the photo picker on a real phone; masked and unmasked alert on a real SMS row; the Undo window for Not mine; Set a limit on a category with three months of history and one with none. The web app has no Ignored screen, but its lists never show ignored rows.

## Part D progress note (Notification centre, 22 Nov 2026)

Built in finpilot-mobile and financial-app, committed in each, not pushed, no EAS build, no OTA. `npx tsc --noEmit` clean, `expo lint` 0 errors (10 warnings, none new), contrast audit 634 passed 0 failed (15 new checks for this screen), backend `npm test` 82/82 including the new `lib/notificationCentre.test.js` (18 checks), mobile `scripts/centre-view.test.ts` passes. No native change, so OTA-able. The Notification model, bell and `/notifications` screen already existed, so this part reworked them rather than adding a parallel list. Not seen on a device; no screenshots yet.

**Source inventory: what already produced a message, and what the centre does with it**

| Source | In the centre? | Filter | Copy or pointer |
|---|---|---|---|
| `Notification` rows (the bell list that already existed) | This IS the list | by `section` | the thing itself |
| Announcements (Round 10 Part D) | Yes, one row made the first time it is served (already so) | News | copy of title and body, with button label and route; its seen, tapped, dismissed state stays in `AnnouncementState` and is read at list time |
| Admin broadcast (`notify-all`) | Yes | News | copy |
| Insight calendar pushes (Round 13 Part C) | Yes | Insights | copy of the text; the card itself stays on Insights and Home |
| Open weekly and monthly insights with no push | Yes, made when the list opens | Insights | copy, same key as the push (`insight:type:period`), so one insight is one row |
| Subscription renewal reminders | Yes | To do, button "Keep or cancel" to `/subscriptions` | copy plus a `ref` to the subscription; the subscription is the truth |
| Bill due, "Check a captured transaction" | Yes | To do (row opens Bills or Quick look; no button) | copy |
| Budget alerts, payment, plan and forwarding notices | Yes | All only (no filter of their own) | copy |
| Quick look action cards | One live row, "N things need a quick look", button "Sort now" to `/actions` | To do | pointer, never stored: built from the queue's own counts each time the list is read, gone when the queue is empty |
| Journey moments | No | none | stay inline on Home with their own state |
| Nudges | No | none | push only, with their own open log |
| Part B moments (payday, wrap, birthday) | No | none | full screens, shown once |

**Copy or pointer.** Anything that is a message is a stored copy (it said something at a time, and 90 days of history means it must survive the source changing). Anything that asks a question is a pointer to the thing, and the answer lives there. Quick look is a pure pointer. A renewal entry is a copy that watches its subscription. So a card answered in Quick look cannot be answered again from the centre, and a renewal kept or cancelled on Subscriptions stops being actionable in the centre.

**Read versus done.**
- Read: the person has seen it. Tapping a row, tapping its button, Mark all read, or opening Insights (for an insight row) all read it. It clears the dot only.
- Done: the thing it asked was answered elsewhere. The server works it out at list time (`present` in `lib/notificationCentre.js`): the subscription was kept after the reminder (`keptAt`, new field), cancelled, being cancelled, stopped or deleted, the renewal date has passed, or the announcement button was tapped or the card dismissed. A done entry loses its button, shows "Done. You kept it." (or the matching words), never counts as unread, and stays as history. `doneAt` is written back at list time, and the Keep, start-cancel, mark-cancelled and delete endpoints settle their entries straight away, so the bell count (which reads the stored flag) agrees without opening the centre.
- The button never marks a to do done. It reads the entry (and records the tap for an announcement) and goes to the real screen. Only answering there does it.
- The live Quick look row has no unread state at all: it is "Waiting now" while the queue has cards.

**The bell dot against the Insights tab dot.** Bell dot = any stored unread entry OR the Insights tab dot (`bellDot`, using the calendar state Home already holds), so a tab dot can never exist without a bell dot. The other way round, opening Insights marks the open weekly and monthly entries read on the server, and reading an insight entry, or Mark all read, sets `insightSeen` the same way, so the tab dot goes with the bell. Opening the centre makes rows for open insights that had no push, so the list shows what the tab dot is about.

**90 days and the deletion path.** The list returns the last 90 days only. Removal is on read first: opening the list deletes that person's older rows (`createdAt` is indexed with the user). A daily in-process pass (and one 90 s after boot) deletes everyone's older rows as a backstop; it is not a cron and only runs while the server is awake, which is why the on-read delete is the main path. Rows that carry an "only once" promise (`bank-suggest:` and `...-once` keys) are hidden after 90 days but never deleted, so "once" stays true. A Mongo TTL index was rejected because it would delete those too and re-fire the once-notices.

**"Add an app".** Part H's apps are found from alerts, and the phone has no screen that adds one, only the Accounts add sheet (any name by hand). So the button points at `/accounts?add=1`, and Accounts now opens its add sheet when it sees `add=1`. The announcement carries it: the owner writes an announcement with button label "Add an app" and button link `/accounts?add=1`, and the row takes the label and route from it. I did not create that announcement; it is data for the owner to publish.

**Deviations and honest gaps.**
- Quick look's row has no unread dot (the board draws one). A permanent dot while any card waits would stop the bell ever clearing.
- The board copy "About 30 seconds in Quick look" was not used: there is no basis for the time. The row reads "One tap each, in Quick look."
- The trash button on each row is gone (the board has none). The delete endpoint still exists. History trims itself at 90 days.
- No texture on this screen: the board has none, and the texture note covers splash and moment screens. Flat canvas.
- Amounts inside server-written text go through `maskAmountsInText` under hide mode. They are not `Amount.tsx` components because the server wrote them into sentences.
- Old subscription reminder rows kept their key in `link`; they are still understood, and are no longer treated as routes (which fixes a tap that tried to open `sub_renewal_...`). New ones use `dedupeKey` and `ref`; the reminder job checks both so nobody is reminded twice across the change.
- The list is capped at 300 entries in the window, with no paging.
- Not tested: the `server.js` endpoints (it cannot be loaded without a database). The rules they call are in the tested library.

**Owed.** Device pass in Dark, Light and Teal; a renewal answered on Subscriptions then the centre reopened; Mark all read against the Insights tab dot; a hide-mode check on the amounts in messages; publish the "Add an app" announcement and tap it.

## Part E progress note (Widget and app shortcuts, 22 Nov 2026)

Built in finpilot-mobile, committed there, not pushed, no EAS build, no OTA, no backend change (Home already carries everything the widget needs). `npx tsc --noEmit` clean on the committed tree, `expo lint` 0 errors (no new warnings), contrast audit 639 passed 0 failed (5 new Widget pairs), `scripts/widget-core.test.ts` 53 checks pass, and an Android bundle export with the new entry file succeeds. Not yet seen on a phone: the screenshots the brief asks for need the build.

**This is a native change.** It adds two native modules, so the runtime fingerprint moves (`runtimeVersion` policy is `fingerprint`) and none of it can reach a phone by OTA. It needs an EAS build, then a new install. The same build also changes the app entry: `package.json` main is now `index.js` (imports `expo-router/entry`, then registers the widget task handler), so a cold start runs through a new file. Run the standing check first: tsc on the committed tree, then build.

**Libraries.**
- `react-native-android-widget` 0.26.0 (MIT, last published 29 Oct 2026, Expo 54 peer, the only maintained Expo-plugin widget library). Adds three AppWidget receivers, a collection service and provider XML via the config plugin, and a headless JS task so the launcher can redraw while the app is closed. Widgets are described in React-like components (FlexWidget, TextWidget) and rendered to native RemoteViews, so no fonts: the launcher's own font is used, not Inter or Poppins. Trade-off: Android only, a small community project, and the widget draws on a fixed Dark card (below).
- `expo-quick-actions` 6.0.2 (Expo module, maintained, SDK 54 compatible). Four dynamic shortcuts, updated with `setItems`. No custom icons yet (text only).
- Package-lock gained those two plus a few transitive schema-utils and ajv packages.

**Widgets.** Safe to spend, Safe to spend (hidden) and Quick add (Paste, Cash, Say as `finpilot://` deep links into the same + flows). Colours are the Dark palette tokens (`card`, `textPrimary`, `textMuted`, `primaryText`, `danger`, `primarySoft`) because a launcher widget sits on any wallpaper; the five pairs are in the contrast audit. Touch targets are 48 px tall.

**How hide mode reaches the widget.** A widget is drawn outside React, so it cannot use `Amount.tsx`. The app writes a flag (`automonie_widget_hide`: `hidden` or `visible`) from `theme.tsx` whenever the switch changes, and once after settings have loaded (never from the pre-load default). `lib/widgetCore.ts` (`widgetView`) is the widget's own chokepoint: only an explicit `visible` shows a figure. A missing flag (fresh install or update, wiped store), a read error or any other value draws `₦•••••` and "Tap to open". The masked view object carries no figures at all, so nothing later in the draw can leak one. The hidden-version widget is always masked. Sign-out deletes the snapshot but keeps the flag.

**Staleness.** The widget never calls the server and holds no token. It draws the last snapshot the app saved after a live Home sync (`fetchedAt` is the server's answer time, so the label is true; cached boot data is never re-published). The launcher refreshes at most every 30 minutes, but that only redraws the saved snapshot, so the figure can only be as new as the last time the app synced. Rule: up to 30 minutes it says "Updated N min ago"; after that "As at 2:25 pm"; the figure is not drawn at all (it says "Open to refresh") after 12 hours, on any other calendar day (the per-day allowance and days left change at midnight, and the month can roll), or if the clock looks wrong. Quick add has no figures.

**Shortcuts.** Paste a bank alert, Log cash, Quick look (N), Hide amounts. The Hide shortcut names what it will do (it reads "Show amounts" when hide is on) and flips the same switch as the Home eye, so Amount.tsx, push settings and the widget flag all follow. A shortcut that arrives on a cold start waits until sign-in, settings and the first screen are ready. The Quick look count is `summary.actions.cards` from `/api/home/summary`, the same field Home's line and the queue use, never a second count. It refreshes when Home syncs, so it can lag by what the user answered since; the count is not an amount, so it shows in hide mode too.

**Deviations from the board.** "Bills this week" is Home's own `billsThisWeek` count (for example "2 bills this week"), not an amount. The board's "until 30 Nov" is not drawn (the per-day line carries days left). The board's hidden tile is a separate widget, as the brief says. The status chip is the Home verdict passed in, never recomputed.

**To check on the build.** Add each widget on a real phone in Dark, Light and Teal app themes, toggle Hide amounts and watch both widgets and the shortcut label change, wait past 30 minutes and across midnight, sign out, and long-press the icon on a launcher that supports shortcuts. Part A's cold-start check should be redone, since the entry file changed.

## Part F progress note (split a transaction, 22 Nov 2026)

Built in financial-app (backend) and finpilot-mobile, committed in both, not pushed, no EAS build, no OTA. New screen is JS only, so it is OTA-able later. Backend `npm test` 83/83 files pass (new `splitTxn.test.js`, 9 checks). Mobile: `npx tsc --noEmit` clean, `expo lint` 0 errors (10 warnings, none new), contrast audit 639 passed 0 failed, `scripts/split-math.test.ts` and the existing money-view and txn-detail tests pass. Not run against a live database or on a device.

**Model decision: extended the cash-allocation shape, not reused it as is.** Cash allocation already creates child `expense` rows carrying `cashParentId`, while the withdrawal stays out of totals because it has its own `type`. A split needs the same two things, so it does the same: the original row is kept with `type: 'split'` (its real type in `splitFrom`), and each part is a new row with `splitParentId`. A separate field is needed because `cashParentId` and `cashAllocated` carry cash-specific meaning in the link, reclassify and action-card code, and a split can apply to a card payment that has nothing to do with cash. Same idea as Part C's `ignored`: keeping the original means the same bank alert arriving again still dedupes (tested: the fingerprint of the split original equals the unsplit one).

**Exact kobo.** Everything is integer kobo (`lib/splitMath.ts` on the phone, `lib/splitTxn.js` on the server, which re-checks and rejects any split that is not equal to the original to the kobo). The last line is always the remainder, so the lines add up by construction, and it is only valid while it is above zero. Tested: 10,000 three ways is 3,333.34 + 3,333.33 + 3,333.33 (the float way loses a kobo), and a 0.01 remainder is accepted as a last line while an overshoot by 0.01 is refused. "Split evenly" gives the extra kobo to the first parts.

**Friend shares use the existing exclusion path.** A friend's part is its own `type: 'friend_share'`, exactly like `savings_out` and `ignored`. Every total on the server selects `income` or `expense`, so nothing needed a new rule and no parallel exclusion list was added. `moneyMath` and `computeSafeToSpend` select by type, so a friend's share and the hidden original fall out of both. The user's own parts are ordinary expenses, so categories, budgets and insights count them.

**Totals checked (in code and by test, not on a device):** month spending is unchanged by an own-category split (10,000 before and after); Groceries drops to 0 and Food and Transport take the parts; with a 6,000.50 own part and a 3,999.50 friend part spending is 6,000.50 and own kobo plus friend kobo equals the original; the shared transaction count counts parts and never the hidden original or a friend row (1 row becomes 2 parts, by design); dedupe fingerprint; the people ledger and refund-link detection skip parts so one payment is not counted twice; Money list, Home "Today" and `applyView` hide the original and friend rows; list endpoint hides them too. Not verified: the Plan safe-to-spend figure on real data, and the income report (it already skips non-income types).

**Undo.** `POST /api/transactions/:id/unsplit` (the original's id or any part's id) deletes every row with that `splitParentId` and restores `type` from `splitFrom`, so nothing is orphaned. Tested: the restored row has its first amount, category and type, no parts or friend rows remain, spending is back to 10,000. Deleting the original deletes its parts; deleting or changing the amount of a single part is refused ("Undo the split first"), and editing a split original is refused, so the parts cannot drift from the total. The screen has an "Undo split" button with a confirm. Part G's 5-second snackbar is not wired here (that part is not started).

**Shape stored for phase 3 (loans, L14, "owed to you").** On each friend row: `shareFor: { name, amountKobo (integer), status: 'open' | 'settled' | 'dropped', createdAt }`, plus the row's own `splitParentId`, `date`, `bank` fields and a negative `amount`. A reminder job can find them with `type: 'friend_share', 'shareFor.status': 'open'`, group by `shareFor.name`, and link to the original through `splitParentId`. The name is free text for now (no contact id), so phase 3 will want to match it against People. Nothing reads these rows yet and nothing creates a reminder.

**Not matching the brief or board.** The brief said hide-mode masking applies to the editor: amounts shown (total, remainder, read-only parts) go through `Amount.tsx`, but the part amount fields are plain text inputs the user types into, so they show digits even in hide mode; Part G's keypad is the place to decide that. A split is only offered on expense rows (a split income makes no sense). Friend name is typed, not picked from People. Up to 12 parts. A split only changes the Money list after the phone refetches; the screen refetches on save.


## Part G progress note (everyday polish, 22 Nov 2026)

Built in finpilot-mobile only (no backend change, so no backend tests were needed). Committed there, not pushed, no EAS build, no OTA. `npx tsc --noEmit` clean, `expo lint` 0 errors and 7 warnings (down from 10, none new), contrast audit 639 passed 0 failed, new test scripts all pass: `undo.test.ts` (14 checks), `error-copy.test.ts` (14), `amount-keypad.test.ts` (20), `quick-hide.test.ts` (16). Not run on a device. **Native change: `expo-sensors` is a new native module (face-down setting), so this part cannot ship by OTA and changes the runtime fingerprint. It rides the same EAS build as Part E's widget.**

### 1. Undo (U8)

One mechanism, `lib/undoCore.ts` (pure, tested) wired by `lib/undo.ts` and drawn by `UndoBar`. Two shapes, one snackbar: **deferred** (`undoable`: the screen changes at once, the request waits for the window, Undo cancels it) and **reversible** (`undoableDone`: the request already went because the server answer was needed, Undo sends the opposite). One waiting at a time; starting another or backgrounding the app settles the waiting one. A deferred request that fails puts the screen back and says so.

**The window is now 5 seconds** (`UNDO_WINDOW_MS`, one constant). Round 9 B1.3 had set 10 s "everywhere"; this brief says 5, so I followed the brief and changed the copy that said 10 ("You can undo this for 5 seconds"). If Plo prefers 10 s, change the one constant.

Inventory (what each flow does now):

| Action | Where | Before | Now |
|---|---|---|---|
| Sort a row (swipe or select) | Money | deferred undo | deferred undo (unchanged, 5 s) |
| Sort in Quick look | Quick look | deferred undo | unchanged |
| Sort a row in the review deck | review-transactions | immediate, no undo | reversible undo ("Sorted") |
| Change category on detail | transaction | immediate, no undo | reversible undo |
| Edit a note | transaction, and Money (new) | immediate, no undo | reversible undo ("Note saved") |
| Always this category (rule creation) | transaction | immediate, no undo | reversible undo: removes the rule and puts this row back |
| Delete a transaction | transaction | confirm + deferred undo | unchanged |
| Delete a transaction | add-transaction (edit screen) | confirm, cannot be undone | no confirm, deferred undo |
| Delete a card in the review deck | review-transactions | immediate | deferred undo |
| Not mine / ignore | transaction | deferred undo | unchanged |
| Remove from totals | transaction | deferred undo | unchanged |
| Delete budget, bill, goal | budget, bills, goals | confirm, immediate | no confirm, deferred undo |
| Delete a rule | categories-rules | confirm, immediate | no confirm, deferred undo |
| Delete account, dismiss sender, dismiss or delete subscription, "not a transaction" alert | accounts, subscriptions, alerts-to-check | deferred undo | unchanged |
| Save a split | split | immediate, only the "Undo split" button with a confirm | reversible undo (calls unsplit); the button stays for later |

**Known limits.** Undoing "Always this category" removes the rule and restores the row you changed, but rows the rule had already moved keep their new category (the server does not return which rows it touched; the snackbar says how many moved). Left on confirm because undo would be misleading or the effect is account wide: delete my account, delete a whole imported statement, unlink a bank, assistant-proposed deletes (they have their own approve step), "mark as transfer" in the review deck.

### 2. Errors with a fix (U9)

**How it works.** The 330 error call sites mostly passed a sentence for what failed ("Could not save your profile.") with no reason and no next step. Rather than rewrite them all by hand, the missing half now comes from the kind of failure, once, in `lib/errorCopy.ts`, used by `errMessage()`:

| Failure | Line added or used | Action |
|---|---|---|
| No connection | "No connection. Check your data or Wi-Fi, then try again." | Try again (when the screen can re-run), else Got it |
| Timed out | "It took too long. Try again." | same |
| Our fault (5xx) | "That was on our side, not yours. Try again in a minute." (raw "Server error" is never shown) | same |
| Too many tries (429) | "Too many tries in a short time. Wait a minute, then try again." | same |
| Signed out (401) | "You were signed out. Sign in again to carry on." | Sign in |
| Plus needed (402) | "That is part of Automonie Plus. See what it adds." | See Plus |
| Gone (404) | "... It may have been removed already. Pull down to refresh." | Got it |
| Server wrote a reason for a 4xx | that sentence stands ("Pick a category first.") | Got it |
| Anything else | the sentence, plus "Try again." unless it already says what to do | Try again, else Got it |

A trailing "Try again." on a fallback is replaced by the class line, not doubled. `ErrorBanner` now always has one action button (44 px): the screen's own `actions`, or Try again where the screen passed `onRetry` (wired on the 13 page level banners whose error comes from a load: budget, grow, Home, alerts-to-check, bills, cash, connect-bank, goals, history, notifications, owed-to-me, statements, support), or Sign in, See Plus, or Got it (hides the banner until the message changes). Error toasts now carry Sign in or See Plus when that is the fix and stay 5 s instead of 2.6 s.

**Honest limit.** Error toasts without a re-runnable action do not have a Try again button (there is no retry handler at most of the 65 toast sites); their sentence tells the person what to do and tapping dismisses. Wiring a retry into each is the remaining work if wanted. Banner on a form (inside a modal) shows Got it, not Try again, because the right retry there is pressing Save again.

**The audit.** `scripts/error-audit.ts` scans every `toast.error`, `errMessage`, `setError` and failure-style `Alert.alert` call in `src/` (literals and translation keys, resolved against `locales/en.ts`) and prints this table using the same `explain()` the app uses, so it cannot drift. 201 call sites, 175 distinct strings. "New copy" is shown for the offline case; the other cases are the table above. Strings that already said what to do and were not failures are unchanged. 15 validation strings had no next step and were rewritten in the source; their old copy is in the second table. Dynamic strings with `${}` in them were not matched (about a dozen, mostly "Updated N..." style lines). Re-run `npx tsx scripts/error-audit.ts` after any copy change.

Hand rewrites (old to new):

| Where | Old | New |
|---|---|---|
| account | Name cannot be empty. | Add your name, then tap Save. |
| bills | Due day must be between 1 and 31. | Enter a due day between 1 and 31. |
| import-statement | Nothing to save. | Nothing to save yet. Go back and pick a transaction. |
| plans, ProPaywall | Payment not completed. If you paid, it may take a moment. | Payment not completed. If you paid, wait a moment, then pull down to refresh. |
| quick-log | Microphone permission is needed to speak your transaction. | Allow the microphone to speak a transaction, or type it instead. |
| register | Fill in all fields. | Fill in every field to continue. |
| register | Password must be at least 8 characters. | Use a password of at least 8 characters. |
| register | PIN must be exactly 4 digits (or leave it blank). | Enter exactly 4 digits for your PIN, or leave it blank. |
| settings-beta | Please write a little more. | Write a little more, then send. |
| share-confirm | Is this money in or money out? | Choose money in or money out to continue. |
| shared | Split between at least two people | Pick at least two people to split between. |
| sms-import (locale) | Your clipboard is empty. Copy your bank alert(s) first. | Your clipboard is empty. Copy a bank alert, then tap Paste again. |
| sms-import (locale) | SMS scanning is only available on Android. | SMS scanning works on Android only. Paste your alerts instead. |
| sms-import (locale) | Permission not granted. You can still paste alerts manually. | Permission not granted. Paste your alerts instead, or allow SMS in your phone settings. |
| sms-import (locale) | SMS scanning is not available on this device. | SMS scanning is not available on this phone. Paste your alerts instead. |
| UndoBar | That didn't go through, so it's back. | That did not go through, so it is back as it was. Do it again when you are online. |

Full table (distinct strings, new copy shown for the offline case):

| Where | Old copy | New copy (when offline) | Action |
|---|---|---|---|
| app/(tabs)/budget.tsx:61 | Could not load budgets. | Could not load budgets. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/(tabs)/budget.tsx:106 | Pick a category. | Pick a category. | says what to do |
| app/(tabs)/budget.tsx:107 | Enter a valid amount. | Enter a valid amount. | says what to do |
| app/(tabs)/budget.tsx:117 | Could not save the budget. | Could not save the budget. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/(tabs)/budget.tsx:142 | Could not copy last month’s budgets. | Could not copy last month’s budgets. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/(tabs)/budget.tsx:157 | Could not set up the corper budget. | Could not set up the corper budget. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/(tabs)/grow.tsx:83 | Could not load your plan. | Could not load your plan. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/(tabs)/index.tsx:256 | Can’t load right now. Pull down to try again. | Can’t load right now. Pull down to try again. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/account.tsx:43 | Add your name, then tap Save. | Add your name, then tap Save. | says what to do |
| app/account.tsx:58 | Could not save your profile. | Could not save your profile. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/accounts.tsx:95 | Could not load your accounts. | Could not load your accounts. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/accounts.tsx:113 | Could not tag that sender. | Could not tag that sender. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/accounts.tsx:131 | Give the account a name first | Give the account a name first | says what to do |
| app/accounts.tsx:138 | Could not save that name. | Could not save that name. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/accounts.tsx:147 | Could not change the type. | Could not change the type. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/accounts.tsx:152 | Pick the bank first | Pick the bank first | says what to do |
| app/accounts.tsx:164 | Could not add that account. | Could not add that account. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/accounts.tsx:186 | Could not update that account. | Could not update that account. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/accounts.tsx:231 | Could not merge those accounts. | Could not merge those accounts. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/actions.tsx:110 | Could not load your quick look. | Could not load your quick look. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/actions.tsx:172 | That answer did not save. Try it again. | That answer did not save. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/add-transaction.tsx:103 | Could not save the transaction. | Could not save the transaction. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/add-transaction.tsx:127 | Could not update the transfer. | Could not update the transfer. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/add-transaction.tsx:143 | Could not delete the transaction. | Could not delete the transaction. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/alerts-to-check.tsx:53 | Could not load these alerts. | Could not load these alerts. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/alerts-to-check.tsx:72 | That did not work. Try again. | That did not work. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/assistant.tsx:105 | Sorry, something went wrong. Please try again. | Sorry, something went wrong. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/assistant.tsx:137 | I couldn’t read that file. Try a digital PDF, CSV or Excel statement from your bank. | I couldn’t read that file. Try a digital PDF, CSV or Excel statement from your bank. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/assistant.tsx:153 | Could not pick the file. | Could not pick the file. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/assistant.tsx:164 | Import failed. Please try again. | Import failed. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/automatic-tracking.tsx:116 | Could not turn this on. Check your connection and try again. | Could not turn this on. Check your connection and try again. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/automatic-tracking.tsx:125 | Could not turn this off. | Could not turn this off. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/bank-callback.tsx:53 | Could not link your bank. | Could not link your bank. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/bills.tsx:57 | Could not load your bills. | Could not load your bills. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/bills.tsx:77 | Enter a name. | Enter a name. | says what to do |
| app/bills.tsx:79 | Enter a due day between 1 and 31. | Enter a due day between 1 and 31. | says what to do |
| app/bills.tsx:88 | Could not add the bill. | Could not add the bill. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/bills.tsx:99 | Could not update the bill. | Could not update the bill. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/birthday.tsx:44 | Could not save your birthday. Try again. | Could not save your birthday. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/cash.tsx:53 | Could not load cash withdrawals. | Could not load cash withdrawals. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/cash.tsx:85 | Could not save. | Could not save. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/cash.tsx:91 | Could not skip. | Could not skip. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/cashflow.tsx:51 | Could not load your forecast. | Could not load your forecast. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/categories-rules.tsx:54 | Could not rename that category. | Could not rename that category. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/categories-rules.tsx:71 | Could not delete that category. | Could not delete that category. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/connect-bank.tsx:44 | Could not load bank settings. | Could not load bank settings. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/connect-bank.tsx:68 | The bank connection timed out. Please try again. | The bank connection timed out. Please try again. | says what to do |
| app/connect-bank.tsx:69 | Could not open the bank connector. Please try again in a moment. | Could not open the bank connector. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/connect-bank.tsx:90 | Could not sync transactions. | Could not sync transactions. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/connect-bank.tsx:107 | Could not disconnect. | Could not disconnect. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/email-forwarding.tsx:51 | Could not make a link. | Could not make a link. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/email-forwarding.tsx:61 | Could not send the email. | Could not send the email. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/email-forwarding.tsx:72 | Could not copy the link. | Could not copy the link. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/email-forwarding.tsx:146 | Could not load your email address. | Could not load your email address. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/email-forwarding.tsx:214 | Could not prepare the filter file. | Could not prepare the filter file. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/email-forwarding.tsx:247 | Could not check right now. | Could not check right now. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/forgot-password.tsx:21 | Enter your email address. | Enter your email address. | says what to do |
| app/forgot-password.tsx:27 | Could not send the reset email. | Could not send the reset email. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/gmail-notifications.tsx:25 | Update the app to use this. | Update the app to use this. | says what to do |
| app/gmail-notifications.tsx:33 | Could not turn this on. Try again. | Could not turn this on. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/goals.tsx:56 | Could not load goals. | Could not load goals. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/goals.tsx:66 | Enter a goal name. | Enter a goal name. | says what to do |
| app/goals.tsx:67 | Enter a valid target amount. | Enter a valid target amount. | says what to do |
| app/goals.tsx:74 | Could not create the goal. | Could not create the goal. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/goals.tsx:95 | Could not update this goal. | Could not update this goal. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/help.tsx:45 | Could not load help. | Could not load help. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/history.tsx:54 | Could not load your history. | Could not load your history. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/ignored.tsx:44 | Could not put that back. Try again. | Could not put that back. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/import-statement.tsx:117 | Could not read this statement. It may be in a format we don’t support yet, or the file may be damaged. | Could not read this statement. It may be in a format we don’t support yet, or the file may be damaged. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/import-statement.tsx:125 | Enter the PDF password. | Enter the PDF password. | says what to do |
| app/import-statement.tsx:138 | Nothing to save yet. Go back and pick a transaction. | Nothing to save yet. Go back and pick a transaction. | says what to do |
| app/import-statement.tsx:151 | Could not import the transactions. | Could not import the transactions. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/import-statement.tsx:207 | Could not send it. Try again in a moment. | Could not send it. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/import-statement.tsx:282 | Download the CSV or Excel version from your bank app or internet banking, then upload that instead. | Download the CSV or Excel version from your bank app or internet banking, then upload that instead. | says what to do |
| app/income-report.tsx:66 | Could not build your report. | Could not build your report. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/income-report.tsx:90 | Could not export the PDF. | Could not export the PDF. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/login.tsx:62 | Google sign-in failed. | Google sign-in failed. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/login.tsx:69 | Fingerprint sign-in failed. | Fingerprint sign-in failed. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/login.tsx:80 | PIN sign-in failed. | PIN sign-in failed. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/login.tsx:87 | Enter your email and password. | Enter your email and password. | says what to do |
| app/login.tsx:93 | Could not sign in. | Could not sign in. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/login.tsx:100 | Enter the 6-digit code. | Enter the 6-digit code. | says what to do |
| app/login.tsx:105 | Could not verify the code. | Could not verify the code. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/notifications.tsx:50 | Could not load your notifications. Pull down to try again. | Could not load your notifications. Pull down to try again. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/owed-to-me.tsx:39 | Could not load who owes you. | Could not load who owes you. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/owed-to-me.tsx:58 | Could not write that off. | Could not write that off. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/owed-to-me.tsx:68 | Could not record that. | Could not record that. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/pay-bill.tsx:45 | Could not load bill payments. | Could not load bill payments. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/pay-bill.tsx:49 | Could not load the plans. | Could not load the plans. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/pay-bill.tsx:67 | Could not check that number. | Could not check that number. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/pay-bill.tsx:77 | Could not complete the payment. | Could not complete the payment. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/people.tsx:72 | Could not load your people. | Could not load your people. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/people.tsx:86 | Could not save: try again. | Could not save. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/people.tsx:93 | Rebuild failed. | Rebuild failed. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/plans.tsx:60 | Could not load your plan. Try again. | Could not load your plan. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/plans.tsx:78 | That didn’t work. Try again. | That didn’t work. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/plans.tsx:100 | Payment not completed. If you paid, wait a moment, then pull down to refresh. | Payment not completed. If you paid, wait a moment, then pull down to refresh. | says what to do |
| app/privacy-centre.tsx:25 | Could not save preference. | Could not save preference. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/privacy-centre.tsx:32 | Export failed | Export failed. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/privacy-centre.tsx:32 | Could not export your transactions. | Could not export your transactions. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/quick-log.tsx:45 | Allow the microphone to speak a transaction, or type it instead. | Allow the microphone to speak a transaction, or type it instead. | says what to do |
| app/quick-log.tsx:72 | Say or type an amount, e.g. "2k bike to school". | Say or type an amount, e.g. "2k bike to school". | says what to do |
| app/quick-log.tsx:73 | Pick a category for this one. | Pick a category for this one. | says what to do |
| app/quick-log.tsx:84 | Could not save. Try again. | Could not save. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/register.tsx:49 | Fill in every field to continue. | Fill in every field to continue. | says what to do |
| app/register.tsx:50 | Enter a valid phone number. | Enter a valid phone number. | says what to do |
| app/register.tsx:51 | Use a password of at least 8 characters. | Use a password of at least 8 characters. | says what to do |
| app/register.tsx:52 | Enter exactly 4 digits for your PIN, or leave it blank. | Enter exactly 4 digits for your PIN, or leave it blank. | says what to do |
| app/register.tsx:59 | Could not create account. | Could not create account. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/review-transactions.tsx:89 | Could not save: will retry on refresh. | Could not save. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/review-transactions.tsx:103 | Could not mark transfer: will retry on refresh. | Could not mark transfer. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/scan-receipt.tsx:50 | Allow the camera to scan a receipt, or choose a photo instead. | Allow the camera to scan a receipt, or choose a photo instead. | says what to do |
| app/scan-receipt.tsx:68 | We couldn’t read that receipt. Try again with the whole receipt in good light. | We couldn’t read that receipt. Try again with the whole receipt in good light. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/scan-receipt.tsx:93 | Could not save it. Try again. | Could not save it. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/settings-beta.tsx:36 | Could not update. | Could not update. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/settings-beta.tsx:41 | Write a little more, then send. | Write a little more, then send. | says what to do |
| app/settings-beta.tsx:46 | Could not send. | Could not send. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/settings-security.tsx:49 | Could not save your PIN. | Could not save your PIN. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/settings-security.tsx:65 | Could not change your password. | Could not change your password. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/settings.tsx:71 | Could not delete your account. | Could not delete your account. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/setup.tsx:94 | Could not save that. Try again, or skip it for now. | Could not save that. Try again, or skip it for now. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/share-confirm.tsx:73 | Choose money in or money out to continue. | Choose money in or money out to continue. | says what to do |
| app/shared.tsx:59 | Enter an amount | Enter an amount | says what to do |
| app/shared.tsx:60 | Pick at least two people to split between. | Pick at least two people to split between. | says what to do |
| app/smart-categorize.tsx:50 | Could not load your transactions. | Could not load your transactions. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/smart-categorize.tsx:67 | Could not analyse those transactions. | Could not analyse those transactions. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/smart-categorize.tsx:78 | Could not look at your spending. | Could not look at your spending. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/smart-categorize.tsx:90 | Could not apply that. | Could not apply that. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/sms-import.tsx:152 | Couldn't find any bank alerts in that. Paste one or more debit/credit alerts. | Couldn't find any bank alerts in that. Paste one or more debit/credit alerts. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/sms-import.tsx:161 | Your clipboard is empty. Copy a bank alert, then tap Paste again. | Your clipboard is empty. Copy a bank alert, then tap Paste again. | says what to do |
| app/sms-import.tsx:164 | Couldn't find bank alerts in the clipboard. You can edit the text below. | Couldn't find bank alerts in the clipboard. You can edit the text below. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/sms-import.tsx:193 | SMS scanning works on Android only. Paste your alerts instead. | SMS scanning works on Android only. Paste your alerts instead. | says what to do |
| app/sms-import.tsx:205 | Permission not granted. Paste your alerts instead, or allow SMS in your phone settings. | Permission not granted. Paste your alerts instead, or allow SMS in your phone settings. | says what to do |
| app/sms-import.tsx:214 | Reading your SMS took too long. Try a narrower period, or paste an alert instead. | Reading your SMS took too long. Try a narrower period, or paste an alert instead. | says what to do |
| app/sms-import.tsx:218 | Could not read your SMS inbox. | Could not read your SMS inbox. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/sms-import.tsx:229 | No bank alerts found in that period. Try a wider range or paste one manually. | No bank alerts found in that period. Try a wider range or paste one manually. | says what to do |
| app/sms-import.tsx:248 | Auto-import failed - review below | Auto-import failed - review below. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/sms-import.tsx:260 | SMS scanning is not available on this phone. Paste your alerts instead. | SMS scanning is not available on this phone. Paste your alerts instead. | says what to do |
| app/split.tsx:99 | Could not save the split. Check your connection and try again. | Could not save the split. Check your connection and try again. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/split.tsx:115 | Could not undo the split. Try again. | Could not undo the split. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/statements.tsx:41 | Could not load imported statements. | Could not load imported statements. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/statements.tsx:62 | Could not delete the statement. | Could not delete the statement. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/subscriptions.tsx:74 | Could not load subscriptions. | Could not load subscriptions. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/subscriptions.tsx:89 | Enter a valid cost. | Enter a valid cost. | says what to do |
| app/subscriptions.tsx:100 | Could not save the subscription. | Could not save the subscription. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/subscriptions.tsx:117 | Could not add. | Could not add. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/subscriptions.tsx:147 | Could not start. | Could not start. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/support.tsx:55 | Could not load your tickets. | Could not load your tickets. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/support.tsx:65 | Enter a subject. | Enter a subject. | says what to do |
| app/support.tsx:66 | Enter a message. | Enter a message. | says what to do |
| app/support.tsx:90 | Could not send your message. | Could not send your message. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/transaction.tsx:122 | Could not update category. | Could not update category. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/transaction.tsx:147 | Could not save that rule. | Could not save that rule. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/transaction.tsx:225 | Could not save that note. Try again. | Could not save that note. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/transaction.tsx:232 | Allow the camera to take a receipt photo, or choose one instead. | Allow the camera to take a receipt photo, or choose one instead. | says what to do |
| app/transaction.tsx:239 | Could not save that photo. Try again. | Could not save that photo. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| app/transaction.tsx:276 | Could not save that. | Could not save that. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/BankPicker.tsx:45 | Could not load the bank list. | Could not load the bank list. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/GoogleButton.tsx:25 | Could not sign in with Google. Try again. | Could not sign in with Google. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/NewBudgetSheet.tsx:61 | Could not save that budget. | Could not save that budget. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/PinModal.tsx:55 | PINs didn't match. Try again. | PINs didn't match. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/ProPaywall.tsx:63 | Could not complete the purchase. | Could not complete the purchase. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/ProPaywall.tsx:81 | Could not complete checkout. | Could not complete checkout. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/ReportProblem.tsx:45 | Could not send. Try again. | Could not send. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/ShareIntentHandler.tsx:35 | Couldn't find a transaction in that. | Couldn't find a transaction in that. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/ShareIntentHandler.tsx:36 | Could not read that share. | Could not read that share. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/ShareSheet.tsx:69 | Could not save it there. Try another folder. | Could not save it there. Try another folder. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/SourcePicker.tsx:83 | Type the name of the bank. | Type the name of the bank. | says what to do |
| components/SourcePicker.tsx:88 | Could not save that bank. | Could not save that bank. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/Toast.tsx:24 | Could not delete | Could not delete. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/TransferConfirmCard.tsx:95 | Could not update. Try again. | Could not update. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/TxnProvenance.tsx:166 | That did not work | That did not work. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/UndoBar.tsx:18 | That did not go through, so it is back as it was. Do it again when you are online. | That did not go through, so it is back as it was. Do it again when you are online. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| lib/txnStore.ts:108 | Could not refresh transactions. | Could not refresh transactions. No connection. Check your data or Wi-Fi, then try again. | Try again, or Got it |
| components/UndoBar.tsx | That didn’t go through, so it’s back. | That did not go through, so it is back as it was. Do it again when you are online. | Try again, or Got it |

### 3. Amount keypad (U10)

`components/AmountInput.tsx` (field plus bottom-sheet pad) over `lib/amountKeypad.ts` (key logic, pure and tested: live commas, one point, two kobo digits, 11 integer digits, backspace, clear, chips 1,000 / 5,000 / 10,000 set the figure, they do not add). `AmountField` in `ui.tsx` is the labelled version. No system keyboard opens. Replaced on all 23 money fields: budget limit, monthly income (account, setup, IncomePrompt, IncomeSheet), bill amount, goal target and contribution, add-transaction, quick-log, share-confirm, shared, cash, cashflow balance, scan-receipt, subscription cost, pay-bill (whole naira), alerts-to-check, import-statement and sms-import rows, Quick look cash parts, split part amounts (this answers Part F's open question), new budget sheet. Left on the system keyboard on purpose: PINs, OTP codes, meter and smartcard numbers, due day, renewal day (not money). Values come back with commas for fields that stored commas, and with `raw` (no commas) where the old field stored plain digits, so no parser had to change.

**Hide mode and the keypad.** The figure being typed is shown even with Hide amounts on: it is the person's own input on their own screen, the same as the typed digits were before. Everything else (totals, remainder, saved values) still goes through `Amount.tsx`.

**Accessibility, what was built.** The closed field is a button: "{label}, {12,500 naira | No amount yet}. Opens a number pad". The pad's figure is a polite live region labelled "{label}, 12,500 naira", so it announces on every key. Every key is a real button with a spoken name ("1" to "9", "Decimal point", "Delete last digit"); the three chips say "Set to ₦5,000"; Clear, Done and the scrim are labelled buttons; the hardware Back button closes it; long press on delete clears, but Clear is also a visible button, so no gesture is the only way. Keys are 56 px, chips and small buttons 44 px. Colours are existing tokens (`text` on `surfaceAlt`, `onPrimary` on `primary`).

**What I verified:** the key logic by test (20 checks), the spoken strings by test (value, empty, zero), tsc and lint, that every key has a label (test). **Not verified, Part H must:** TalkBack reading order inside the sheet (does focus land on the figure first, does the live region speak once per key and not twice), that a TalkBack user can reach the field and double-tap to open it, the Modal inside a Modal case (IncomePrompt, IncomeSheet, NewBudgetSheet open it from a sheet), font scale 200 percent (the 3 chips and the figure with `adjustsFontSizeToFit`), the contrast audit does not include the pad's colours yet (they reuse audited tokens), and Switch Access / external keyboard (physical digits do nothing, by design of a pad).

### 4. Swipe actions on Money rows (U11)

Left swipe for Category already existed (`ReanimatedSwipeable` in `MoneyRow`); added right swipe for Note and a long-press menu (Set category, Add or Edit note, Select several). **Long press used to start select mode directly; it now opens the menu, and "Select several" is in it.** While selecting, long press still adds to the selection. The same two actions are exposed as TalkBack custom actions on every row ("Set category", "Add note"), so swiping is never the only way. A note saved from the Money list uses the reversible undo. Not the same component as Quick look: that one (`SwipeCard`) is a single draggable card; a list row needs the reveal-and-tap pattern `ReanimatedSwipeable` gives and the list's scroll arbitration was already tuned for it (round 6, 15 px horizontal, 10 px vertical fail). Same principle (visible alternative, still version with reduce motion: there is no fly-off here at all), different component.

### 5. Quick hide (U12)

**Double-tap the hero** toggles Hide amounts, the same setting as the eye and Settings (`toggleHideBalance`, so `Amount.tsx` masking, the widget flag and the lock-screen behaviour follow). **No clash with a single tap:** a single tap on the hero does nothing, so nothing waits on or competes with the double-tap; the controls inside the hero (eye, pills, press-and-hold peek on the amount) keep their own presses. The eye ignores a second press within 450 ms and the double-tap ignores a tap that landed on the eye in the last 600 ms, so double-tapping the eye cannot toggle twice or three times. Tap limits: two taps within 300 ms, finger moves under 24 px, so a scroll or a swipe never counts. **Obvious afterwards:** every amount masks or shows at once, a light haptic, and a toast says "Amounts hidden" or "Amounts shown". **Risk to know:** revealing by accident is the worse direction (it shows money in public). The toggle is symmetrical as briefed; if that worries Plo, make the double-tap hide-only (one line in `flipHide`).

**Hide when phone is turned face down** (Settings, off by default, searchable). `components/FaceDownHide.tsx` + `lib/faceDownCore.ts`. It only ever hides, never reveals. Fires when z is under -0.85 g (screen down, not just tilted) for 800 ms, once per turn, re-arming only after the phone comes back above -0.4 g. **Cost:** nothing at all when the setting is off (no listener is created). When on, the accelerometer is read twice a second (500 ms, the low sampling tier, no special permission), only while the app is in the foreground and amounts are still showing; it stops when the app goes to the background, when amounts are hidden, and on the first trigger. That is a small, steady cost while the app is open (I have not measured it on a phone; the settings subtitle says it uses the motion sensor while the app is open). No sensor or a failed start does nothing.

### 6. Pull to refresh on Home (U13)

Home already had a pull to refresh. It now goes through the same `load()` that fills and writes the Round 13 Part A cache, so the cached figures and the "Updating" bar behave exactly as on open (nothing new was built around the cache). Additions: it flushes the notification-capture queue (same call as Sync data in Automatic tracking), fetches the summary and force-fetches the full transaction list in parallel, then compares ids with what was on screen before the pull and shows one line under the bar for 4 s: "2 new from GTBank", "3 new: 2 from GTBank, 1 from OPay", "1 new transaction" (no bank named), "You're up to date", or, when the server was not reached, "Could not check just now. Pull down to try again." (it never says "up to date" after a failed check). If the list had not loaded before the pull, nothing is called new. **Limits:** "sources" means the phone's capture queue plus the server; there is no live Gmail or SMS inbox scan on pull (SMS import stays a deliberate action), and a row the server ingested from email in the background shows as new on the next pull whenever it arrives, not when it was received.

### Not matching the brief or board, and why

The undo window is 5 s against Round 9's 10 s. Long press changed meaning on Money (menu first, select inside it). Error toasts have no Try again button at most sites. The brief said "no system keyboard", and that is what ships, which removes browser style autofill and password-manager paste on money fields (none was used there). Screenshots in the three themes on a phone were not taken in this session.

### For Part H

TalkBack on: the keypad sheet end to end; Money row custom actions ("Set category", "Add note") and that the long-press menu is reachable; the hero (double-tap has no TalkBack equivalent; the eye button is the route and is labelled "Hide amounts" or "Show amounts"); the new Home refresh line is a polite live region; ErrorBanner action buttons; the undo snackbar (polite live region, 5 s may be short for a screen-reader user, consider a longer window when TalkBack is on).

## Part H progress note (offline and accessibility, 22 Nov 2026)

Built in finpilot-mobile and in the backend (one small, additive change), committed in each, not pushed, no EAS build, no OTA. `npx tsc --noEmit` clean, `expo lint` 0 errors (8 warnings, none new), contrast audit 639 passed 0 failed, backend `npm test` 84 of 84 files, `scripts/write-queue.test.ts` 41 passed, new `scripts/a11y-audit.mjs` clean. **TalkBack was not run by me and could not be.** The checklist for the owner is `docs/briefs/round14-part-h-talkback-checklist.md`.

### 1. Offline (U14)

**What already worked.** Home was cached per account in Round 13 Part A. Money reads the on-disk transaction list and Plan reads `plan:v2`, so both opened offline already; what they lacked was saying so. Both now show the Round 13 freshness line when a refresh fails with cached figures on screen ("Couldn't update. These numbers are from 3 hours ago." with Try again). Money records when its list was last fetched (`txns:all:at`), Plan the same (`plan:v2:at`). The Round 11 offline state is untouched and still shows when there is nothing cached.

**Queue.** `src/lib/writeQueueCore.ts` (pure, tested) and `src/lib/writeQueue.ts` (MMKV, the app wiring). Manual entries (Add transaction, Quick log) and single edits (the Add transaction edit form, a category set on Transaction detail, a note on Money) go through `createOrQueue` / `editOrQueue`: sent at once when online, queued when the phone cannot reach the server (no response, or a 5xx). A queued entry shows in Money at once with a "Waiting to sync" tag, a spoken "waiting to sync", and a toast "Saved on your phone. Waiting to sync." Tapping it offers Sync now and Remove it. Not queued: statement imports, deletes, splits, rules, and every other write. Those still fail with the normal error and Try again.

**Where it is stored.** MMKV store `automonie-write-queue`, key `write-queue:v1`, in the app's private storage, written before any send. It survives the app being killed and the phone restarting (the test builds a second queue over the same store, as a restart does). It is not encrypted, the same as the existing action queue and the transaction cache. Sign-out does not wipe it (that would lose what someone typed). Every entry carries its account id and is only listed and sent for that account, so another person signing in on the phone never sees or sends it, and the owner gets it back when they sign in.

**When it syncs.** On app foreground, every 30 s while anything waits, on sign-in, and on Sync now. There is no NetInfo package, so "back online" means the next send succeeds.

**What happens on failure.** Network, 5xx, 429, 408 and 401: the entry stays waiting and is tried again; nothing changes. Any other 4xx (the server will never take it): the entry is marked failed with the server's message, stays in the queue and in Money tagged "Could not sync", is never resent by itself and never blocks the entries behind it. A toast says "One entry could not sync. Open Money to retry or remove it." Only the person removes it (Remove it) or retries it. An entry leaves the queue only after the server has said yes.

### Dedupe decision (the dangerous part)

A manual POST had no cross-source check at all. The risk is the order. **Alert after entry** is caught by the ingestion path, but that only scored name similarity, and a hand entry "Lunch" never scores against "POS CHOWDECK LAGOS". **Entry after alert** (the offline case: the SMS reached the server while the phone was offline) was not caught anywhere. Changes, in `backend/lib/queuedWrites.js` and wired in `server.js`:

1. A queued create is sent with `queued: true` and the entry's id as `clientRef`. The server looks for a saved row within 2 days that is not itself a hand entry, same amount and direction, and either `matchScore >= 85` (the same threshold the alert path uses) or the same bank. If found, **no new row is made**: the entry is attached to the saved row as another observation (rule `queued-entry`) and the reply says `merged`; the phone toasts "Matched to a bank alert you already had, so it is not counted twice." A probable twin (70 to 84) is saved and the phone says "This might match a bank alert already in Money".
2. The ingestion path now also treats a saved hand entry as the same money as an arriving alert when bank, amount, direction and a 2 day window agree, even if the names differ. **This is a behaviour change for everyone, online users included, so it is the one thing to watch:** two genuine same-bank, same-amount payments within 2 days, one typed by hand and one arriving by alert, are now one row. I judged that the better failure; it is the same rule the share path already used (which asks, where the alert path now merges silently).
3. A hand entry is never merged into another hand entry. Two real payments you typed stay two.
4. `clientRef` makes a retry safe: if the first reply was lost, the second send returns the row that exists. Online saves are sent without `queued`, so the online path behaves as before apart from carrying the id.

Tests: `backend/lib/queuedWrites.test.js` (16) and `scripts/write-queue.test.ts`, which runs the real server rules behind a fake server: the exact case (N5,000 typed offline, the GTBank SMS saved first, both sync, one row), the other order, a lost reply retried, a restart.

### Queued edit to a row the server changed meanwhile

An edit is queued with only the fields the person changed and what they saw (`before`). On sync, a field applies only if the server still holds the value the person saw. **If the server changed that field meanwhile, the server wins and the field is reported back** ("Your category change was not applied because it was changed somewhere else first."). Fields the server did not touch still apply. Why: the server's change came from something richer (a statement import, an alert merge, the same person on another phone), silently overwriting it is the worse mistake, and the person is told and can set it again. A second queued edit to the same row folds into the first, keeping the first `before`.

### 2. TalkBack (U15)

**Labels.** `src/lib/a11yCopy.ts` (pure, tested). Amounts are spoken as words: `Amount.tsx` labels every figure, the Home hero reads "Safe to spend, two hundred and twenty seven thousand, three hundred and twenty six naira" with the hint "Opens how this was worked out" (it used to read only "See how this was worked out" and never the figure), and every Money row reads who, direction, amount, category and sync state. Charts each have one sentence: DonutChart ("Chart with 4 parts. Food is the biggest at 41 percent."), LineChart ("Line chart, 6 points, going up, ending Nov 20. Latest is ..."), and the Plan forecast. The heatmap, jars, coin stacks and the until-payday timeline already had labels from earlier rounds. **Icon buttons:** new `scripts/a11y-audit.mjs` lists every icon-only press target with no spoken label; it found 38 real gaps (close, back, trash, add, month arrows, clear search, fingerprint and others) and they are labelled now. It exits 1 if one comes back. It cannot see a label set through a spread or a wrapper component, and it only checks Pressable and TouchableOpacity.

**Hide mode and spoken labels: hide wins.** With Hide amounts on, no figure is ever spoken. An amount announces "Amount hidden. Press and hold to show it." (the existing rule in `hideAmounts.amountLabel`), the hero announces "Safe to spend, Amount hidden", a Money row leaves the amount out, and every chart summary drops its figures ("Amounts are hidden"; the donut keeps only a percentage share and the point count, which say nothing about size). A test fails if any hidden summary contains a naira word, a thousand or hundred word, or the sign. Press and hold (peek) speaks the figure for as long as it is held, as it shows it.

**Not done.** The Round 12 screen-matrix script was not run. Avatars and the Insights screens were not individually re-audited beyond the audit script and earlier rounds. Spoken amounts exist where `Amount.tsx` is used; a figure drawn inside a plain string is read as written (digits), and hide mode masks those already, but I did not sweep them for spoken form. The undo snackbar is still 5 s for TalkBack users (Part G flagged this); I did not change it.
