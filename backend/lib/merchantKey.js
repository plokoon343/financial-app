// Merchant keys: one stable signature per merchant, shared by category learning,
// subscription tracking and dismissals so they always agree. Pure.
'use strict';
const { brandFor } = require('./subscriptionBrands');
const { catalogueMatch } = require('./merchantCatalogue');

// Words too generic to identify a merchant - stripped when building a learning key.
const CATEGORY_KEY_STOPWORDS = new Set([
  'transfer','transaction','nip','neft','trf','to','from','pos','pur','purchase','payment',
  'pay','ref','via','self','the','for','and','inward','outward','debit','credit','value',
  'date','bank','plc','ltd','limited','nigeria','mobile','app','online','web','intl','txn',
  'session','charges','charge','vat','reversal','instant','outward','www','com',
]);

// Build a stable per-merchant signature from a description, used both when LEARNING a
// correction and when LOOKING UP a learned category (so they match symmetrically).
const deriveCategoryKey = (description) => {
  const tokens = (description || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')          // drop digits & punctuation
    .split(/\s+/)
    .filter(w => w.length >= 3 && !CATEGORY_KEY_STOPWORDS.has(w));
  return tokens.slice(0, 3).join(' ');
};

// One key per service: the recognised brand when we know it, else the merchant words.
const subscriptionKey = (text) => {
  const brand = brandFor(text);
  return brand ? `brand:${brand.slug}` : deriveCategoryKey(text || '');
};

// One key per MERCHANT for grouping rows (Round 13 Part D: context lines and Money search).
// subscriptionKey only knows subscription brands; a shop such as Chowdeck is a catalogue
// "merchant" entry, so its spelling variants would split. This asks the same catalogue for
// any kind of entry and falls back to deriveCategoryKey, so it never disagrees with the
// categoriser about words, it only adds the catalogue's brand slug on top.
const merchantGroupKey = (text) => {
  const hit = catalogueMatch(text || '');
  if (hit && hit.slug) return `brand:${hit.slug}`;
  return deriveCategoryKey(text || '');
};

// The name to show for a merchantGroupKey'd description: the catalogue's own name, else
// the key's words in title case.
const merchantGroupLabel = (text) => {
  const hit = catalogueMatch(text || '');
  if (hit && hit.service) return hit.service;
  const key = deriveCategoryKey(text || '');
  if (!key || key.length < 3) return '';
  return key.replace(/^(term|alert|pos|pur)\s+/, '').split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

module.exports = { deriveCategoryKey, subscriptionKey, merchantGroupKey, merchantGroupLabel };
