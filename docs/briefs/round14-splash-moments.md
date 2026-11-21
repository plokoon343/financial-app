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
