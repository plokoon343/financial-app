# Round 14 Part H: TalkBack checklist for the owner

I could not run TalkBack from the build session, so none of this has been verified on a device. Turn TalkBack on (Settings, Accessibility, TalkBack), use a real Android phone, and go through each flow with swipe-right to move and double-tap to activate. Note anything you cannot reach, anything read as just "button", and anything that reads digits when it should say words. Do the amount lines once with Hide amounts OFF and once with it ON.

For the offline part, turn on aeroplane mode first.

## Amounts and hide mode
- [ ] Home hero: reads "Safe to spend, ... naira" in words. Double-tap opens "how this was worked out".
- [ ] Turn Hide on (the eye is labelled "Hide amounts"): the hero reads "Safe to spend, Amount hidden". No figure anywhere on Home is spoken.
- [ ] Money list rows: who, money in or out, amount in words, category. With Hide on, no amount.
- [ ] Press and hold a hidden amount: the figure is spoken while held, hidden again on release.
- [ ] Double-tap on the hero has no TalkBack equivalent (it is a gesture). Confirm the eye button is the way.

## Charts
- [ ] Insights: each donut and line reads one sentence and is not a maze of unlabelled shapes.
- [ ] Money spending heatmap: reads its summary; double-tap opens a day.
- [ ] Plan: jars, coin stacks, the until-payday timeline and the forecast line each read one sentence.
- [ ] With Hide on, none of those sentences contains an amount.

## Main flows
- [ ] Add transaction: reach every field. The amount field opens the number pad ("Opens a number pad"); the pad keys, chips, Clear and Done are reachable; the typed amount is read as words after each key; Close number pad works.
- [ ] Quick log: reach Close, the amount, the category, Save.
- [ ] Money row: the custom actions "Set category" and "Add note" appear in the TalkBack actions menu; the long-press menu is reachable; a swipe is never the only way.
- [ ] Transaction detail: reach Category, Note, Not mine, Split, back.
- [ ] Notification centre: tabs, rows, action buttons, Mark all read.
- [ ] Home pull to refresh: the result line ("2 new from GTBank", "You're up to date") is announced.
- [ ] Undo snackbar: announced. Is 5 seconds enough to find and double-tap Undo with TalkBack? (I did not change it.)
- [ ] Error banners: the message is announced and the action button is reachable.
- [ ] Every close, back, delete, add and month arrow button has a name (try Bills, Goals, Subscriptions, People, Statements, Import, Accounts).

## Offline (aeroplane mode)
- [ ] Open the app with no connection: Home, Money and Plan show the saved figures and a line saying how old they are, with Try again.
- [ ] Add a transaction offline: toast "Saved on your phone. Waiting to sync." The row appears in Money tagged "Waiting to sync" and TalkBack reads "waiting to sync".
- [ ] Change a category or a note on a saved row offline: same toast.
- [ ] Kill the app (swipe it away) while an entry waits, reopen: the entry is still there.
- [ ] Turn aeroplane mode off: within about 30 seconds, or when you reopen the app, the row loses its tag and stays as one row.
- [ ] The real case: offline, type a payment of N5,000 from the same bank you will get an alert for; reconnect so the alert is ingested as well. You should end with one row and a toast "Matched to a bank alert you already had".
- [ ] Tap a "Waiting to sync" row: the sheet offers Sync now and Remove it.

## Things I could not check
- Anything spoken. All labels are written and unit-tested as strings only.
- Focus order and reachability on a real device, including inside modals and bottom sheets.
- The Round 12 screen-matrix script was not run.
- Avatar images were not individually audited.
