# Round 16 device test: what to check on build `ae4a489a`

29 Nov 2026. Build `ae4a489a`, runtime `f1186b7a`, preview channel.

**If it will not install, suspect the download, not the build.** Settled on the owner's phone on
29 Nov with `adb`: the copy on the phone was exactly the right length (115,277,209 bytes) yet
hashed `435d6768...` against the real artifact's `e84d2386...`, and the installer said
`INSTALL_PARSE_FAILED_NO_CERTIFICATES ... SHA-256 digest of contents did not verify`. The
connection silently corrupts large downloads; two PC downloads also died mid-transfer that evening.
A matching file size proves nothing, only a hash does.

Install over USB instead, which avoids the phone's download entirely:

```
adb install -r <apk>
```

Platform-tools are an 8 MB download from Google and are not committed to the repo.

Two earlier theories were wrong and are recorded so they are not retried: it was not a signing-key
change between builds (EAS holds one keystore, last touched around June 2026, so `2cf213f5` and
`ae4a489a` share a signature), and not Google's developer verification, though the device does
carry `com.google.android.verifier`.

If you do end up uninstalling, you lose local-only state (app PIN, theme, cached rows, week-one
progress, insight history); the ledger is server-side and survives.

Ordered by how likely each one is to be wrong, not by part number. If you only have ten minutes, do
section 1 and stop: it is the judgement call I cannot make without a thumb.

**Read section 0 first.** Four things in this round correctly show nothing most of the time, and
without that list you will report them as missing.

---

## 0. Things that look broken but are not

| What | Why it may show nothing |
|---|---|
| **Running balance** on Money rows | Needs `financial-app` `f614270` deployed to Render, which has NOT happened. Until then the column is empty by design. Even after deploying, it only appears for an account where *every* row we hold carries a bank-stated balance. |
| **The greeting fact** on Home | It shows one fact only when there is a real one: salary landed today, a bill due inside 2 days, over budget, payday inside 2 days, a streak milestone, an unopened recap, or 3+ rows to sort. On a quiet day it is silent, and that is the rule, not a bug. |
| **Tab badges** | Money needs rows actually needing a category; Insights needs an unopened recap; Plan needs a bill due inside 2 days. No conditions, no dots. Home never gets one, ever. |
| **The onboarding picker** (Part G) | `/setup` only runs for a brand new account, so your signed-in account will never see it. See section 6 for how to reach it. |

---

## 1. The haptics (do this first)

This is the largest behaviour change in the round and the one most likely to be wrong. 289
vibration call sites existed; four actions vibrate now and everything else is silent.

**Should be completely silent:**
- Tapping any tab
- Tapping filter chips on Money
- Opening the `+` sheet
- Pulling to refresh on Home
- Tapping any settings row
- Pressing any button

**Should still vibrate:**
- Saving a transaction (CONFIRM)
- Sorting a row's category, including the swipe-left Category tile (CONFIRM)
- Typing on the amount keypad (CLOCK_TICK, a light tick per digit)
- Long-pressing a row to enter select mode (LONG_PRESS)
- An error, e.g. save with no network (REJECT)

**The verdict I need:** does the app feel *calm* or *dead*? Android's own guidance says constant
vibration numbs people to the buzz that matters, which is why this went so far. But if it has gone
too far it is one file to soften: `src/lib/haptics.ts`, where every silenced name is listed with a
comment. Tell me which ones you want back and I will put them back.

---

## 2. The transactions list (the rhythm complaint)

This is the specific thing you reported: the list rhythm breaking on two-line merchant names.

1. Open **Money**. Find the longest merchant name you have.
   - The row must stay **64 px** and cut the name with an ellipsis. It must **not** grow.
   - The amount must never be truncated. The name gives way, not the figure.
2. The second line should read **`Category · Account`** and nothing else.
   - The account only appears when the account switcher is on **All accounts** and you have 2+.
   - No time of day. No tinted category tag (that is gone on purpose).
   - A category the app guessed reads **`Food?`** in amber, with no dot and no chip.
3. **Day headers**: "Today" / "Yesterday" / "Thu 26 Nov" on the left in plain text, not uppercase
   grey. Day totals on the right, spending first, then money in only if non-zero.
   - Scroll: the header should stick while its own day scrolls past.
4. **Repeat icon** on the tile corner for salary and subscriptions. Needs 3+ different months at a
   similar amount, so a new-ish ledger may show none.
5. **Export**: the share icon beside the filter icon. Pick a month, apply a chip, then export CSV.
   The file must contain exactly the rows on screen, with no naira signs and no thousands
   separators in the amount columns.

Then **Settings → Display size → largest**, return to Money: rows should now grow and names may
take two lines. At normal size they never do. That switch happens at font scale 1.3.

---

## 3. Home and Settings (the "undifferentiated stack" complaint)

**Home**
- The "Today" row (Spent today / Bills this week / Goal) should be **open on the background** with
  no card borders. Three of the old boxes are gone.
