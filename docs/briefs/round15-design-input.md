# Context pack for a design chat: Automonie, Round 15

Paste this whole file into a fresh Claude chat. It carries everything the chat needs to answer two
questions properly:

1. A gestalt-led UI pass over the app (sectioning, spacing, button hierarchy, accent).
2. A new way to get transactions into the app automatically.

There is a third block of product questions at the end (cash envelopes, AI budgeting, loans, tax,
onboarding) that the same chat can reason about.

What comes back from that chat gets handed to Claude Code, which builds it. So the answer has to be a
spec a builder can follow: named tokens, numbers, per-screen layout rules. Not mood boards.

---

## 1. What the product is

Automonie is a Nigerian personal finance app. Android first (Expo / React Native), with a web app
(React + Vite) and a marketing site (Astro). Backend is Node + MongoDB on Render.

The core promise: you do not have to log anything. The app reads your bank alerts and turns them into
a ledger that is already categorised, already deduplicated, and already honest about what is spending
and what is just you moving your own money around.

Who uses it: Nigerians with two to five accounts and wallets at once (GTBank, Access, OPay, PalmPay,
Kuda, Moniepoint, PiggyVest), paid in a lump at month end or irregularly, spending mostly by transfer
and some in cash. Many are students or corpers. Data is expensive, phones are mid range, and trust is
low: a money app that looks like a scam loses the user in one screen.

### How money gets in today

- **SMS alerts on Android.** The app reads the bank alert inbox and parses each alert with a
  deterministic parser (no AI in the money path). This is the main source.
- **Share to Automonie.** Share any alert text from any app into Automonie; same parser.
- **Email forwarding.** Forward bank alert emails to a per-user address and they get parsed.
- **Statement upload.** PDF or CSV statements, parsed deterministically, with an LLM fallback and a
  reconciliation oracle that checks the parsed rows against the statement's own totals.
- **Manual entry**, plus a cash-breakdown screen for a withdrawal the user splits into categories.
- **Bank APIs (Mono) are built but switched off.** Open banking in Nigeria costs per account per
  month and covers the wallets our users actually live in poorly. We cannot carry that cost yet.

### Hard constraints a design answer must respect

- **No em dashes anywhere in copy. No emoji.** Plain Naija English, short sentences.
- **Rules decide money and direction. AI only words things.** No model may change an amount, a sign,
  a category the rules are sure of, or a balance.
- Every amount renders through one component that supports a hide-amounts privacy mode.
- Three themes ship: Dark, Light, Teal. Any new surface must work in all three.
- Offline first. The list renders from cache and writes are queued.
- Accessibility: 44 px minimum touch targets, text contrast 4.5:1, non-text 3:1, TalkBack labels on
  everything, reduce-motion honoured.

### The design system as it stands

- Brand teal `#139DA0`, mint `#1DD3A8`, leaf `#44BC7E`. Dark ground `#0B0E11`, card `#15191E`,
  hairline `#232830`.
- Radius tokens: `tile 14`, `chip 20`, `section 24`, `hero 30`.
- Type is Poppins. There is no formal type scale: sizes are picked per component (11, 12, 13, 15, 17).
- There is no spacing scale either. Padding is hand picked per card, mostly 16 or 20, gaps 6 to 14.
- Navigation is five tabs: Home, Money, a centre add button, Insights, Plan, plus You.

**This is the root of the complaint.** The palette is fine. What is missing is a system: a spacing
scale, a type scale, a section pattern, and a button hierarchy that the whole app obeys.

---

## 2. The owner's UI complaints, exactly

These come from a device test of the current build.

1. **Settings (the You tab) reads as one long undifferentiated list.** It does have group headings
   (MONEY SETUP, PRIVACY AND SECURITY, APP) but every row has the same weight, so the headings do no
   work. The owner drew lines on the screenshot showing where the sections should visibly break.
2. **Home needs sectioning too.** Today it is a hero balance card, three small stat tiles, an insight
   carousel, then a Quick look list. It reads as a stack of cards with no hierarchy beyond size.
3. **The transactions list spacing is wrong.** Rows are 60 px minimum with 8 px vertical padding and
   a 12 px gap. Long merchant names wrap to two lines and the row grows, so the rhythm breaks. Day
   headers (TODAY, YESTERDAY, THU 26 NOV) carry a money-in and money-out summary and sit too close to
   the rows. The amount on the right is a different weight from the name on the left, and the
   category chip, the bank name and a guess dot all compete on the second line.
4. **Buttons need more style or accent.** Almost everything is either a filled mint pill or an
   outlined pill with a hairline border. There is no visible difference between the main action on a
   screen and a quiet option. The Plan tab shows two outlined buttons (Create a budget, Add a bill)
   that are the only actions on an otherwise empty screen and still look like afterthoughts.
5. **Insight cards ask the same question forever.** Fixed in code this round, but it is a symptom:
   title, body, next step, chevron, two feedback buttons and a dot indicator all sit at similar
   weight.
6. **Empty states are everywhere at the start.** A new user sees "Your forecast appears after a week
   of tracking", "Nothing due in the next 30 days" and "We have not found your payday yet" stacked
   down one screen. Honest, but it reads as a broken app.

### What we want back on the UI

A design spec, in this shape:

- A **spacing scale** (4 px base, say 4 / 8 / 12 / 16 / 24 / 32) and a rule for which gap belongs
  where: inside a row, between rows, between a card and its neighbour, between sections.
- A **type scale**: at most six sizes with weights and line heights, each with a name and a job
  (screen title, section title, row title, row meta, amount, caption).
- A **section pattern**: how a group of related things is visually bounded. The gestalt lesson here
  is common region and proximity. Right now everything is a card, so cards have stopped meaning
  anything. Tell us when to use a bounded card, when to use a plain grouped list with a heading on a
  tinted ground, and how much air goes between two sections so the eye reads them as separate.
