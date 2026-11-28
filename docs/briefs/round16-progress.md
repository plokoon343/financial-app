# Round 16 progress: the UI system and quick wins, phase A

Written 29 Nov 2026. Source of truth for the round: the Round 15 spec doc sections 2 and 3
(Claude Docs, "Automonie Round 15: UI system, import rails and product answers") and the Round 2
idea bank, phase A only. Where they disagreed the spec doc won, as instructed.

Commits, in order, all local and unpushed:

| Part | Commit | Repo |
|---|---|---|
| A tokens | `4c0b3a7` | finpilot-mobile |
| B containers and buttons | `44a4252` | finpilot-mobile |
| C screens | `4290d1d` | finpilot-mobile |
| C (TX11 server half) | `f614270` | financial-app |
| D navigation | `6bbe5c3` | finpilot-mobile |
| E motion and haptics (partial) | `0b99bab` | finpilot-mobile |

**Parts F, G, H and I were not started.** The usage allowance ran out during Part E. Nothing from
them is half-built: no files were created for those parts, so picking them up is a clean start from
the brief. The bottom of this note lists them with what each one needs.

---

## Part A, tokens: done

- `src/constants/spacing.ts`: the seven steps (4, 8, 12, 16, 24, 32, 48), each with the job the
  spec gives it, plus `shape` (card 24, region 20, tile 12, pill) and `size` (row 64, settings row
  56, logo tile 40, text inset 68, touch 44). The section rule (between-section air at least 2.5x
  the air inside a section) is a function, `sectionRuleHolds()`, so the test reads it rather than a
  comment nobody checks.
- `src/constants/type.ts`: six styles at the spec's sizes, line heights and weights. Nothing sets a
  font family: Poppins comes from `components/text.tsx` and Inter with tabular figures from
  `Amount.tsx`, which Round 11 Part A already settled, so the spec's "Poppins for words, Inter for
  amounts" was already true and needed no change.
- Surfaces: `canvas`, `region`, `raised`, `hairline` on all three themes.
- `src/constants/status.ts`: the six fixed status variants (VL7), free of React Native imports so a
  test can read them. Each carries an icon as well as a word (AC2) and Over sits on amber, never
  red (AC10).
- `ELEVATION` and `raisedShadow()` (VL8): one soft shadow on Light for raised cards only, nothing on
  Dark or Teal.

### The Teal canvas: kept at `#052825`, did not take `#0A4F51`

The spec's own rule is to keep the existing value if it already passes contrast, and it does, while
the proposal does not. Measured:

| | text `#f1f5f9` | textMuted `#9aa3b2` | textFaint `#8b93a1` |
|---|---|---|---|
| current `#052825` | 14.34 | 6.18 | 5.08 |
| proposed `#0A4F51` | 8.52 | **3.67** | **3.02** |

Both muted tokens need 4.5:1 and the proposal misses on both. The proposed translucent region and
raised surfaces were dropped for the same reason: white at 7% over `#0A4F51` leaves textMuted at
3.06:1, and even over the current ground white at 7% and 11% leaves textFaint at 4.16:1 and 3.64:1,
where Teal's existing opaque surfaces hold 5.40:1 and 4.56:1. So Teal keeps `#052825` /
`#0e211f` / `#153029` / `#204a42`.

Dark and Light took the spec's values as written. One hair's-breadth exception: Light's canvas stays
`#f4f6fa` rather than the spec's `#F4F9F6`. Both are near-white, the difference is invisible, and
`canvas` is an alias every screen already draws from, so changing it would churn the whole app to no
visible end.

## Part B, containers and buttons: done

- `components/section.tsx`: `Card`, `Region`, `SectionHeading`, `Hairline`. The third container,
  open layout, has no component on purpose: it is content straight on the canvas. Cards never nest,
  and a Card inside a Card warns in development through a context, so it fails on the phone rather
  than in review.
- "Replace ad hoc cards app-wide" was done at the import, not at 65 call sites: `ui.tsx` re-exports
  the real `Card`, so every screen already importing it picks up the new container. No churn and no
  chance of one screen being missed.
- `components/Buttons.tsx`: Primary, Secondary, Tertiary, QuietLink, Destructive at the spec's exact
  fills, text, heights and radii, with the numbers in `lib/buttonRules.ts`. `ui.tsx`'s `Button`
  delegates to Primary (and Tertiary for the old `ghost`), so the hierarchy reached existing
  screens too.
- Pressed: 0.97 and 8% darker. A hex fill is darkened outright; a translucent one takes a black
  scrim of the same weight, because lowering the channels of a translucent teal would *lighten* it
  against a dark canvas.
- Accent rules are code, not prose: `ACCENT_USES` plus a test that no accent is claimed by two uses.
- `StickyBar` for AC9.
- One primary per screen, warned in development, registered by route so the warning names the route
  and the count.

