# UI handover pack: the screen atlas

What a designer outside the repo needs in order to redesign the Android app accurately, built from
the code rather than from memory.

- **The page to send them**: https://claude.ai/artifact/Qk3qBNRtGaq7vgsSbMfUhd
  Private by default. Share it from the page's own Share menu before sending the link.
- Built 30 November 2026 from `finpilot-mobile` at that day's `main`.

## What is in it

- All 76 screens (`src/app` plus the two in `src/screens`), each with its route, file, line count,
  title, whether it is a tab, a stack screen or a modal sheet, the code's own note about it, its
  headings, its buttons, its empty state, sample copy, the components it uses and the endpoints it
  calls. Searchable and filterable.
- The live colour tokens for all three themes, 84 per theme, straight out of `src/constants/colors.ts`,
  with the radius tokens.
- The 122 shared components with their exports and what each is for.
- The rules a redesign has to obey: copy rules, amounts through `Amount.tsx`, three themes, the
  accessibility floors, offline first.
- What we want back, in order of value: spacing scale, type scale, section pattern, button hierarchy,
  then per-screen rules for Home, Money and You.

## Screenshots

60 real screens, captured off the owner's Samsung SM-A155F over USB on 30 November 2026, in all three themes, with the app's hide-amounts mode on so no naira figure appears anywhere. `scripts/capture-screens.mjs`
in the mobile repo does the capture: it opens each route by deep link, waits, and pulls the PNG.

- Web-sized copies live in `shots/teal-web` and are what the published page serves.
- The full-resolution PNGs stay out of git (see `.gitignore`); they are on the owner's machine in
  `shots/teal`.
- All three themes are captured: `shots/teal`, `shots/dark` and `shots/light`, with web-sized copies
  in the matching `-web` folders. The published page has a switch so any screen can be compared
  across the three.

A seeded demo account is still worth having for the Play reviewer, and `backend/.env` points at a
local MongoDB, so the earlier seeding went to the local database and not production.

## Regenerating it

```
node docs/design/ui-handover/extract-screens.mjs <path to finpilot-mobile> <out>/screens.json
node docs/design/ui-handover/build-atlas.mjs      # reads screens.json and components.json beside it
```

`build-atlas.mjs` expects `screens.json` and `components.json` in its own folder and reads
`src/constants/colors.ts` from the mobile repo at the path set at the top of the file. It writes
`atlas.html`, which is then published to the same artifact URL so the link never changes.