- A **button hierarchy**: primary, secondary, tertiary, destructive and a quiet inline link, with
  real values: fill, border, height, radius, text weight, pressed state, disabled state, and where
  the accent (mint, leaf, teal gradient) is allowed to appear. Plus a rule for how many primaries may
  appear on one screen (our answer should be one).
- **Transactions list**: a row spec that survives a two-line merchant name, a day header spec, and a
  rule for what may appear on the second line and in what order.
- **Home**: a sectioned layout. What is above the fold, what the hero owns, where insights live, how
  empty sections behave when the app has no data yet.
- **Settings**: a sectioned layout where the group headings carry real weight.
- Gestalt specifically: proximity, common region, similarity, figure and ground, continuity, closure.
  Say which principle each rule serves, because we will argue about it later.
- Every rule must work in Dark, Light and Teal, and must not break the 44 px and contrast floors.

---

## 3. The import problem, which is the real product problem

SMS parsing is the thing that makes the app work, and it is also the thing most likely to kill us.

- **iOS cannot read the SMS inbox at all.** On iPhone the only paths are email forwarding, the share
  sheet, statement upload and typing.
- **Google Play treats SMS read permission as restricted.** We can ship a closed test on a build with
  SMS stripped, but the full SMS build needs a declaration and a reviewer who agrees the core
  function requires it. That approval is not guaranteed and can be withdrawn later.
- **Alerts are not uniform.** Every bank words them differently, some arrive as multipart messages,
  some wallets send a balance rather than an amount, and charges (VAT, SMS alert fee, stamp duty)
  arrive separately from the transaction they belong to.
- **Open banking costs per linked account per month** and does not cover the wallets our users live
  in.

The question for the chat: **what other ways exist to get a Nigerian's transactions into an app
reliably, cheaply, and without a permission we may lose?**

Think widely, then rank. Worth reasoning about, and please add what we have not thought of:

- Notification listener access instead of SMS read. Android notification access sees bank app
  notifications, not just text messages, so it catches wallets that push in app. What does Play
  policy say about that permission compared with SMS, and what breaks when the phone is set to hide
  notification content on the lock screen?
- Email as the primary rail rather than the fallback: make every bank send alerts to an address we
  own, with a setup flow simple enough for a non technical person. What does that flow look like for
  GTBank, Access, OPay and PalmPay specifically, and can it be done without the user editing DNS,
  signing into anything risky, or handing us a mailbox password?
- A scheduled statement pull: the user uploads a statement once a month and we reconcile. How do you
  make a monthly chore feel like automation? What is the reminder, and what does the app show in the
  gap?
- Shortcuts and automations: on Android a Tasker style recipe or a share target, on iOS a Shortcuts
  automation that forwards matching messages. How far can a normal user be walked through that?
- USSD and bank apps: is there anything legitimate there, or is it all screen scraping we should
  refuse?
- A device to device bridge: an old Android phone acting as the capture device for an iPhone user.
  Silly or workable?
- The honest fallback: a manual capture flow so fast that a missed alert costs five seconds. What is
  the best in class version of that?

For each option we want: how it works, what it costs, what permission or policy it depends on, how
badly it fails when it fails, how much of a user's money it would capture in practice, and what the
first screen of it looks like. Then a ranked recommendation with a primary rail and a backup, and the
one experiment that would prove the top choice before we build it.

---

## 4. Product questions for the same chat

**4.1 Cash and envelopes.** Someone sets aside 20,000 for transport, withdraws it as cash and spends
it over two weeks. Today the withdrawal is one expense and the budget is blind after that. We have a
cash breakdown screen but it only works if the user opens it. How should a money app model cash in a
cash heavy country without turning into a manual logging app? Consider treating a withdrawal as a
transfer into a cash account, prompting at the right moment, letting a budget draw down by estimate,
and what happens when the user never reconciles.

**4.2 An AI that can be asked questions and help budget.** The rule stands: rules decide money, AI
only words things. Within that, what can an assistant honestly do? Answering questions about the
user's own ledger, explaining why a number moved, proposing a budget that the rules then validate,
spotting a subscription. Where is the line where it starts guessing about money, and how do we show
the user which part of an answer is computed and which part is phrasing?

**4.3 Loans.** Today the app only labels money in as a loan and repayments as repayments, so they
stay out of income and spending. We want real loan handling: balance, interest, schedule, reminders,
payoff order. Nigerian reality is informal loans from people, app loans at brutal rates, and salary
advances. What is the minimum honest model, and what must we never do (never recommend one lender
over another, never imply a loan is affordable)?

**4.4 Tax.** Nigerian PAYE, the new tax act, freelancers and small business owners. What can a
personal finance app usefully compute without pretending to be a tax adviser? What disclaimers are
required, and what is the smallest useful version: an estimate of what should have been deducted, or
a year end summary a user hands to an accountant?

**4.5 Onboarding.** Have fintechs actually got onboarding right? We want a clear eyed read on what
Nigerian and global fintech onboarding does well and badly, and what that means for an app whose
first run has to ask for an unusual permission (read your SMS) and whose value only appears after it
has read a month of alerts. Our current first run is ten steps including a bank picker. Is ten too
many? What should come before the permission ask, and what proof of value can we show in the first
sixty seconds when we have no data yet?

---

## 5. How to answer

- Decide. Do not give five options with equal weight and no recommendation.
- Give numbers where a builder needs numbers.
- Say what you are unsure about, and say what would settle it.
- No emoji, no em dashes.
- Assume the builder is Claude Code with full access to the repos, so write the spec in terms of
  components, tokens and screens rather than pictures.