## Part C, screens: done

The transactions row, day headers, the recurring mark, the running balance, export, Home, the
greeting, Settings and empty states all landed. Detail is in commit `4290d1d`; the three things
worth repeating here:

- The row broke on a two-line merchant name because it grew. It is 64 fixed now, name one line with
  an ellipsis, amount measured first. Auto height arrives only at font scale 1.3.
- TX11 needed the backend, and `never estimated` is why. The bank's own balance is already stored
  per transaction in `mergedFrom[].balanceAfterKobo`, so `backend/lib/rowBalance.js` reads it off
  and stamps `balanceAfter` additively. No schema change, no migration, works on rows already in the
  database. The client shows the column only for an account where *every* row it holds carries one,
  so it never reads as a sequence with holes.
- Empty states are written as progress. Home collapses Today, For you and Recent into one
  "Day 2 of 7" card for the first week, because three sections each saying come back later is the
  worst possible first run.

## Part D, navigation: done

Tab badges on exactly three tabs, the + that leads with the action matching the current tab, and the
active-tab tap that scrolls to top. Three edges worth knowing: the bill window is two days; an
overdue bill does **not** badge Plan (it belongs to the Money queue, and a dot that can never clear
is a dot users learn to ignore); and Money's dot counts the whole ledger, not the month on screen.

Badge facts come from the screens that already fetch them via `lib/tabBadgeStore.ts`, so the tab bar
makes no second request, and they are cleared on sign-out.

## Part E, motion and haptics: three of six items

Done:

- **MO1, haptics.** Four things vibrate, through Android's action constants: CONFIRM on a save and a
  sort, REJECT on an error, CLOCK_TICK on the amount keypad and sliders, LONG_PRESS on select mode.
  Everything else is a no-op, which is most of the change: the app had **289 vibration call sites**
  and a tap, a tab switch, a chip, opening a sheet and pulling to refresh were all buzzing. The old
  names are kept and mapped rather than swept, so no stray buzz survives in a site a sweep missed.
- **MO10, the reduce-motion column.** `src/constants/motion.ts` holds every animation with its still
  version in the same row, and the test fails if an entry lacks one.
- **MO3** needed no change: `RollingNumber` is used in exactly one place, the hero. `COUNTS_UP` now
  names that place so a future caller has to argue with a constant.
- **MO4**: tabs crossfade in 150 ms, no slide.

Not done:

- **MO5**, the primary button shrinking into a tick for 600 ms after a save. `MOTION.tick` is
  defined and tested; no sheet reads it yet.
- **MO7**, the loading rule. `loaderShape()` is written and tested (nothing under 400 ms, skeleton
  from 400 ms where the layout is known, staged past 3 s); the loaders do not call it yet. Wiring it
  means `components/Skeleton.tsx`, `LoaderContent.tsx` and `LongWait.tsx`.

---

## The two new rules

### No raw padding, margin, gap, font size or radius

`scripts/token-lint.mjs`, `npm run lint:tokens`. It reads `src/app`, `src/components` and
`src/screens`. The brief said `src/screens`, but this app's screens are expo-router files in
`src/app` (only two screens live in `src/screens`), so all three UI folders are covered.

**The app started at 3,698 raw values across 157 files.** Converting all of them in one round beside
the rest of this work was not realistic, and a 3,698-line mechanical diff would have buried the
actual design changes. So the lint runs as a ratchet:

- `scripts/token-lint-baseline.json` holds each file's count as of the start of Round 16.
- A file's count may fall but never rise.
- A file absent from the baseline must be clean, so every new file is held to the rule in full.
- A file cleaned to zero must leave the baseline or the lint fails, so the budget cannot silently
  stop shrinking. `--prune` does that, `--list` shows the offenders.

Current: **3,643 across 155 files**, down 55 from 3,698, with every file this round touched coming
out clean. Two files left the baseline entirely.

### One primary button per screen

`components/Buttons.tsx` counts mounted primaries per route in `__DEV__` and warns with the route
name and the count. `BUTTON.primary.maxPerScreen` is 1 and the test holds it.

### Test results

All pass, run individually with `npx tsx`:

```
tokens, button-rules, txn-row-view, export-list, greeting-fact,
empty-view, nav-rules, motion-tokens
```

Regression check on the existing suites touched by this round: `money-view`, `home-view`,
`layout-rules`, `settings-view`, `plan-view` all pass. `npx tsc --noEmit` is clean on the committed
tree. Backend `npm test`: **85/85 test files**, including the new `rowBalance.test.js`.

Diff searched for emoji, the em dash character and the word "Transfer" in a row title: **clean on
all three.**

---

## Clashes with deliberate code: listed, not changed quietly

Three, as the brief asked.

