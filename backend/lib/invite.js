'use strict';

// Round 13 Part G: invite codes. Pure helpers; server.js does the database work.
//
// A code belongs to one user, is made once on the server (never derived from the user id, so it
// cannot be guessed or walked), and is stable for the life of the account. Eight characters from an
// alphabet with no 0/O/1/I/L so it can be read off a picture and typed by hand.
//
// What we can honestly count (see the Part G note in docs/briefs/round13-phase2.md):
//   opens    people who opened the invite link, one per visitor per day (hashed, never stored raw)
//   signups  verified accounts created with the code attached
// We do NOT count installs. Android does not tell the app which link brought it without Play
// Install Referrer, so any "installs" figure would be a guess. Do not add one without that.

const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LENGTH = 8;

function generate(randomBytes = crypto.randomBytes) {
  const bytes = randomBytes(LENGTH);
  let out = '';
  // 256 is not a multiple of 31, so reject the biased tail instead of taking a modulo.
  const limit = 256 - (256 % ALPHABET.length);
  for (let i = 0; i < bytes.length; i += 1) if (bytes[i] < limit) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out.length === LENGTH ? out : generate(randomBytes);
}

// What a person typed or a link carried, made canonical. Returns '' when it cannot be a code.
function normalise(raw) {
  const s = String(raw == null ? '' : raw).toUpperCase().replace(/[\s-]/g, '');
  if (s.length !== LENGTH) return '';
  for (const ch of s) if (!ALPHABET.includes(ch)) return '';
  return s;
}

// A code may be attached at sign-up only when it is real, belongs to someone else, and the new
// account is not the code's owner (same email).
function canAttach({ code, ownerEmail, newEmail }) {
  if (!code) return false;
  if (!ownerEmail) return false;
  return String(ownerEmail).toLowerCase().trim() !== String(newEmail || '').toLowerCase().trim();
}

// One open counts once per visitor per day. The visitor is a salted hash of ip and user agent, so
// the raw address is never kept and a refresh does not inflate the count.
function openKey({ code, ip, ua, day, salt }) {
  return crypto.createHash('sha256').update([salt || '', code, ip || '', ua || '', day].join('|')).digest('hex').slice(0, 32);
}

const dayStamp = (d = new Date()) => d.toISOString().slice(0, 10);

module.exports = { ALPHABET, LENGTH, generate, normalise, canAttach, openKey, dayStamp };
