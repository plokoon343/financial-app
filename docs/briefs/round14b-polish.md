# Round 14b: Polish fixes from the owner's phone (22 Nov 2026)

Owner: Plo. Repo: finpilot-mobile. Model: Sonnet. Do these before anything else, one commit per item. Compare every fix against the design canvas boards (Home v2, Insights tab) in Dark, Light and Teal.

Design canvas: https://claude.ai/artifact/6ofX6fCBKTKbT5gnAmQQyD (read with the Artifact tool, not a web fetch).

**What the owner said was ugly, in their words: the Home layout, and the avatar art and how it is used.** Items 2, 3 and 8 are the direct answer to that, so they carry more weight than the rest.

## 1. Tab bar (most urgent)

The owner's phone shows Home, Money, +, Insights, Plan, "transac..." and "budget". Two screens leaked into the tab bar.

- Tabs must be exactly: Home, Money, +, Insights, Plan.
- Budget lives inside Plan (a section and its own stacked screen). Transactions lives inside Money. Move both out of the tabs folder or set `href: null`; check every deep link and notification that opened them still works.
- Active state: a mint pill 60 x 32 px with 16 px radius behind the icon only, as on the Home v2 board. Not a square block, not covering the label. Icon outline when inactive, filled when active, same icon set on all tabs.
- Labels in sentence case, never cut off, Poppins 11 px.

**Already done, 22 Nov, commit `241626a`:** the immediate leak is fixed in `src/components/PillTabBar.tsx`. A custom tabBar is handed every route and `href: null` was not reliably visible on the descriptor, so the visible set is now explicit (the `icons` map plus the + slot). The rest of item 1 (moving the screens out of the tabs folder, the pill geometry, the labels) is still to do, and the explicit list should stay as the guard.

## 2. Mood note on Home

The "Proud: you hit a 7 day streak / Open You / Close" banner pushes Home down and looks like an error bar. Replace with a small speech bubble pointing at the avatar, one line, auto-hiding after 4 seconds, tap the bubble or the avatar to open You. Once per mood change, not every open.

## 3. Avatar on every theme

Light theme shows the initial "S" while Dark shows the built avatar. The saved avatar must render on every theme and every screen (Home, Insights header, You, loader, notifications). The initial only appears when no avatar has ever been saved. The count dot sits at the top-right edge, 18 px, never over the face.

## 4. Nothing under the tab bar (O4 again)

Still broken: Home's insight card and the Budget hint text sit under the tab bar. Apply one shared bottom inset (tab bar height plus FAB overhang plus system nav inset) to every scroll view through a single hook or wrapper. Add it to the screen-matrix check from Round 12 Part F.

## 5. Light theme look

- One font family for headings: Poppins. The Budget title is in the system font.
- Cards use either a 1 px border or a soft shadow, never both. Use the border on all three themes for consistency.
- Background: flat theme canvas with the texture under the light tint (Round 14), not a gradient.
- Muted greys must still pass 4.5:1 on the light canvas.

## 6. Budget screen (now inside Plan)

- Remove the second floating + button; use an "Add budget" button in the section header. The centre + stays the only floating button.
- Chart tooltips stay inside the chart bounds and never cover the line's last point.
- Move "Tap a budget to edit, long-press to delete" into the "?" sheet; long-press must also have a visible alternative (an edit button on the card).

## 7. Insights page leftovers

- The three chips at the bottom (7-day streak, "Streak saved, free freeze used", "Ember-months alert") look like leftovers. Streak lives on the avatar and in You. "Streak saved" becomes a one-time notification. "Ember-months alert" becomes a proper insight card with a sentence that explains it, or is removed.
- The snowflake glyph is replaced by an icon from the icon set.
- The bar chart is clipped at the top; give it its own padding.
- The page may end after the last card; no large empty area.

## 8. Home details

- Story circle labels on one line: "Last week", "Yesterday", "Badges". Equal widths.
- "INSIGHT, 1 OF 3" label and the page dots go inside the card, not above it.

## 9. App icon shortcuts

The four shortcuts show the generic Android robot icon. Give each its own monochrome icon in brand teal: clipboard (Paste a bank alert), notes and coins (Log cash), stacked cards (Quick look), eye with a line (Hide amounts).

## When done

Screenshots of Home, Insights, Plan with Budget, and the long-press shortcuts on all three themes, plus the screen-matrix output for Home and Plan. Confirm no copy rule was broken.

## Context filed with this brief

- The build the owner tested is `e72b96b9`, carrying Rounds 13 and 14. Backend is live on `3c64317`.
- Item 9 changes native resources (shortcut icons), so it needs an EAS build, not an OTA. Rounds 13 and 14 already added two native dependencies, so the next build is a full native one anyway.
- Item 4 is the third attempt at the same class of bug: Round 12 Part F wrote the overfill rules and its screen-matrix script has still never been run. Running it is how this stops recurring.
- Item 3 is the owner's "avatar art and how it is used" complaint in its most concrete form: an avatar that silently falls back to an initial on one theme reads as the feature not working at all.
