'use strict';
// Feature flags (Round 13 Part F). A flag is on, off, or on for a percentage of users.
// Pure: the server stores the rows and calls resolve().
//
// Percentage rollout: each user gets a fixed bucket per flag, sha256(flagName + ':' + userId)
// read as a number from 0 to 9999. The flag is on when bucket < percent * 100. The bucket
// depends only on the flag name and the stable user id, never on time, a request or a
// session, so a person never flips in and out between app opens. Raising the percentage
// only adds people (everyone already in stays in); lowering it only removes the top
// buckets. Each flag has its own salt, so the same 10% do not get every new thing.

const crypto = require('crypto');

// One flag per Round 13 part, so any part can be switched off without a release.
// Unset flags are ON, so nothing changes until the team flips one.
const FLAGS = {
  r13_home_cache: 'Part A: cached Home and the loader with content',
  r13_avatar_v2: 'Part B: avatar moods and builder upgrade',
  r13_insights_schedule: 'Part C: scheduled insights, insight pushes, comparisons',
  r13_context_search: 'Part D: context lines and Money search',
  r13_week_one: 'Part E: week-one checklist (and the journey hold it causes)',
  r13_announce_loader: 'Part F: announcement card on the loader',
  r13_share_cards: 'Part G: share cards (reserved, not built yet)',
  r13_savings_apps: 'Part H: savings and investment apps card and insight (rows already classified keep their kind)',
};
const FLAG_NAMES = Object.keys(FLAGS);
const MODES = ['on', 'off', 'percent'];

function bucketOf(flagName, userId) {
  const h = crypto.createHash('sha256').update(`${flagName}:${String(userId)}`).digest();
  return h.readUInt32BE(0) % 10000;
}

// row: { mode: 'on'|'off'|'percent', percent: 0-100 } or undefined (default on).
function isOn(flagName, row, userId) {
  if (!row || row.mode === 'on' || !row.mode) return true;
  if (row.mode === 'off') return false;
  if (row.mode === 'percent') {
    const p = Math.max(0, Math.min(100, Number(row.percent) || 0));
    if (p >= 100) return true;
    if (!userId) return false;          // no stable id, no partial rollout
    return bucketOf(flagName, userId) < p * 100;
  }
  return true;
}

// rows: map flagName -> row. Returns { flagName: boolean } for every known flag.
function resolveAll(rows, userId) {
  const out = {};
  for (const n of FLAG_NAMES) out[n] = isOn(n, rows && rows[n], userId);
  return out;
}

function sanitize(input) {
  const mode = MODES.includes(input && input.mode) ? input.mode : null;
  if (!mode) return null;
  const percent = Math.max(0, Math.min(100, Math.round(Number(input.percent) || 0)));
  return { mode, percent: mode === 'percent' ? percent : (mode === 'on' ? 100 : 0) };
}

module.exports = { FLAGS, FLAG_NAMES, MODES, bucketOf, isOn, resolveAll, sanitize };
