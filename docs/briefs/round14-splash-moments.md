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
