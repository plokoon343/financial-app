'use strict';
// Round 14 Part H: what the server does with a write that waited on a phone while it was offline.
// Pure, so a test can run the exact cases without a database.
//
// 1. A queued manual entry must go through the same dedupe as every other source. The danger is
//    the order: the person types a payment offline, the bank alert (SMS, notification, email)
//    reaches the server first and is saved, and then the entry syncs. Alert-after-entry is caught
//    by the ingestion path (it scores every new alert against the saved rows). Entry-after-alert
//    had no check at all, because a manual POST never looked. queuedCreateVerdict is that check:
//    it asks the SAME questions the alert path asks (lib/dedupe matchScore at MERGE, and the
//    "same bank, same amount, within 2 days" rule the share path uses for hand-added rows),
//    turned around.
// 2. A queued edit carries what the person saw (`before`). A field is applied only if the server
//    still holds that value. If the server changed it meanwhile (a statement reconciled it, the
//    person fixed it on another phone), the server's value stays and the field is reported back
//    as a conflict. Fields the server did not touch still apply.

const { fingerprint, matchScore, MERGE, PROBABLE } = require('./dedupe');

const DAY = 86400000;
const isoDay = (d) => new Date(d).toISOString().slice(0, 10);

const rowFp = (e) => fingerprint({ amount: e.amount, type: e.type, date: isoDay(e.date), bank: e.bank, description: e.description });

/**
 * entry:    { amount, type, date, bank, description }   (what the phone queued)
 * existing: lean rows in a window around the entry's date, each { _id, amount, type, date, bank,
 *           description, source }
 * Returns { verdict: 'merge' | 'possible' | 'new', existingId }.
 *  merge    the same money: do not add a row, the saved one stands (and keeps the entry as another
 *           source). Only for a score at MERGE, or the share path's hand-entry rule, and only when
 *           the saved row did not itself come from a hand entry (two hand entries for the same
 *           amount on the same day are two payments the person made, not one).
 *  possible a probable twin (PROBABLE..MERGE): the row is saved and the phone says so.
 *  new      nothing like it.
 */
function queuedCreateVerdict(entry, existing) {
  const fp = rowFp(entry);
  const eb = String(entry.bank || '').toLowerCase().trim();
  const when = new Date(entry.date).getTime();
  let best = null;
  for (const e of existing || []) {
    if ((e.source || 'manual') === 'manual') continue;            // never merge into another hand entry
    if (e.type !== entry.type) continue;
    if (Math.abs(Math.abs(e.amount) - Math.abs(entry.amount)) >= 0.01) continue;
    const near = Math.abs(new Date(e.date).getTime() - when) <= 2 * DAY;
    const score = matchScore(fp, rowFp(e));
    const sameBank = !!eb && String(e.bank || '').toLowerCase().trim() === eb;
    if (score >= MERGE || (sameBank && near)) return { verdict: 'merge', existingId: String(e._id) };
    if (score >= PROBABLE && !best) best = String(e._id);
  }
  return best ? { verdict: 'possible', existingId: best } : { verdict: 'new', existingId: null };
}

/** The ingestion side of the same rule: a saved HAND entry that an arriving alert is the same money as
 *  (same bank, same amount and direction, within 2 days). The names rarely agree ("Lunch" against
 *  "POS CHOWDECK"), so the name score alone would miss it. */
function isManualTwin(row, alert) {
  if ((row.source || 'manual') !== 'manual') return false;
  const rb = String(row.bank || '').toLowerCase().trim();
  const ab = String(alert.bank || '').toLowerCase().trim();
  if (!rb || rb !== ab || row.type !== alert.type) return false;
  if (Math.abs(Math.abs(row.amount) - Math.abs(alert.amount)) >= 0.01) return false;
  return Math.abs(new Date(row.date).getTime() - new Date(alert.date).getTime()) <= 2 * DAY;
}

const FIELDS = ['date', 'description', 'amount', 'category', 'type', 'note'];

const same = (field, a, b) => {
  if (field === 'amount') return Math.abs(Number(a) - Number(b)) < 0.005;
  if (field === 'date') return a && b && Math.abs(new Date(a).getTime() - new Date(b).getTime()) < 1000;
  return String(a == null ? '' : a).trim() === String(b == null ? '' : b).trim();
};

/**
 * current: what the server holds now ({ date, description, amount (absolute), category, type, note })
 * changes: what the phone wants to set
 * before:  what the phone saw when the person made the edit
 * Returns { apply, conflicts }: apply is the subset of `changes` to write, conflicts the field
 * names the server kept its own value for.
 */
function resolveQueuedEdit(current, changes, before) {
  const apply = {};
  const conflicts = [];
  for (const f of Object.keys(changes || {})) {
    if (!FIELDS.includes(f)) { apply[f] = changes[f]; continue; }      // not a compared field: as sent
    if (!before || !(f in before)) { apply[f] = changes[f]; continue; } // an old client: today's behaviour
    if (same(f, current[f], before[f])) apply[f] = changes[f];
    else if (same(f, current[f], changes[f])) continue;                 // the server already says this
    else conflicts.push(f);
  }
  return { apply, conflicts };
}

module.exports = { queuedCreateVerdict, resolveQueuedEdit, isManualTwin };