- "Recent" should be one grouped region of **at most 3 rows**, with its heading outside and above.
- Section headings should have noticeably more air above them than between the rows inside.

**Settings**
- Each group heading now sits **outside** its block, not tucked inside the same box.
- 32 px between groups, so they read as separate groups rather than one scroll.
- Rows that open a detail screen have **no subtitle**. Switch rows keep theirs (deliberate: a
  switch opens nothing, so there is nowhere for the explanation to go).
- Scroll to the bottom: **Log out** and **Delete account** sit in a danger zone well below the last
  group, separated by distance rather than by shouting red.

---

## 4. Themes and the new settings

Run sections 2 and 3 in **Dark, Light and Teal**. Teal has never been seen with the new surfaces,
so it is the highest-risk theme. I kept Teal's existing ground because the spec's proposed `#0A4F51`
dropped muted text to 3.67:1 against the 4.5:1 it needs, but how the new region and raised surfaces
sit over the Round 14 texture is computed, not seen.

**Settings → Look and feel:**
- **Automatic** theme row below the three tiles. Tap it. The line under it should say what it is
  following: "Following your phone, now dark" if your phone has a preference, otherwise
  "Light by day, now light" or "Dark from 7 pm, now dark".
  - Worth a check near 7 pm: it re-reads every minute, so it should switch without reopening the app.
  - Teal is deliberately never automatic.
- **Data saver** switch. Turning it on should stop logo downloads (rows fall back to coloured
  initials) and heavy animation. Shadows deliberately stay, since they cost no data.

---

## 5. Smaller things, quick to confirm

- **Hero amount**: the naira sign should be visibly smaller than the digits (80%), and kobo smaller
  still and raised (60%) where an amount has them. A short form like `₦6.63M` keeps its `.63` full
  size on purpose, because there it is a significant digit.
- **Logo tiles**: radius should look the same on a 40 px row tile and a larger card tile. A wide
  wordmark should not be stretched. A merchant with no logo should get the same coloured initial
  every time, including after a restart.
- **Tap the active tab** you are already on: it should scroll to the top.
- **Tab switching**: a 150 ms crossfade, no sideways slide.
- **The `+` button**: on Plan it should offer "Add a bill" first; on Money, "Add manually"; on Home
  and Insights, "Paste a bank alert". Nothing should be missing from the list, only reordered.
- **Save anything**: the primary button should shrink into a tick for 600 ms before the sheet closes.
- **Insights → "Past insights"**: every insight the app has shown you, searchable, grouped by month.
  Will be thin at first since it only records from now on.
- **Plan → budgets**: a thin marker on each bar showing where spending should be today. Ahead of
  pace turns the bar **amber**, never red.
- **Any share button**: a line above it naming what the card shows, ending "No amounts." Share one
  to WhatsApp status and the file should be under 300 KB.
- **A transaction's detail**: the source should name the bank, e.g. "From an OPay notification" or
  "From your GTBank email", rather than "Bank app notification".
- **Read-only chip**: on the automatic tracking screen at the notifications switch, and beside the
  first sample alert in the practice flow.

---

## 6. Part G, which your account cannot reach normally

`/setup` only runs for a brand new account, so the rebuilt "Where do you keep money?" picker will
not appear on a signed-in account. If you uninstalled to install this build you may have been
signed out, in which case signing back in does NOT re-run setup: setup is per-account, not per
install. Two ways in:

1. **A throwaway account** (the real test). Sign up fresh and go through setup. Check: real logos
   instead of grey two-letter marks, three groups (Banks / Wallets / Savings and investing), 8 per
   group with the rest behind the search, the placeholder saying how many more ("Search 15 more"),
   "Not listed? Add it by name", and the header reading "Step 4 of 10, 6 left, About 2 minutes".
   Then sort the sample alert: small burst plus one CONFIRM buzz.
2. **Your own account, partially**: Settings → Banks and accounts shows the new Bank / Wallet /
   Savings badge on each account, which is the OB5 half. A PiggyVest row should no longer look like
   a bank row.

---

## What I could not check at all

No screenshots in any theme, no screen matrix at 320/360/412 dp, no TalkBack pass. All of Round 16
is verified by `tsc`, by unit tests, and by contrast ratios computed from the palette. **Nothing has
been seen running.** The matrix still needs `adb`, a device and a seeded test account, which is the
blocker named in the 28 Nov handoff.

One more thing worth watching: anything the Round 15 OTA delivered is **baked into this build**
rather than arriving separately, because this is a different runtime. If a Round 15 fix looks
missing (insight feedback repeating after "Useful", swipe tiles eating taps, the note sheet hiding
under the keyboard), tell me, because it would mean those fixes never reached the committed tree.

## Reporting back

Most useful to me, in order: the haptics verdict, anything in section 2 that still breaks rhythm,
and anything in Teal that reads worse than Dark. Screenshots of a wrong screen beat a description.
