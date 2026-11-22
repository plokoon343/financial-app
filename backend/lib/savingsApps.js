'use strict';
// Savings and investment apps (Round 13 Part H). One list, one matcher, one classifier.
//
// Money a user moves to PiggyVest, Cowrywise, Risevest and the rest is still theirs, so a
// debit is "Moved to savings or investments" (kind savings_out), not spending, and a credit
// is "Back from savings or investments" (savings_back), not income. Only a credit whose
// alert text itself says interest, returns or a dividend is income ("Interest and returns").
// Rules read the text; nothing here asks AI.
//
// The list is data (data/savingsApps.json) and the team can replace it from the admin page:
// the server calls setOverride() with the saved list, and falls back to the file. Admins
// type plain payment names, never regular expressions, so a typo cannot make a slow or
// over-wide pattern: every name is escaped and only spaces are made flexible.
//
// Loans stay out. Several of these brands (Kuda, OPay, Palmpay) also lend, so a credit that
// reads like a loan is never a savings move, and the multi-product brands only match on a
// savings product name ("kuda save", "owealth", "cashbox"), never on the bare brand.

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'savingsApps.json');
const MAX_APPS = 80;
const MAX_NAMES = 30;
const GROUPS = ['savings', 'investment'];

const lc = (s) => (s || '').toString().toLowerCase();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "piggy vest" matches "piggyvest", "piggy vest" and "piggy-vest".
function nameRegex(name) {
  const body = escapeRe(lc(name).trim()).replace(/\s+/g, '[ -]?');
  return new RegExp(`(?:^|[^a-z0-9])${body}(?:[^a-z0-9]|$)`, 'i');
}

function compile(app) {
  return { ...app, compiled: (app.names || []).map(nameRegex) };
}

// Clean an admin-supplied list. Returns { ok, apps } or { ok: false, message }.
function sanitizeApps(input) {
  if (!Array.isArray(input)) return { ok: false, message: 'Send a list of apps.' };
  if (input.length > MAX_APPS) return { ok: false, message: `Up to ${MAX_APPS} apps.` };
  const apps = []; const ids = new Set();
  for (const a of input) {
    const name = String((a && a.name) || '').trim().slice(0, 40);
    if (!name) return { ok: false, message: 'Every app needs a name.' };
    const id = String((a && a.id) || name).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
    if (!id) return { ok: false, message: `"${name}" needs letters or numbers in its name.` };
    if (ids.has(id)) return { ok: false, message: `${name} is listed twice.` };
    ids.add(id);
    const names = [...new Set((Array.isArray(a.names) ? a.names : String(a.names || '').split(','))
      .map((n) => lc(n).trim()).filter(Boolean))];
    if (!names.length) return { ok: false, message: `${name} needs at least one payment name.` };
    if (names.length > MAX_NAMES) return { ok: false, message: `${name} has too many payment names.` };
    if (names.some((n) => n.length < 4 || n.length > 40)) return { ok: false, message: `Payment names for ${name} must be 4 to 40 characters, so a short word does not catch ordinary spending.` };
    const senders = [...new Set((Array.isArray(a.senders) ? a.senders : String(a.senders || '').split(','))
      .map((n) => String(n).trim().toUpperCase().slice(0, 20)).filter(Boolean))].slice(0, 10);
    apps.push({
      id, name, group: GROUPS.includes(a.group) ? a.group : 'savings',
      dollar: !!a.dollar, offersLoans: !!a.offersLoans, active: a.active !== false, names, senders,
    });
  }
  return { ok: true, apps };
}

let fileCache = null; let fileMtime = 0;
let override = null;

function loadFile() {
  let mtime = 0;
  try { mtime = fs.statSync(FILE).mtimeMs; } catch { /* keep cache */ }
  if (fileCache && mtime === fileMtime) return fileCache;
  const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  fileCache = (raw.apps || []).map(compile);
  fileMtime = mtime;
  return fileCache;
}

// apps: a sanitised list, or null to go back to the file.
function setOverride(apps) { override = Array.isArray(apps) ? apps.map(compile) : null; }
const getApps = () => (override || loadFile()).filter((a) => a.active !== false);
const usingOverride = () => !!override;
const shippedApps = () => loadFile().map(({ compiled, ...a }) => a);

function matchApp(text, apps = getApps()) {
  const t = lc(text);
  if (!t) return null;
  for (const a of apps) if (a.compiled.some((re) => re.test(t))) return a;
  return null;
}

// A fee, penalty or charge on a savings app is a real cost, not money moved.
const FEE = /\b(fee|fees|charge|charges|penalty|levy|stamp ?duty|commission)\b/;
// Borrowed money, whatever brand sends it. Checked before anything else so a lender that
// also saves never has a disbursement swallowed into savings.
const LOAN = /\b(loan|loans|disburse(?:ment|d)?|credit facility|pay ?later|overdraft|advance|borrow(?:ed)?|lend(?:ing)?|instal?ment|repayment)\b/;
// Words that say money was earned. "returns" plural only, so "returned" stays a reversal.
const INTEREST = /\b(interest|returns|dividends?|investment returns?|roi)\b/;
const REVERSED = /\b(reversal|reversed|rvsl|refund(?:ed)?|charge ?back|returned|failed|declined|unsuccessful)\b/;
const AUTO = /\b(auto-?save|autosave|auto-?debit|scheduled|recurring|standing order|daily|weekly|monthly)\b/;
// Ajo, esusu and contribution groups: another person's money passing through, not an app.
const AJO = /\b(ajo|esusu|thrift|contribution|cooperative|co-?op|susu|adashe)\b/;

// Reads one row's narration. type is the row's direction, 'income' or 'expense'.
// Returns { kind, app, interest, autoSave, why } with kind 'savings_out', 'savings_back' or
// null. interest is true on a credit that clearly says interest or returns: that row stays
// ordinary income, with the category "Interest and returns".
function classifySavings({ type, description } = {}, apps = getApps()) {
  const none = { kind: null, app: null, interest: false, autoSave: false, why: '' };
  const text = lc(description);
  if (!text) return none;
  const app = matchApp(text, apps);
  if (!app) return none;
  if (REVERSED.test(text)) return { ...none, app, why: 'reversed or failed, left to its own kind' };
  if (LOAN.test(text)) return { ...none, app, why: 'reads like a loan, left for the user to decide' };
  if (type === 'income') {
    if (INTEREST.test(text)) return { kind: null, app, interest: true, autoSave: false, why: 'credit says interest or returns' };
    return { kind: 'savings_back', app, interest: false, autoSave: false, why: 'credit from a savings or investment app' };
  }
  if (FEE.test(text)) return { ...none, app, why: 'a fee on a savings app is a cost' };
  return { kind: 'savings_out', app, interest: false, autoSave: AUTO.test(text), why: 'debit to a savings or investment app' };
}

const isAjoCredit = (description) => AJO.test(lc(description));

module.exports = {
  GROUPS, sanitizeApps, setOverride, getApps, usingOverride, shippedApps, matchApp, classifySavings,
  isAjoCredit, nameRegex, LOAN, INTEREST, AJO,
};
