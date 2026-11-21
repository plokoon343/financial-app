'use strict';
// "People you send to" on the Insights tab (Round 12 Part E): people only.
// Banks (FLUMFB, ACCESS), the user's own accounts and shops (Chowdeck) are left out, and
// names read in title case, never ALL CAPS. The person test is the one Round 11 built for
// the "Who is this?" cards (personName.isPlausiblePerson); this file adds no second rule.

const { isPlausiblePerson } = require('./personName');
const { isSelf } = require('./counterparty');
const { titleCase } = require('./cleanName');

const hasLetters = (s) => /[A-Za-z]/.test(s);

// "OLUWADAMILARE ADEBAYO-OGUNLEYE" -> "Oluwadamilare Adebayo-Ogunleye". A name the user
// typed themselves (mixed case) is kept as it is.
function displayName(name) {
  const s = String(name || '').replace(/\s+/g, ' ').trim();
  if (!s || !hasLetters(s)) return s;
  if (s !== s.toUpperCase() && s !== s.toLowerCase()) return s;
  return s.split(' ').map((w) => w.split('-').map((p) => titleCase(p)).join('-')).join(' ');
}

// A contact is a person when the user said so (family or friend), or when its name is
// positively shaped like one. Business and self are never people; neither is a name that
// is the account holder's own.
function isPersonContact(c, holderName) {
  const rel = c.relationship || 'unknown';
  if (rel === 'self' || rel === 'business') return false;
  const real = c.realName || c.name || '';
  if (holderName && isSelf(holderName, real)) return false;
  if (rel === 'family' || rel === 'friend') return true;
  return isPlausiblePerson(real);
}

module.exports = { displayName, isPersonContact };
