'use strict';
// Copy check for announcements and loader tips (Round 13 Part F). Pure, so the admin
// page, the save route and the tests all use the same rules.
//
// Always blocked: emoji and the em dash character (house rules for every piece of copy).
// Blocked on anything marked shareable: naira amounts (a shared card must never show
// someone's money, and an amount in shared copy reads like a promise).

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}]/u;
const EM_DASH = /—/;
// Naira sign, "NGN 5,000", "N5,000", "5k naira", "5000 naira". A bare word such as "Nigeria" is fine.
const NAIRA = /(?:₦\s?\d|\bNGN\s?\d|\bN\s?\d[\d,]*(?:\.\d+)?\s?(?:k|m)?\b|\d[\d,.]*\s?(?:k|m)?\s?naira\b|\bnaira\s?\d)/i;

// fields: { title: '...', body: '...' }. Returns a list of plain-language problems.
function checkCopy(fields, { shareable = false } = {}) {
  const problems = [];
  for (const [name, value] of Object.entries(fields || {})) {
    const text = String(value == null ? '' : value);
    if (!text) continue;
    if (EMOJI.test(text)) problems.push(`The ${name} has an emoji. Take it out.`);
    if (EM_DASH.test(text)) problems.push(`The ${name} has an em dash. Use a comma, a full stop or a colon.`);
    if (shareable && NAIRA.test(text)) problems.push(`The ${name} has a naira amount. Shareable copy never shows amounts.`);
  }
  return problems;
}

module.exports = { checkCopy };
