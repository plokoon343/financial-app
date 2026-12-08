'use strict';
// A narration is not a name. "Transfer to PEROFAK EYE CLINIC LTD | Zenith Bank | 1225485205" carries
// a bank and an account number, and neither belongs on a Wrapped card, least of all one that gets
// shared. Everything that reaches a card goes through this first.
//
// It keeps the merchant and drops the plumbing: anything after a pipe, long digit runs, and the
// transfer verbs that start a Nigerian narration. What is left is what a person would call the place.

const cardName = (description) => String(description || '')
  .split('|')[0]
  .replace(/\b\d{6,}\b/g, '')
  .replace(/\b(transfer|trf|nip|pos purchase|purchase)\b/gi, ' ')
  .replace(/^\s*(to|from)\b/i, '')
  .replace(/\s{2,}/g, ' ')
  .trim();

// Narrations that name no merchant at all. A statement full of "Withdrawal and Payment" would
// otherwise win the most-visited card and tell the person nothing about their year.
const GENERIC_NAME = /^(withdrawal|payment|withdrawal and payment|transfer|transaction|debit|credit|pos|atm|charge|fee|reversal|airtime|data)$/i;

module.exports = { cardName, GENERIC_NAME };
