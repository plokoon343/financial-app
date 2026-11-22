'use strict';
// Round 13 Part D: what a transaction row says about WHO it was with, worked out once on the
// server so the phone never needs a second matching rule.
//   merchantKey / merchantName  the shop or service (merchantKey.merchantGroupKey, the same
//                               catalogue and key the categoriser and subscriptions use)
//   personName                  the person, only when personName.isPlausiblePerson says so
//                               (so a bank or a shop is never offered as a person)
// A row is a person OR a merchant, never both: money sent to a person has no merchant.
// Pure apart from the catalogue lookups, memoised per description for one request.

const { merchantGroupKey, merchantGroupLabel } = require('./merchantKey');
const { isPlausiblePerson } = require('./personName');
const { extractCounterparty, isSelf } = require('./counterparty');
const { displayName } = require('./peopleFilter');

const NO_IDENTITY = new Set(['internal_transfer', 'failed']);

function identityOf(txn, holderName) {
  const none = { merchantKey: '', merchantName: '', personName: '' };
  if (!txn || NO_IDENTITY.has(txn.type)) return none;
  const desc = txn.description || '';
  const cp = extractCounterparty(desc);
  if (cp && cp.name && isPlausiblePerson(cp.name) && !(holderName && isSelf(holderName, cp.name))) {
    return { merchantKey: '', merchantName: '', personName: displayName(cp.name) };
  }
  const key = merchantGroupKey(desc);
  const name = merchantGroupLabel(desc);
  if (!key || key.length < 3 || !name) return none;
  return { merchantKey: key, merchantName: name, personName: '' };
}

// Stamp a list of lean transactions in place. Same description, same answer, so repeats
// (a user's hundred Chowdeck rows) cost one lookup.
function stampIdentity(txns, holderName) {
  const memo = new Map();
  for (const t of txns) {
    const k = `${t.type}|${t.description}`;
    let id = memo.get(k);
    if (!id) { id = identityOf(t, holderName); memo.set(k, id); }
    t.merchantKey = id.merchantKey;
    t.merchantName = id.merchantName;
    t.personName = id.personName;
  }
  return txns;
}

module.exports = { identityOf, stampIdentity };
