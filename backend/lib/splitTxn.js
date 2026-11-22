'use strict';
// Split a transaction (Round 14, Part F): one payment across categories, and optionally
// some parts marked as other people's share.
//
// Model (a decision, see the Part F note in docs/briefs/round14-splash-moments.md):
//   * The original row is KEPT, with type 'split' and its real type in `splitFrom`. Being
//     neither income nor expense, it falls out of every total exactly like 'ignored',
//     'internal_transfer' and 'savings_out' do, and because it keeps its amount and sign the
//     dedupe fingerprint still recognises the same bank alert arriving again.
//   * Each of the user's own parts is a new ordinary 'expense' row (splitParentId = the
//     original's id), so every category chart, budget and insight counts it with no new rule.
//     This is the cash-allocation shape (child expense rows carrying a parent id); it differs
//     only because the parent here must stop counting, which cash_withdrawal already did by
//     being its own type.
//   * A part that is somebody else's share is a 'friend_share' row: again its own type, so it
//     is excluded from spending through the same type-based path as own moves and savings.
//     `shareFor` holds who and how much, in kobo, with a status, so phase 3 (owed to you
//     reminders) can read it without a migration.
//
// All arithmetic is integer kobo. The last part is the remainder and absorbs any difference.

const SPLIT = 'split';
const FRIEND_SHARE = 'friend_share';
const SPLITTABLE = ['expense'];
const MAX_PARTS = 12;

const toKobo = (naira) => Math.round(Number(naira) * 100);
const toNaira = (kobo) => kobo / 100;

const isSplit = (row) => !!row && row.type === SPLIT;

// Divide a total into n parts, in kobo, that add up exactly. The extra kobo go to the first
// parts one each, so 10,000 three ways is 3,333.34 + 3,333.33 + 3,333.33.
function evenParts(totalKobo, n) {
  const base = Math.floor(totalKobo / n);
  const extra = totalKobo - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0));
}

// What the last line has to be so the parts add up. Negative or zero means the earlier lines
// already use up (or exceed) the total.
function remainderKobo(totalKobo, partKobos) {
  return totalKobo - partKobos.reduce((s, k) => s + k, 0);
}

// Validate a requested split against a row. Returns { ok, error } or { ok, parts } where parts
// are normalised to { category, kobo, description, friend: name|'' }.
function planSplit(row, rawParts) {
  if (!row || !SPLITTABLE.includes(row.type)) return { ok: false, error: 'Only a payment you made can be split.' };
  if (row.splitParentId) return { ok: false, error: 'This one is already a part of a split.' };
  const list = Array.isArray(rawParts) ? rawParts : [];
  if (list.length < 2) return { ok: false, error: 'A split needs at least two parts.' };
  if (list.length > MAX_PARTS) return { ok: false, error: `A split can have up to ${MAX_PARTS} parts.` };
  const parts = [];
  for (const p of list) {
    const kobo = toKobo(Math.abs(Number(p && p.amount)));
    if (!Number.isFinite(kobo) || kobo <= 0) return { ok: false, error: 'Every part needs an amount above zero.' };
    const friend = String((p && p.friend) || '').trim().slice(0, 60);
    const category = String((p && p.category) || '').trim().slice(0, 60);
    if (!friend && !category) return { ok: false, error: 'Pick a category for every part.' };
    parts.push({ category: category || 'Other', kobo, description: String((p && p.description) || '').trim().slice(0, 120), friend });
  }
  const total = toKobo(Math.abs(row.amount));
  const diff = remainderKobo(total, parts.map((p) => p.kobo));
  if (diff !== 0) {
    return { ok: false, error: diff > 0 ? `${(diff / 100).toFixed(2)} naira is still unplaced.` : `The parts are ${(-diff / 100).toFixed(2)} naira over.`, diff };
  }
  return { ok: true, parts };
}

// The patch that turns the original into the (excluded) parent of a split.
function parentPatch(row) {
  return { type: SPLIT, splitFrom: row.type };
}

// The documents for the parts. `row` is the original (plain object or doc).
function childDocs(row, parts, now = new Date()) {
  const parentId = String(row._id);
  return parts.map((p, i) => {
    const friend = !!p.friend;
    const base = {
      userId: row.userId,
      date: row.date,
      description: p.description || row.description,
      amount: -toNaira(p.kobo),
      category: friend ? (row.category || 'Other') : p.category,
      type: friend ? FRIEND_SHARE : 'expense',
      source: 'manual',
      bank: row.bank || '', bankCode: row.bankCode || '', accountMask: row.accountMask || '',
      channel: row.channel || '',
      splitParentId: parentId,
      splitIndex: i,
    };
    if (friend) {
      // The shape phase 3 reads: who, how much (kobo, an integer), and where it stands.
      base.shareFor = { name: p.friend, amountKobo: p.kobo, status: 'open', createdAt: now };
    }
    return base;
  });
}

// The patch that puts the original back. The children are deleted by splitParentId, so
// nothing is left behind.
function restorePatch(row) {
  if (!isSplit(row)) return null;
  const type = SPLITTABLE.includes(row.splitFrom) ? row.splitFrom : 'expense';
  return { type, splitFrom: '' };
}

module.exports = {
  SPLIT, FRIEND_SHARE, SPLITTABLE, MAX_PARTS,
  toKobo, toNaira, evenParts, remainderKobo, planSplit, parentPatch, childDocs, restorePatch, isSplit,
};
