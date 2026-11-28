# Round 15 queue, from the owner's 28 Nov device test

Order matters. Anything marked blocked does not start until its blocker clears.

## Done this round

- Insight feedback stops asking once a type is called useful. Remembered on the phone, cleared on
  sign-out. "Not for me" still needs two taps to hide a type, which was the original design.
- Swipe Note and Category tiles use the gesture-handler Pressable, so Android stops losing the tap
  to the pan gesture.
- The note sheet lifts above the keyboard, so Save note is reachable.
- Shipped as OTA update on the preview branch from `99b1661`, Android runtime `5a853d64`, which
  matches build `2cf213f5`. Build `e72b96b9` is on a different runtime and will not receive it.

## 1. Waiting on the design chat (blocked)

Context pack is `docs/briefs/round15-design-input.md`. Nothing in this group starts until the spec
comes back, because every item needs the same scales to be decided once.

- Spacing scale and type scale as real tokens in `src/constants`, then applied.
- Section pattern, then Home sectioned and the You tab sectioned so the group headings carry weight.
- Transactions list: row spec that survives a two-line merchant name, day header spec, and a rule for
  what may sit on the second line.
- Button hierarchy: primary, secondary, tertiary, destructive, inline link, with one primary per
  screen.
- Empty states: what a brand new account sees instead of three "come back later" cards stacked.
- Web parity for whatever lands, since the web app shares the intents but not the components.

## 2. Not blocked, can start any time

- **Email inbound is bouncing.** `550 Sender IP reverse lookup rejected` comes from Cloudflare Email
  Routing on automonie.app, before our worker runs. Check the routing rule or catch-all exists and
  the destination is verified. If Cloudflare keeps rejecting Google's IPv6 senders, move inbound to
  Brevo inbound parsing, which we already pay nothing for. Until this is fixed, email forwarding is
  advertised but broken for anyone who tries it.
- **Calculation accuracy pass.** Tests pass (84 of 84 backend lib files) but nothing has been
  verified end to end against a real ledger. One worked example per number: balance, safe to spend,
  spent today, budget remaining, cashflow projection, income total with self-transfers excluded,
  insight percentages. Each one traced from the rows that feed it.
- **Seed a test account on production.** Named in the 28 Nov handoff as the thing that unblocks every
  future session: screenshots in all three themes, the screen-matrix script that has never run, and
  the Play reviewer account, all from one piece of work.

## 3. Product work the design chat is also being asked about

These need the chat's answer before they are specified, but they are build work, not UI work.

- Cash and envelopes: a withdrawal that becomes a cash balance the budget can draw down.
- The assistant: questions about your own ledger, with computed numbers and AI only doing the
  wording. Flag which part of an answer is which.
- Loans: balance, interest, schedule, reminders. Today the app only labels loan money so it stays out
  of income and spending.
- Tax: the smallest honest version, probably a year end summary rather than advice.
- Onboarding: ten steps today, and the SMS permission ask sits inside it.
- A new automatic import rail. Notification listener access is the strongest candidate on paper.

## 4. The audits, last

Run only after the UI work lands, because the UI work would invalidate them.

- Performance: the known lag root cause (refetch on focus pulling the full transaction list) is
  written up in memory and has never been applied.
- UI: contrast, touch targets, TalkBack, reduce motion, all three themes, the screen matrix.
- Security: backend had a pass already (NoSQL injection guard, CSP). This one covers the newer
  surfaces: share ingestion, email inbound, the assistant, billing.

## 5. Owner side, not ours

- Play identity verification: the rejected document was proof of address, not ID. Send a bank
  statement or utility bill dated in the last three months, name matching the payments profile
  exactly. Attempts are limited.
- Twelve testers for fourteen continuous days, the reviewer account, eight screenshots.
- Hourly call to `/api/cron/nudges` with `CRON_SECRET`, so scheduled pushes fire.
