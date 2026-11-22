'use strict';
// The notification centre (Round 14 Part D). Pure rules, no database, no clock of its own.
//
// What is IN the list, and what is not (the full inventory is in the Part D progress note):
//   - Stored entries: the Notification collection. Announcements, insight pushes, subscription
//     renewals, budget alerts, bills, account notices. One row per thing that was said.
//   - One live row: "N things need a quick look" is NOT stored. It is built from Quick look's own
//     queue each time the list is read, so it is a pointer, never a copy. It cannot be answered
//     twice or stay actionable after the queue is empty, because it disappears with the queue.
//   - Not in the list at all: journey cards (inline on Home) and nudges (push only). They have
//     their own seen and tapped state and copying them would show the same message twice.
//
// READ versus DONE
//   read  the person has seen it. Clears the unread dot. Opening an insight is reading it.
//   done  the thing it asked has been answered somewhere else (Keep or cancel on the subscription,
//         the announcement button already tapped, the date passed). A done entry loses its action
//         button, never counts as unread, and says so in words. It stays in the list as history.

const DAY = 86400000;
const RETENTION_DAYS = 90;
const SECTIONS = ['todo', 'insights', 'news'];
const FILTERS = ['all', ...SECTIONS];

const cutoff = (now) => new Date(now.getTime() - RETENTION_DAYS * DAY);

// Rows that carry a "only once" promise (a bank suggestion, a one-time notice) are hidden after 90
// days but never deleted, so the promise still holds.
const KEEP_FOREVER = /^bank-suggest:|-once(:|$)/;
const keepForever = (n) => KEEP_FOREVER.test(String(n.dedupeKey || ''));

// A real in-app route only. Older rows stored a key like sub_renewal_<id>_<date> in `link`.
const routeOf = (n) => (typeof n.link === 'string' && n.link.startsWith('/') ? n.link : '');

function sectionOf(n) {
  if (SECTIONS.includes(n.section)) return n.section;
  const key = String(n.dedupeKey || '');
  const link = String(n.link || '');
  if (key.startsWith('announcement:')) return 'news';
  if (key.startsWith('insight:')) return 'insights';
  if (key.startsWith('sub_renewal') || link.startsWith('sub_renewal_')) return 'todo';
  return 'other';
}

// The subscription a renewal entry is about, and the renewal date, from the key it was made with.
function renewalRef(n) {
  if (n.ref) return { id: String(n.ref), date: (/(\d{4}-\d{2}-\d{2})$/.exec(String(n.dedupeKey || n.link || '')) || [])[1] || null };
  const m = /^sub_renewal_([a-f0-9]{24})_(\d{4}-\d{2}-\d{2})$/.exec(String(n.link || ''));
  return m ? { id: m[1], date: m[2] } : { id: '', date: null };
}

const announcementId = (n) => (/^announcement:([a-f0-9]{24})$/.exec(String(n.dedupeKey || '')) || [])[1] || '';

/**
 * Work out, for each stored entry, whether it is still open or already done, and what its action
 * button is. `ctx` carries what other parts of the app have decided:
 *   subs         Map of subscription id -> { status, keptAt, nextPayment } (only those that exist)
 *   annStates    Map of announcement id -> { tapped, dismissed }
 */
function present(entries, ctx, now) {
  const subs = (ctx && ctx.subs) || new Map();
  const annStates = (ctx && ctx.annStates) || new Map();
  return entries.map((n) => {
    const section = sectionOf(n);
    const route = routeOf(n);
    let action = null;
    let state = 'open';
    let note = '';

    if (n.doneAt) { state = 'done'; }

    if (section === 'todo' && (n.actionLabel === 'Keep or cancel' || renewalRef(n).id)) {
      const r = renewalRef(n);
      const sub = r.id ? subs.get(r.id) : null;
      const created = new Date(n.createdAt).getTime();
      if (state !== 'done') {
        if (!sub) { state = 'done'; note = 'This one is gone.'; }
        else if (sub.status !== 'active') { state = 'done'; note = sub.status === 'cancelling' ? 'You started cancelling.' : 'You cancelled it.'; }
        else if (sub.keptAt && new Date(sub.keptAt).getTime() >= created) { state = 'done'; note = 'You kept it.'; }
        else if (r.date && now.getTime() > new Date(`${r.date}T23:59:59.999Z`).getTime() + DAY) { state = 'done'; note = 'It has renewed.'; }
      }
      if (state === 'open') action = { label: 'Keep or cancel', route: '/subscriptions' };
    } else if (section === 'news') {
      const aid = announcementId(n);
      const st = aid ? annStates.get(aid) : null;
      if (n.actionLabel && route) {
        if (st && (st.tapped || st.dismissed)) { state = 'done'; }
        if (state === 'open') action = { label: n.actionLabel, route };
      }
    } else if (n.actionLabel && route && state === 'open') {
      action = { label: n.actionLabel, route };
    }

    return {
      _id: String(n._id), type: n.type, title: n.title, message: n.message, createdAt: n.createdAt,
      section, route, action, state, note,
      read: n.read === true || state === 'done',
    };
  });
}

// The pointer to Quick look. Built from the queue's own counts, so it is true while the queue has
// cards and gone when it has none.
function quickLookRow(counts, now) {
  if (!counts || !counts.total) return null;
  const n = counts.things || counts.total;
  return {
    _id: 'live:quicklook', type: 'info', live: true, section: 'todo', state: 'open', note: '',
    title: n === 1 ? '1 thing needs a quick look' : `${n} things need a quick look`,
    message: 'One tap each, in Quick look.',
    createdAt: now, route: '/actions', read: true,
    action: { label: 'Sort now', route: '/actions' },
  };
}

const matches = (row, filter) => filter === 'all' || row.section === filter;

// What the bell and the tab count. Unread means: stored, inside the 90 days, not read, not done.
const unreadFilter = (userId, now) => ({ userId, read: false, doneAt: null, createdAt: { $gte: cutoff(now) } });
const unreadCount = (rows) => rows.filter((r) => !r.live && !r.read && r.state !== 'done').length;

// The bell shows a dot when anything stored is unread, or when the Insights tab itself has a new
// weekly or monthly insight waiting. Same two signals the phone already holds, so the bell and the
// tab dot can never disagree about an insight nobody has opened.
const bellDot = (unread, insightsDot) => unread > 0 || insightsDot === true;

// Insight rows are made from the open calendar items when the list is opened, so the tab dot always
// has a row behind it. Same key the push job uses, so one insight is one row.
const insightKey = (i) => `insight:${i.type}:${i.periodKey}`;
const insightRowFields = (i) => ({
  type: 'info', title: i.title, message: i.body, link: i.route || '/insights', dedupeKey: insightKey(i), section: 'insights',
});

module.exports = {
  RETENTION_DAYS, SECTIONS, FILTERS, cutoff, keepForever, routeOf, sectionOf, renewalRef, announcementId,
  present, quickLookRow, matches, unreadFilter, unreadCount, bellDot, insightKey, insightRowFields,
};
