'use strict';
// The figures for savings and investment apps (Round 13 Part H, items 2, 3, 5, 6, 7, 8).
// Pure: the server loads the user's rows and the entered balances and calls this.
//
// What we can and cannot know. We see only the naira that left the user's accounts and the
// naira that came back, through their own alerts. We cannot see interest that has built up,
// returns or market value. So the per-app figure is "Put in" (moved in minus taken out), never
// "Balance" or "Worth". The user may type a balance by hand, shown as "You entered" with its
// date, and nothing here ever adds it to or compares it with Put in.
//
// Dollar platforms (Risevest, Bamboo and the like): the row amounts are the naira that left
// the bank. There is no conversion and no dollar figure anywhere in this file.
//
// One withdrawal is counted once. A PiggyVest withdrawal can show up as the app's own alert
// and as the credit in an OPay wallet or a bank, and the wallet then sends it on to the bank
// (an own-account move the transfer pairing already excludes). Where the app's own row and the
// bank or wallet row are the same amount within three days, only the bank or wallet row counts.

const { classifySavings, getApps } = require('./savingsApps');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const ms = (d) => (d instanceof Date ? d.getTime() : new Date(d).getTime());
const abs = (r) => Math.abs(Number(r.amount) || 0);
const DAY = 86400000;
const WINDOW_DAYS = 3;

const squash = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// The app's own alert, as opposed to the user's bank or wallet telling them about it.
function fromAppItself(row, app) {
  const b = squash(row.bankCode || row.bank || row.senderKey);
  return !!b && (b === app.id || b === squash(app.name) || (app.senders || []).some((s) => squash(s) === b));
}

// Rows that count as a move in this feature, each tagged with its app and direction.
function tagRows(rows, apps) {
  const out = [];
  for (const r of rows || []) {
    if (!r) continue;
    if (r.type === 'savings_out' || r.type === 'savings_back') {
      const c = classifySavings({ type: r.type === 'savings_out' ? 'expense' : 'income', description: r.description }, apps);
      if (c.app) out.push({ row: r, app: c.app, dir: r.type === 'savings_out' ? 'out' : 'back', autoSave: c.autoSave });
    } else if (r.type === 'reversal') {
      // A savings debit that bounced: the money is back, so it takes away from what was put in.
      const c = classifySavings({ type: 'expense', description: String(r.description || '').replace(/\b(reversal|reversed|rvsl|refund(?:ed)?|returned|failed|declined|unsuccessful)\b/ig, ' ') }, apps);
      if (c.app && c.kind === 'savings_out') out.push({ row: r, app: c.app, dir: 'back', reversal: true });
    } else if (r.type === 'income') {
      const c = classifySavings({ type: 'income', description: r.description }, apps);
      if (c.app && c.interest) out.push({ row: r, app: c.app, dir: 'interest' });
    }
  }
  return out;
}

// Drop the app's own copy when the user's bank or wallet row says the same thing.
function dropAppCopies(tagged) {
  const keep = []; let dropped = 0;
  const others = tagged.filter((t) => t.dir !== 'interest');
  for (const t of tagged) {
    if (t.dir === 'interest' || !fromAppItself(t.row, t.app)) { keep.push(t); continue; }
    const twin = others.find((o) => o !== t && o.dir === t.dir && o.app.id === t.app.id
      && !fromAppItself(o.row, o.app)
      && Math.abs(abs(o.row) - abs(t.row)) < 0.01
      && Math.abs(ms(o.row.date) - ms(t.row.date)) <= WINDOW_DAYS * DAY);
    if (twin) dropped += 1; else keep.push(t);
  }
  return { keep, dropped };
}

const inRange = (row, range) => !range || (ms(row.date) >= ms(range.from) && ms(row.date) < ms(range.to));

// rows: the user's transactions. range: { from, to } for "this month". monthIncome: the month's
// income total (income rows only, so savings coming back never raises it). entered: map of
// appId -> { amount, at } the user typed.
function savingsFigures({ rows = [], range = null, monthIncome = 0, entered = {}, apps = getApps() } = {}) {
  const { keep, dropped } = dropAppCopies(tagRows(rows, apps));
  const byApp = new Map();
  const slot = (app) => {
    if (!byApp.has(app.id)) byApp.set(app.id, { app, movedIn: 0, takenOut: 0, last: 0, autoThisMonth: 0 });
    return byApp.get(app.id);
  };
  let monthOut = 0, monthBack = 0, interest = 0;
  for (const t of keep) {
    const amt = abs(t.row); const s = slot(t.app); const when = ms(t.row.date);
    const month = inRange(t.row, range);
    if (t.dir === 'out') { s.movedIn += amt; if (month) { monthOut += amt; if (t.autoSave) s.autoThisMonth += 1; } }
    else if (t.dir === 'back') { s.takenOut += amt; if (month) monthBack += amt; }
    else if (month) interest += amt;
    if (Number.isFinite(when) && when > s.last) s.last = when;
  }
  const net = round2(monthOut - monthBack);
  const saved = Math.max(0, net);
  const out = [...byApp.values()]
    .filter((s) => s.movedIn > 0 || s.takenOut > 0)
    .map((s) => {
      const putNet = round2(s.movedIn - s.takenOut);
      const e = entered && entered[s.app.id];
      return {
        id: s.app.id, name: s.app.name, group: s.app.group, dollar: !!s.app.dollar,
        label: 'Put in', putIn: Math.max(0, putNet), movedIn: round2(s.movedIn), takenOut: round2(s.takenOut),
        takenOutMore: putNet < 0, lastAt: s.last ? new Date(s.last).toISOString() : null,
        note: s.app.dollar ? 'Naira that left your bank. Not converted, and we do not track the dollar value.' : null,
        entered: e && Number(e.amount) >= 0 ? { label: 'You entered', amount: round2(Number(e.amount)), at: new Date(e.at).toISOString() } : null,
      };
    })
    .sort((a, b) => b.putIn - a.putIn);
  const autoSaveGroups = [...byApp.values()].filter((s) => s.autoThisMonth >= 2)
    .map((s) => ({ appId: s.app.id, count: s.autoThisMonth, title: `Auto-save to ${s.app.name}, ${s.autoThisMonth} this month` }));
  const pct = monthIncome > 0 && saved > 0 ? Math.min(100, Math.round((saved / monthIncome) * 100)) : null;
  return {
    savedThisMonth: { moved: round2(monthOut), back: round2(monthBack), net, saved },
    interestThisMonth: round2(interest),
    shareOfIncomePct: pct,
    apps: out,
    autoSaveGroups,
    duplicatesIgnored: dropped,
  };
}

// The one line for the Insights feed. A percentage only, never an amount.
function savingsInsight(fig) {
  if (!fig || fig.shareOfIncomePct == null || fig.shareOfIncomePct < 1) return null;
  return `You moved ${fig.shareOfIncomePct}% of your income to savings this month`;
}

module.exports = { savingsFigures, savingsInsight, tagRows, dropAppCopies, WINDOW_DAYS };