1. **Caption size.** The spec puts chips on `type.caption` (11 px). `ds.tsx`'s standing rule is that
   nothing in the app is smaller than 12. The caption token exists at 11 for eyebrows and tab
   labels, where it reads, but status chips keep `type.meta` at 13: dropping a readable status to 11
   would undo a deliberate accessibility floor. **Your call** if you want the spec followed to the
   letter here.

2. **The disabled button cannot meet its own rule by fill.** The spec says a disabled button "never
   drops below 3:1 against the canvas so it is still seen as a button", and in the same sentence
   gives it a `surface.region` fill. A fill alone cannot do it: region reads 1.10:1 against the
   canvas on Dark, 1.08:1 on Light, 1.06:1 on Teal. The shape is carried by a 1 px `borderStrong`
   edge instead, measuring 3.32 / 3.31 / 3.47:1, so the intent holds and the rule is met.

3. **Settings subtitles.** The spec says "no subtitles inside rows; explanations live on the detail
   screen." Followed wherever there *is* a detail screen: a row with `onPress` drops its subtitle. A
   switch row keeps its subtitle, because a switch opens nothing, so there is nowhere for "Blocks
   screenshots and screen recording across the app" to go, and dropping it silently would leave the
   user guessing what the switch does.

One more thing changed that was deliberate, and the spec explicitly replaces it, so it is recorded
rather than listed as a clash: the tinted per-row category tag from Round 11 is gone from the Money
row, replaced by plain `category · account` meta text. A tag on every row is what made the list read
as noise, which is the owner's own complaint.

---

## Screenshots and the screen matrix: NOT DONE, and could not be

Stating this plainly rather than implying a check that did not happen:

- **No screenshots exist** in Dark, Light or Teal for any changed screen.
- **The screen matrix did not run** at 320 / 360 / 412 dp or font scales 1.0 / 1.3 / 2.0.
- **No TalkBack pass** was made.

The blocker is the one the 28 Nov handoff already named: there is no test account seeded on
production, and no device attached to this session. `finpilot-mobile/scripts/screen-matrix.mjs` has
still never run. Everything above is verified by `tsc`, by the unit tests, and by contrast figures
computed from the palette; **none of it has been seen on a phone.**

Items most likely to need a device to confirm, in order:

1. The 64 px fixed row at font scale 1.3 and 2.0, where it switches to auto height. The logic is
   tested; how it *looks* at 2.0 is not.
2. Teal's region and raised surfaces against the Round 14 texture. The contrast is computed, the
   look over a textured ground is not.
3. The haptic change. 289 sites went quiet; whether the app now feels *dead* rather than calm is a
   judgement only a thumb can make. This is the item most likely to come back as "too far".
4. Settings with the heading outside the region, and whether 32 px between groups reads as intended
   on a 360 dp screen.
5. The sticky day header against the new 24 / 8 spacing.

## Not started: Parts F, G, H and I

Clean starts, nothing half-built.

- **Part F, visual details.** VL5, the naira sign at 80% and kobo at 60% raised: `NAIRA_SCALE`,
  `KOBO_SCALE` and `KOBO_RISE` are already in `constants/type.ts` waiting for `Amount.tsx` to use
  them. VL6, the LogoTile rules: `components/LogoTile.tsx` already derives its fallback colour from
  the name so it is stable, and already paints the white tile first; what is left is the 12 radius
  from `shape.tile` and the 6 px inner padding.
- **Part G, accounts and onboarding.** OB1's starter list of 23 providers needs adding to the manual
  logo override list (`src/lib/merchantLogos.ts` and the Round 11 logo service). OB2, OB5, OB6, OB7,
  OB8 are all in `src/app/setup.tsx` and `src/app/onboarding.tsx`. `lib/onboardingFlow.ts` already
  has resume support, so OB7 may be close to done already: check before building.
- **Part H, settings and comfort.** AC3 looks already done: `lib/a11yCopy.ts` has `spokenNaira` and
  `hideAmounts.ts` has `amountLabel`, both already wired through `Amount.tsx`. AC8 is close:
  `moneyView.addedFromLabel` exists but says "Bank app notification" rather than the brief's "From
  an OPay notification", so it needs the provider name folding in. `ReadOnlyChip` for AC5 is already
  built in `components/StatusChip.tsx` and just needs placing at the three spots. YU5, YU8, AC4 and
  AC10 are new work.
- **Part I, small extras.** SH2, SH4, IN8, PL7 are new. PL11 needs a decision first: grep says loans
  exist only as a *label* that keeps money out of income and spending, with no balance, no interest
  and no schedule. Per the brief, **skip the Loans card and say so** — which this note now does.

## Nothing pushed

Six commits sit local on `main` in two repos, as instructed. No build, no OTA, no deploy. The
backend change in `f614270` is additive and live-safe, but it is not deployed.
