'use strict';
// Admin audit log (Round 13 Part F). Append-only, hash chained. Pure helpers; the server
// owns storage. Each entry carries the hash of the one before it, so editing or removing
// an old entry breaks the chain and verifyChain() says where.
//
// Honest limit: this makes tampering detectable, not impossible. The app has no route that
// edits or deletes entries, and the model refuses update and delete in code, but anyone
// with direct database access can still rewrite the chain end to end.

const crypto = require('crypto');

function hashEntry(prevHash, e) {
  const body = JSON.stringify([prevHash || '', e.at instanceof Date ? e.at.toISOString() : String(e.at), String(e.actorId), e.actorEmail || '', e.action, e.target || '', e.summary || '', e.detail || null]);
  return crypto.createHash('sha256').update(body).digest('hex');
}

// entries oldest first. Returns { ok: true } or { ok: false, index, reason }.
function verifyChain(entries) {
  let prev = '';
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if ((e.prevHash || '') !== prev) return { ok: false, index: i, reason: 'previous hash does not match' };
    if (hashEntry(prev, e) !== e.hash) return { ok: false, index: i, reason: 'entry was changed' };
    prev = e.hash;
  }
  return { ok: true };
}

module.exports = { hashEntry, verifyChain };
