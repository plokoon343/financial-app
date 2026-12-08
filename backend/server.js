// Every month, week and day boundary in this codebase is built with the plain Date
// constructor, which reads the process clock. The maths is written for Lagos (see
// lib/periodView.monthRange), so the clock is pinned here, before any module loads a
// Date. Without this, a Render container defaults to UTC and a transaction at half
// past midnight Lagos time on the 1st falls into the previous month.
process.env.TZ = process.env.TZ || 'Africa/Lagos';

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const multer = require('multer');
const mammoth = require('mammoth');
const XLSX = require('xlsx');
const fs = require('fs');
const csv = require('csv-parser');
const { Readable } = require('stream');
const axios = require('axios');
const crypto = require('crypto');
const insightFeed = require('./lib/insightFeed');
const { fingerprint, matchScore, splitDuplicates, MERGE, PROBABLE: PROBABLE_DUP } = require('./lib/dedupe');
const queuedWrites = require('./lib/queuedWrites');
const { detectTransfers, scorePair, routeKey } = require('./lib/internalTransfers');
const { classifyKind } = require('./lib/txnKinds');
const ignoredRows = require('./lib/ignoredRows');
const splitTxn = require('./lib/splitTxn');
const { reclassifyRow, retireRow, MACHINE_KINDS } = require('./lib/reclassify');
const { COUNTED_TYPES, monthRange, periodFigures } = require('./lib/periodView');
const { pairReversals } = require('./lib/reversals');
// Round 6, Block 2b (brief 3.4 to 3.6): linking, statement reconciliation and undo.
const {
  detectLinks, effectOfLink, feeSummary, feeTableFromEnv, moveLabel,
  routeKeyOf, cashRemaining, LINK_COPY, KINDS: LINK_KINDS,
} = require('./lib/txnLinks');
const { undoOptions, planUnlink, planSplit, provenanceLines, correctionKindFor } = require('./lib/linkUndo');
const statementRecon = require('./lib/statementRecon');
const observationLib = require('./lib/observation');
const { reconcile, extractBalances } = require('./lib/reconcile');
const { parseOpayStatement } = require('./lib/opayStatement');
const { extractStatement: llmExtractStatement } = require('./lib/llmStatement');
const { extractCounterparty, contactKey, familySignal, isSelf } = require('./lib/counterparty');
const { inferHolderName, paysHolder } = require('./lib/personName');
const { yearWrapped } = require('./lib/yearWrapped');
const { dayString } = require('./lib/dayString');
const { markOwnMoves } = require('./lib/anonLedger');
const { displayName: personDisplayName, isPersonContact } = require('./lib/peopleFilter');
const { normalizeAmount } = require('./lib/amount');
const { MONTH_MAP, fixYear, isSaneDate, normalizeAnyDate } = require('./lib/dates');
const inboundEmail = require('./lib/inboundEmail');
const shareIngest = require('./lib/shareIngest');
const { buildSummary: buildIncomeSummary, renderReportHTML: renderIncomeReportHTML } = require('./lib/incomeReport');
const { guideFor: cancelGuideFor, verifyCancellation } = require('./lib/cancelGuides');
const { channelFor, isChannelName, cleanBank } = require('./lib/channel');
const { BANK_SIGNATURES, detectBank, normalizeSenderKey, fingerprintAccount } = require('./lib/bankDetect');
const { resolveBank: resolveBankRegistry, guessBank, extractAccountMask, BANKS: BANK_REGISTRY, TYPES: BANK_TYPES } = require('./lib/bankRegistry');
const { detectDirection, parseLabeledAlert, alertDescription } = require('./lib/alertParse');
const { classifyAlert, alertIgnoreReason, alertShape } = require('./lib/alertClassify');
const { parseAlert } = require('./lib/alertParser');
const capture = require('./lib/capture');
const compliance = require('./lib/compliance');
const { brandFor } = require('./lib/subscriptionBrands');
const nudges = require('./lib/nudges');
const journey = require('./lib/journey');
const insightCalendar = require('./lib/insightCalendar');
const centre = require('./lib/notificationCentre');
const insightCompare = require('./lib/insightCompare');
const pushLedger = require('./lib/pushLedger');
const { homeSummary, safeToSpendFor, lagosCalendarDate } = require('./lib/homeSummary');
const trackingSummary = require('./lib/trackingSummary');
const promo = require('./lib/promo');
const txnNotify = require('./lib/txnNotify');
const plans = require('./lib/plans');
const studentLib = require('./lib/student');
const welcomeEmails = require('./lib/welcomeEmails');
const { bankMethods } = require('./lib/bankMethods');
const { deriveCategoryKey, subscriptionKey, merchantGroupKey } = require('./lib/merchantKey');
const { stampIdentity } = require('./lib/rowIdentity');
const { stampBalances } = require('./lib/rowBalance');
const subscriptionSignals = require('./lib/subscriptionSignals');
const regularPaymentsLib = require('./lib/regularPayments');
const { electricityRhythm, dueSoon: electricityDueSoon } = require('./lib/electricityRhythm');
const irregularIncomeLib = require('./lib/irregularIncome');
const owedToMeLib = require('./lib/owedToMe');
const cashflowMath = require('./lib/cashflowMath');
const birthday = require('./lib/birthday');
const { categorise } = require('./lib/categorise');
const purposeInf = require('./lib/purposeInference');
const { classifyPurpose, proposalFrom } = require('./lib/purposeClassifier');
const { llmConfig, llmActive, inferPurposesLLM } = require('./lib/llmPurpose');
const { extractAlertLLM, validateExtract } = require('./lib/llmExtract');
const receipt = require('./lib/receipt');
const googlePlay = require('./lib/googlePlay');
const aiProviders = require('./lib/aiProviders');
const { stripText } = require('./lib/aiStrip');
const { guardReply } = require('./lib/assistantGuard');
const { cleanAiText } = require('./lib/aiOutput');
const merchantSuggest = require('./lib/merchantSuggest');
const actionCards = require('./lib/actionCards');
const categorySuggest = require('./lib/categorySuggest');
const { matchMerchant } = require('./lib/merchants');
const { cleanName } = require('./lib/cleanName');
const { createLogoService } = require('./lib/logoService');
const { createLogoDev } = require('./lib/logoProvider');
const categoryOps = require('./lib/categoryOps');
const behaviourMatrix = require('./lib/behaviourMatrix');
const holds = require('./lib/holds');
const dollarAccounts = require('./lib/dollarAccounts');
const remoteRules = require('./lib/remoteRules');
const appVersionLib = require('./lib/appVersion');
const announcementsLib = require('./lib/announcements');
const featureFlags = require('./lib/featureFlags');
const savingsAppsLib = require('./lib/savingsApps');
const { savingsFigures, savingsInsight } = require('./lib/savingsFigures');
const auditLogLib = require('./lib/auditLog');
const { checkCopy } = require('./lib/copyCheck');
const emailHandoff = require('./lib/emailHandoff');
const moneyFormat = require('./lib/moneyFormat');
const billPay = require('./lib/billPay');
const metrics = require('./lib/metrics');
const xp = require('./lib/xp');
const helpContent = require('./lib/helpContent');
require('dotenv').config();

// Where password-reset links point (the deployed frontend).
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://app.automonie.com';

// Email goes through the Brevo HTTP API (port 443). Render blocks outbound SMTP, so
// there is deliberately one transport. Without BREVO_API_KEY, email is disabled.
const emailConfigured = () => !!process.env.BREVO_API_KEY;

// The "from" identity. Brevo requires a verified sender; automonie.com is authenticated.
const senderEmail = () => (process.env.EMAIL_FROM_ADDRESS || 'hello@automonie.com').trim();
const senderName = () => process.env.EMAIL_FROM_NAME || 'Automonie';

// Send one email. Optional replyTo (string or {email,name}) and from-identity overrides
// are used by the newsletter to send as a no-reply. Throws on failure.
const sendEmail = async ({ to, subject, text, html, replyTo, fromName, fromEmail }) => {
  if (!emailConfigured()) throw new Error('Email is not configured (BREVO_API_KEY missing)');
  const body = {
    sender: { name: fromName || senderName(), email: fromEmail || senderEmail() },
    to: [{ email: to }],
    subject,
    textContent: text,
    htmlContent: html || `<p>${text}</p>`,
  };
  if (replyTo) body.replyTo = typeof replyTo === 'string' ? { email: replyTo } : replyTo;
  await axios.post('https://api.brevo.com/v3/smtp/email', body, {
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
    timeout: 15000,
  });
};

// Newsletter sends as a no-reply: Reply-To points at a no-reply address so replies
// don't land in a real inbox. NEWSLETTER_FROM_ADDRESS can make the From no-reply too.
const NEWSLETTER_FROM_NAME = process.env.NEWSLETTER_FROM_NAME || 'Automonie';
const NEWSLETTER_FROM_ADDRESS = process.env.NEWSLETTER_FROM_ADDRESS || '';
const NEWSLETTER_REPLY_TO = process.env.NEWSLETTER_REPLY_TO || 'noreply@automonie.com';
const sendNewsletterEmail = ({ to, subject, text, html }) => sendEmail({
  to, subject, text, html,
  fromName: NEWSLETTER_FROM_NAME,
  fromEmail: NEWSLETTER_FROM_ADDRESS || undefined,
  replyTo: { email: NEWSLETTER_REPLY_TO, name: 'Automonie (no-reply)' },
});

// Send a password-reset email. When email isn't configured, local development logs the
// link so an account can still be recovered; production never logs a reset token.
const sendResetEmail = async (to, link) => {
  if (!emailConfigured()) {
    if (process.env.NODE_ENV !== 'production') console.log(`[password-reset] (dev, email off) reset link for ${to}: ${link}`);
    else console.error('[password-reset] email not configured; reset email not sent');
    return false;
  }
  await sendEmail({
    to,
    subject: 'Reset your Automonie password',
    text: `Reset your password using this link (valid for 1 hour):

${link}

If you didn't request this, ignore this email.`,
    html: `<p>Reset your Automonie password using the link below (valid for 1 hour):</p>
           <p><a href="${link}">Reset my password</a></p>
           <p style="color:#888;font-size:12px">If you didn't request this, you can safely ignore this email.</p>`,
  });
  return true;
};

// One password rule for every path that sets a password (register, change, reset,
// admin setup). Returns an error message, or '' when the password is acceptable.
const MIN_PASSWORD_LENGTH = 8;
const passwordProblem = (pw) => (typeof pw !== 'string' || pw.length < MIN_PASSWORD_LENGTH
  ? `Password must be at least ${MIN_PASSWORD_LENGTH} characters` : '');

// Constant-time comparison for secrets and signatures, so response timing can't be
// used to guess them byte by byte.
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
};
// Cron endpoints are triggered by an external scheduler holding CRON_SECRET.
const cronAuthorized = (req) => !!process.env.CRON_SECRET && safeEqual(req.get('x-cron-secret'), process.env.CRON_SECRET);

const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');
// Escape a user-controlled string before it reaches an HTML email body (round 7
// A1): the only place this mattered was the account-deletion email's greeting,
// built from the account's own display name with no character restriction at
// signup.
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Fail fast if the JWT secret is missing - never fall back to a public default.
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set. Refusing to start.');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);             // behind Render's proxy - needed for correct client IPs
app.use(helmet());                     // standard security headers
app.use(compression());                // gzip responses

// Restrict cross-origin requests to our own frontends. Non-browser callers (curl,
// health checks, the mobile app) send no Origin and are allowed. Extra origins, such
// as a preview deploy, can be added via ALLOWED_ORIGINS (comma-separated).
const allowedOrigins = [
  'https://app.automonie.com',
  'https://automonie.com',
  'https://www.automonie.com',
  'https://financial-app-fawn-nu.vercel.app',
  ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:4321']),
  ...((process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)),
];
app.use(cors({
  // The client reads the renewed session token off this header, so it has to survive CORS.
  exposedHeaders: ['X-Refreshed-Token'],
  origin: (origin, cb) => {
    // Unknown origins get no CORS headers, so the browser blocks them; no server error.
    cb(null, !origin || allowedOrigins.includes(origin));
  },
}));

app.use(express.json({ limit: '5mb', verify: (req, _res, buf) => { req.rawBody = buf; } })); // raw body kept for webhook signature checks
app.use(express.urlencoded({ extended: true, limit: '5mb' })); // inbound-email providers post form fields

// Strip MongoDB operator keys ($..., or keys with dots) from request body/query
// so user input can't inject query operators (e.g. { email: { $ne: null } }).
function stripMongoOperators(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 6) return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) delete obj[key];
    else stripMongoOperators(obj[key], depth + 1);
  }
}
// ── Request timing (round 7 A2) ─────────────────────────────────────────────────
// Every API request is timed. Anything slower than SLOW_MS is logged with its route pattern (never
// the URL's ids or query, never a body), and a small in-memory table keeps count, average, worst and
// p95-ish (the 20 slowest) per route for the admin page: GET /api/admin/perf. Resets on restart.
const SLOW_MS = Number(process.env.SLOW_REQUEST_MS) || 600;
const routeStats = new Map();
app.use((req, res, next) => {
  const t0 = process.hrtime.bigint();
  res.on('finish', () => {
    if (!req.originalUrl.startsWith('/api/')) return;
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const key = `${req.method} ${req.baseUrl || ''}${req.route ? req.route.path : '(unmatched)'}`;
    let st = routeStats.get(key);
    if (!st) { st = { count: 0, total: 0, max: 0, slow: [] }; routeStats.set(key, st); }
    st.count += 1; st.total += ms; if (ms > st.max) st.max = ms;
    st.slow.push(ms); if (st.slow.length > 200) st.slow.shift();
    if (ms > SLOW_MS) console.warn(`[slow] ${key} ${Math.round(ms)}ms status ${res.statusCode}`);
  });
  next();
});
app.use((req, _res, next) => {
  stripMongoOperators(req.body);
  stripMongoOperators(req.query);
  next();
});

// Baseline per-IP limit across the whole API, so no endpoint (statement uploads,
// LLM-backed parsing, share ingestion) can be hammered. Generous enough for normal
// app use; the stricter limiters below still apply to auth and sensitive routes.
// Webhooks and cron are excluded: providers retry in bursts and cron is secret-gated.
// Signed-in requests are counted per user (people sharing campus or office Wi-Fi share
// one IP); anything without a valid token is counted per IP, so a forged token can't
// buy a fresh allowance.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const token = (req.get('Authorization') || '').replace('Bearer ', '');
    if (token) {
      try { return `u:${jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }).userId}`; } catch { /* fall back to IP */ }
    }
    return rateLimit.ipKeyGenerator(req.ip);
  },
  skip: (req) => /^\/api\/(cron\/|paystack\/webhook|bank\/mono-webhook|inbound-email\/webhook)/.test(req.originalUrl),
  message: { message: 'Too many requests. Please slow down and try again shortly.' },
});
app.use('/api', apiLimiter);

// Throttle auth endpoints to slow brute-force / credential stuffing.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

// Sign-in gets its own, tighter limit per email and address, so one noisy address can't
// lock out the other sign-in routes and one targeted account can't be hammered.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String((req.body && req.body.email) || '').toLowerCase().slice(0, 120)}`,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

// Looser limiter for authenticated write actions (change password, support tickets).
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down and try again shortly.' },
});

// AI assistant calls cost money per request - keep the per-user volume sane.
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'You are sending messages too quickly. Please wait a moment.' },
});

// --------------------------
// MongoDB Connection
// --------------------------
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/financial_app')
.then(() => { console.log('MongoDB connected'); refreshSavingsApps(); })
.catch((err) => console.error('MongoDB connection error:', err.message));

// --------------------------
// Schemas (Models)
// --------------------------
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  // select:false so the hash never rides along on ordinary queries (e.g. admin
  // listings, profile fetches). The few routes that verify a password fetch it
  // explicitly with .select('+password').
  password: { type: String, required: true, select: false },
  googleId: { type: String },   // set when the account is linked to Google sign-in
  role: { type: String, enum: ['user', 'superadmin'], default: 'user' },
  // Scoped access: can use the Newsletter composer only (not the rest of admin).
  newsletterEditor: { type: Boolean, default: false },
  // Opted in to the beta testers program (gets the beta community + feedback prompts).
  betaTester: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  // Subscription tier. 'pro' unlocks the AI assistant + advanced features (Paystack
  // billing wires `plan`/`planExpiry` later; for now the AI assistant is open to all).
  plan:       { type: String, enum: ['free', 'pro', 'student', 'sync', 'power'], default: 'free' }, // 'pro' is shown as Plus, 'sync' as Pro
  // When true, this user's parse corrections are NOT logged for training. Off by
  // default; user can opt out in settings. See ParseCorrection.
  trainingOptOut: { type: Boolean, default: false },
  familyPromptDone: { type: Boolean, default: false }, // the one-time "are these family?" prompt was answered
  planExpiry: { type: Date },
  planEverPaid:     { type: Boolean, default: false }, // has paid for a plan: no second free trial
  // Google Play Billing (Play Store app): the subscription token that currently sets
  // this user's plan, and the id the app sends with purchases so a token only ever
  // unlocks this account.
  playToken:        { type: String, default: '' },
  playAccountId:    { type: String, default: '', index: true },
  trialEndNotified: { type: Boolean, default: false }, // told once that the Plus trial ended
  // Student plan verification (lib/student): valid for a year from verifiedAt.
  student: {
    type: new mongoose.Schema({
      status:      { type: String, enum: ['none', 'pending', 'verified', 'rejected', 'expired'], default: 'none' },
      method:      { type: String, default: '' },   // email | id | nysc | code
      institution: { type: String, default: '' },
      schoolEmail: { type: String, default: '' },
      verifiedAt:  { type: Date, default: null },
      expiresAt:   { type: Date, default: null },
      freeUsed:    { type: Boolean, default: false }, // the free months were taken
      reminderSentAt: { type: Date, default: null },
      rejectReason: { type: String, default: '' },
      pendingEmail: { type: String, default: '' },
      otpHash:     { type: String, default: '' },
      otpExpires:  { type: Date, default: null },
      otpAttempts: { type: Number, default: 0 },
    }, { _id: false }),
    default: () => ({}),
  },
  // Profile / onboarding
  phone:         { type: String, default: '' },
  monthlyIncome: { type: Number, default: 0 },
  primaryGoal:   { type: String, default: '' },
  emailAlerts:   { type: Boolean, default: true },
  // Round 10 Part D: product emails (feature and event announcements) go only to users
  // who allowed them. Off until the user turns it on. Service messages (outage,
  // security, maintenance, must update) do not depend on it.
  productEmails: { type: Boolean, default: false },
  lastAnnouncementEmailAt: { type: Date },        // the one-a-week announcement email limit
  announcementUnsubToken: { type: String, index: true, sparse: true }, // one-click unsubscribe from product emails
  // The client and build the user last opened, from the X-Client and X-App-Version
  // headers: lets an announcement target a platform or an app version range.
  lastClient:     { type: String, default: '' },
  lastAppVersion: { type: String, default: '' },
  // Expo push tokens for this user's devices (spending-insight notifications).
  pushTokens:    { type: [String], default: [] },
  // Push nudges: a switch per category (missing = on) and whether amounts may show
  // on the lock screen (off by default). lastActiveAt is updated as the app is used.
  nudgePrefs: {
    spending: { type: Boolean, default: true }, budgets: { type: Boolean, default: true }, bills: { type: Boolean, default: true },
    streaks: { type: Boolean, default: true }, recap: { type: Boolean, default: true }, tips: { type: Boolean, default: true },
  },
  // Amounts in pushes are ON by default (owner, 25 Oct). notifAmountsChosen is set when the user flips
  // the switch, so a one-off migration can move everyone who never chose to the new default.
  // hideAmounts mirrors the app's Hide amounts switch: while it is on, pushes never show amounts.
  showAmountsInNotifications: { type: Boolean, default: true },
  notifAmountsChosen: { type: Boolean, default: false },
  hideAmounts: { type: Boolean, default: false },
  // "New transactions added" notices: batched (2 min after the last), a daily 8 pm summary (default) or off.
  newTxnNotify:   { type: String, enum: ['batched', 'daily', 'off'], default: 'daily' },
  // Quiet hours (Lagos clock, whole hours). Default 22 to 7. No push goes out inside them.
  notifQuietFrom: { type: Number, default: 22, min: 0, max: 23 },
  notifQuietTo:   { type: Number, default: 7, min: 0, max: 23 },
  // Birthday: day and month only, never the year. Birthday messages is a switch in Notifications.
  // Who they are, from onboarding (optional): shapes budgets and tips shown later.
  audience: { type: String, enum: ['', 'student', 'corper'], default: '' },
  // Irregular income (13.5): 'hustling' always gets the careful lowest-of-3-months
  // safe-to-spend treatment; '' (unset/salaried) only gets it if the ledger itself
  // shows a >25% month-to-month swing (lib/irregularIncome.isIrregular).
  incomeProfile: { type: String, enum: ['', 'salaried', 'hustling'], default: '' },
  birthdayDay:   { type: Number, min: 1, max: 31 },
  birthdayMonth: { type: Number, min: 1, max: 12 },
  birthdayEmails: { type: Boolean, default: true },
  birthdayEmailYear: { type: Number, default: 0 }, // the year the email last went out
  weeklyInsightWeek: { type: String, default: '' }, // retired in Round 13 Part C (the insight calendar keeps insightPushed); left so old rows load
  // Round 13 Part C, insights on a schedule. insightDaily: the 8 pm daily line, OFF unless the person turns it on.
  // insightFeedback: { [type]: { useful, notForMe } }, two "Not for me" hides a type. insightSeen: the weekly and
  // monthly period the person last opened (drives the dot on the Insights tab). insightPushed: { [type]: period }
  // of what was last pushed, so an occasion goes out once.
  insightDaily:    { type: Boolean, default: false },
  insightFeedback: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  insightSeen:     { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  insightPushed:   { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  // Onboarding: the banks and wallets the user said they use (registry codes), plus
  // any typed under 'Other'. Drives the 'banks to connect' checklist on Home.
  banksUsed:   { type: [String], default: [] },
  otherBanks:  { type: [String], default: [] },
  // Banks the user added because they were not in our list ("My bank isn't listed").
  customBanks: { type: [{ _id: false, code: String, name: String, type: { type: String, enum: ['bank', 'mfb', 'fintech'] } }], default: [] },
  // First-time tips already shown, so they never repeat on any device.
  seenTips:    { type: [String], default: [] },
  // Personal "not a transaction" rules: the shape of alerts the user said aren't
  // transactions (digits blanked), so the same kind of alert is dropped next time.
  ignoreShapes: { type: [String], default: [], select: false },
  lastActiveAt: { type: Date },
  // Which app the account was created in (web, android-beta, android-play, ios), for
  // the signup metrics. Sent by the clients as the X-Client header.
  signupClient: { type: String, default: '' },
  // Days (YYYY-MM-DD) the user checked in: powers the "clarity streak". Stored
  // server-side so the streak survives a reinstall / new device.
  checkinDays:   { type: [String], default: [] },
  // Email forwarding (B1): a unique high-entropy inbound address token so the user
  // can forward bank-alert emails to <token>@in.automonie.com and have them parsed
  // automatically. lastAt drives the "we're receiving your alerts ✓" status.
  inboundEmailToken: { type: String, index: true, sparse: true },
  // Background capture (phone notifications, iPhone Shortcuts, quiet share): only the
  // SHA-256 of the user's capture key is stored.
  captureKeyHash: { type: String, index: true, sparse: true },
  captureLastAt: { type: Date },
  captureCount: { type: Number, default: 0 },
  captureAppLog: { type: [{ _id: false, app: String, at: Date }], default: [], select: false },  // newest 300 captured alerts by app, for per-app counts
  inboundEmailLastAt: { type: Date },
  inboundEmailCount:  { type: Number, default: 0 },
  // Forwarded mail by kind, so the app can say so when most of it is not from banks
  // (a "forward all mail" Gmail setting). Counts only; no mail content is kept.
  inboundBankMails:   { type: Number, default: 0 },
  inboundOtherMails:  { type: Number, default: 0 },
  // Gmail forwarding confirmation captured from Google's noreply mail (spec 3.4), so
  // the onboarding screen can show the code/link instead of the user hunting for it.
  gmailVerifyCode: { type: String, default: '' },
  gmailVerifyLink: { type: String, default: '' },
  gmailVerifyAt:   { type: Date },
  gmailConfirmedAt: { type: Date },   // round 10 F1: the user said they entered Google's code
  // round 9 part A3: a security notice from Microsoft about forwarding (no code to
  // paste, unlike Gmail - just a heads-up to go confirm in Outlook's own settings).
  outlookForwardNoticeAt: { type: Date },
  // round 9 part A4: the first non-bank email is told once, never repeated.
  notifiedNonBankEmailOnce: { type: Boolean, default: false },
  onboarded:     { type: Boolean, default: false },
  lastLogin:     { type: Date },
  // Email-based 2-step verification (#21/#22).
  twoFactorEnabled: { type: Boolean, default: false },
  emailVerified: { type: Boolean, default: false },   // new accounts verify their email via a code
  loginOtpHash:     { type: String },
  loginOtpExpiry:   { type: Date },
  // Tokens issued before this time are rejected (used by "log out of all devices").
  sessionsValidFrom: { type: Date },
  // Legacy single linked account (migrated into linkedBanks[] on next connect/sync).
  linkedBank: {
    provider:    { type: String, default: '' },   // 'mono'
    accountId:   { type: String, default: '' },
    institution: { type: String, default: '' },    // bank name
    accountName: { type: String, default: '' },
    lastSynced:  { type: Date },
  },
  // Multiple linked bank accounts via Mono (auto-import).
  linkedBanks: [{
    provider:    { type: String, default: 'mono' },
    accountId:   { type: String, default: '' },
    institution: { type: String, default: '' },
    accountName: { type: String, default: '' },
    lastSynced:  { type: Date },
    lastTxnDate:     { type: Date },                    // sync cursor: newest imported txn date
    lastSyncAttempt: { type: Date },                    // rate-cap clock (last attempt, success or not)
    dirty:           { type: Boolean, default: false }, // webhook flagged new data to pull
    needsReauth:     { type: Boolean, default: false }, // user must manually re-link
  }],
  // Automonie Pro subscription (Paystack). We keep only the reusable authorization
  // token so renewals can charge the card without re-checkout. plan/planExpiry above
  // hold the entitlement; this holds how it renews.
  proSub: {
    authorizationCode: { type: String, default: '' },
    last4:             { type: String, default: '' },
    cardType:          { type: String, default: '' },
    autoRenew:         { type: Boolean, default: false },
    lastReference:     { type: String, default: '' },
  },
  // round 6, Block 3 (5.1 rules 1, 2, 6): per-user category presentation state.
  // `categoryRenames` is id -> the user's own name for it - presentation only, read
  // through constants/categories.js's displayNameFor(); no Transaction/Budget row's
  // stored category id ever changes for a rename. `hiddenCategoryIds` removes a
  // category from pickers without touching its history. `otherReadCardLastShownMonth`
  // is categoryOps.shouldShowOtherReadCard()'s "already shown this month" guard.
  categoryRenames: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  hiddenCategoryIds: { type: [String], default: [] },
  otherReadCardLastShownMonth: { type: String, default: '' },
  // Round 13 Part G: this user's own invite code (made on first use, then stable), and the code
  // of whoever invited them, if a valid one was attached at sign-up. See lib/invite.js.
  inviteCode:    { type: String, unique: true, sparse: true },
  invitedByCode: { type: String, default: '', index: true },
  resetToken: String,
  resetTokenExpiry: Date,
}, { timestamps: true });
const User = mongoose.model('User', userSchema);

// ── Plans and gating (lib/plans) ───────────────────────────────────────────────
// Free, Plus (stored as 'pro'), Student and Power, plus a 14-day Plus trial for new
// accounts. Gates ask for a feature, not a plan, so plans can change shape freely.
const hasFeature = (user, feature) => plans.hasFeature(user, feature);
// Any paid-plan access (a paid plan, the trial, or an admin).
const isPro = (user) => plans.entitlement(user).features.length > 0;
// Standard 402 body a gated route returns, so every client can show one paywall.
const upgradeRequired = (feature) => {
  const cfg = plans.config();
  return { upgrade: true, feature, priceNaira: cfg.plusPrice, features: plans.PLUS_FEATURES.map((f) => plans.FEATURE_LABELS[f]), plans: plans.catalog(cfg), message: 'This is an Automonie Plus feature.' };
};

// Pro checkout stays OFF until BOTH the Paystack key is set AND it's explicitly
// switched on, so it can be fully built and deployed without going live. Flip
// PRO_CHECKOUT_ENABLED=true to launch.
const proCheckoutReady = () => !!process.env.PAYSTACK_SECRET_KEY && process.env.PRO_CHECKOUT_ENABLED === 'true';

// One row per successful Pro payment: makes granting idempotent (unique reference)
// and doubles as billing history.
const proPaymentSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reference: { type: String, required: true, unique: true },
  amount:    { type: Number, default: 0 },
  months:    { type: Number, default: 1 },
  kind:      { type: String, enum: ['checkout', 'renewal'], default: 'checkout' },
  createdAt: { type: Date, default: Date.now },
});
const ProPayment = mongoose.model('ProPayment', proPaymentSchema);

// One row per Google Play subscription token: who it belongs to and Google's latest
// answer for it. A token is bound to the first account that verifies it.
const playPurchaseSchema = new mongoose.Schema({
  token:     { type: String, required: true, unique: true },
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  productId: { type: String, default: '' },
  plan:      { type: String, default: '' },
  expiry:    { type: Date },
  entitled:  { type: Boolean, default: false },
  autoRenew: { type: Boolean, default: false },
  test:      { type: Boolean, default: false },
}, { timestamps: true });
const PlayPurchase = mongoose.model('PlayPurchase', playPurchaseSchema);

// Sign-ups are held here until the email OTP is confirmed - the real User is
// only created on verification, so an unverified email never becomes an account.
// The TTL index auto-purges abandoned sign-ups after 30 minutes.
const pendingRegistrationSchema = new mongoose.Schema({
  email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
  name:      { type: String, required: true },
  phone:     { type: String, default: '' },
  password:  { type: String, required: true },   // bcrypt hash
  otpHash:   { type: String, required: true },
  otpExpiry: { type: Date, required: true },
  invitedByCode: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now, expires: 60 * 30 },
});
const PendingRegistration = mongoose.model('PendingRegistration', pendingRegistrationSchema);

const transactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  description: { type: String, required: true },
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  // 'internal_transfer' = moving money between own banks (Spec 3). The other
  // non-discretionary kinds (cash_withdrawal / loan_in / debt_repayment / reversal
  // / failed) come from lib/txnKinds: all excluded from spending/income math the
  // same way (they are neither 'income' nor 'expense', so aggregations skip them).
  type: { type: String, enum: ['income', 'expense', 'internal_transfer', 'cash_withdrawal', 'loan_in', 'loan_out', 'debt_repayment', 'reversal', 'failed', 'savings_out', 'savings_back', 'ignored', 'split', 'friend_share'], required: true },
  // Round 14 Part C "Not mine": the type the row had before it was ignored (lib/ignoredRows).
  ignoredFrom: { type: String, enum: ['', 'income', 'expense'], default: '' },
  ignoredAt: { type: Date },
  // Round 14 Part F "Split": the original keeps its amount with type 'split' (splitFrom = the type
  // it had); each part is a row with splitParentId. A friend's part is type 'friend_share' and
  // carries shareFor ({ name, amountKobo, status }) for the phase 3 "owed to you" reminders.
  splitFrom: { type: String, enum: ['', 'income', 'expense'], default: '' },
  splitParentId: { type: String, default: '' },
  splitIndex: { type: Number },
  shareFor: {
    type: new mongoose.Schema({
      name: { type: String, default: '' },
      amountKobo: { type: Number, default: 0 },
      status: { type: String, enum: ['open', 'settled', 'dropped'], default: 'open' },
      createdAt: { type: Date, default: Date.now },
    }, { _id: false }),
    default: undefined,
  },
  // Round 14 Part C: the user's own one-line note on a transaction (shown on detail only).
  note: { type: String, default: '', maxlength: 200 },
  // Origin tracking so transactions can be grouped/deleted by bank statement.
  source: { type: String, enum: ['manual', 'import', 'email', 'share', 'sms', 'notification', 'receipt'], default: 'manual' },
  // How it was paid, when known (a scanned cash receipt is 'cash').
  paymentMethod: { type: String, enum: ['', 'cash', 'card', 'transfer'], default: '' },
  bank: { type: String, default: '' },           // e.g. 'GTBank', 'Union', 'Kuda'
  // Account fingerprint (spec Addendum A, slice 2): the resolved bank code plus the
  // masked account tail (last 3-4 digits) the alert/statement referenced. Together
  // (bankCode, accountMask) identify WHICH of the user's accounts a transaction hit,
  // so a UserAccount can be named and multi-account / internal-transfer scoping works.
  bankCode: { type: String, default: '' },
  accountMask: { type: String, default: '' },    // e.g. '4120'
  // Normalised sender ID kept when the bank couldn't be resolved, so the user can
  // tag it later and we can retro-stamp their matching rows (Addendum A slice 3).
  senderKey: { type: String, default: '' },
  importBatch: { type: String, default: '' },     // one id per uploaded statement
  // How it reached us: statement, sms, email, share, notification, receipt, manual
  // (lib/channel). Metadata only; the bank is always the bank that sent it.
  channel: { type: String, default: '' },
  importedAt: { type: Date },
  transferPairId: { type: String, default: '' },  // links the two sides of an internal transfer
  // The bank's own reference/session id for this transaction, when the source stated
  // one explicitly (a transfer receipt - round 6, part A item 3). Used to pair the two
  // sides of a self-transfer with certainty instead of guessing from amount and time.
  reference: { type: String, default: '' },
  // The bank's OWN reference, kept beside the shared session id (round 6, B6). The
  // session id pairs the two banks' receipts for one transfer; this one catches the
  // same receipt being shared twice. Either matching means it is already here.
  bankReference: { type: String, default: '' },
  reversalPairId: { type: String, default: '' },  // links a reversal credit to the debit it cancels
  // Cash tracking (spec C4): a cash_withdrawal the user has broken down into what the
  // cash was actually spent on. The child expense rows carry cashParentId = the
  // withdrawal's id, so the spending is counted while the withdrawal stays excluded.
  cashAllocated: { type: Boolean, default: false },
  cashParentId:  { type: String, default: '' },
  // Share-to-Automonie ingestion (share-sheet channel): provenance of a shared alert.
  parseConfidence: { type: String, default: '' },   // 'high' | 'low' at confirm time
  // A bank fee (stamp duty, transfer fee, VAT...) points at the transaction that caused it.
  feeFor: { type: String, default: '' },
  parseId:         { type: String, default: '' },   // ties the saved row to its parse
  dedupeGroupId:   { type: String, default: '' },   // shared with a merged auto-forward twin
  clientRef:       { type: String, default: '' },   // Round 14 Part H: the phone's id for a queued manual entry, so a retried send never adds a second row
  // ── Round 6, Block 2b (brief 3.4 to 3.6): links, provenance and undo ───────
  // Every LINK this transaction is part of, on both sides, so Transaction detail
  // can explain itself without a second query and the user can undo any of it.
  // `kind` is lib/txnLinks' own vocabulary; `createdBy` and `rule` are the
  // brief's hard requirement that every link records who made it and why. The
  // older single-purpose fields (transferPairId, reversalPairId, feeFor,
  // cashParentId) are kept and still written: they are what the existing views
  // read, and this array is the record of the decision behind them.
  links: {
    type: [new mongoose.Schema({
      kind:      { type: String, enum: ['ownMove', 'reversal', 'refund', 'fee', 'cash'], required: true },
      otherId:   { type: String, default: '' },     // the transaction on the other side
      side:      { type: String, enum: ['from', 'to'], default: 'from' },
      groupId:   { type: String, default: '' },     // shared by both sides of one link
      createdBy: { type: String, enum: ['rule', 'user'], default: 'rule' },
      rule:      { type: String, default: '' },     // which rule decided it
      reason:    { type: String, default: '' },     // the words shown to the user
      label:     { type: String, default: '' },     // e.g. "Moved to Kuda"
      createdAt: { type: Date, default: Date.now },
    }, { _id: true })],
    default: [],
  },
  // Every OBSERVATION merged into this transaction: what each source said it saw,
  // and by which ladder step and rule it was joined. The first entry is the record
  // this transaction was created from. Keeping them is what makes "Not the same"
  // an undo rather than a re-import.
  mergedFrom: {
    type: [new mongoose.Schema({
      source:       { type: String, default: '' },
      amountKobo:   { type: Number, default: 0 },
      direction:    { type: String, enum: ['debit', 'credit', ''], default: '' },
      eventTime:    { type: Date },
      balanceAfterKobo: { type: Number, default: null },
      reference:    { type: String, default: '' },
      counterpartyRaw: { type: String, default: '' },
      rawHash:      { type: String, default: '' },
      raw:          { type: String, default: '' },
      step:         { type: Number, default: null },   // which rung of the ladder joined it
      rule:         { type: String, default: '' },
      createdBy:    { type: String, enum: ['rule', 'user'], default: 'rule' },
      addedAt:      { type: Date, default: Date.now },
    }, { _id: true })],
    default: [],
  },
  // An alert inside an imported statement's period that the statement itself does
  // not show (brief 3.5, step 4). An unbacked CREDIT is the fake-alert shape, so
  // this drives an urgent Action Center card rather than a quiet badge.
  notOnStatement: { type: Boolean, default: false },
  // This row was added by a statement import rather than seen as it happened.
  addedFromStatement: { type: Boolean, default: false },
  // Set when the user confirms a low-confidence row in the Action Center.
  reviewedAt:      { type: Date },
  // The category was the app's own best guess, never the user's answer (round 6,
  // Block 4, rule 1: "guess first, ask last"). The row shows a Guessed dot and the
  // totals say "Includes [n] guessed categories", so a guess is never passed off as
  // a fact. Cleared the moment the user answers or edits the category.
  categoryGuessed: { type: Boolean, default: false },
  // Round 10, A5: WHY the category is what it is, for "Why this category?" on the
  // transaction. Set wherever lib/categorise decides a row; '' on older rows.
  categorySource: { type: String, enum: ['', 'rule', 'contact', 'learned', 'consensus', 'catalogue', 'keyword', 'person', 'default', 'ai'], default: '' },
  // The currency this row's `amount` is actually in, when it is not naira (13.8).
  // A dollar-card charge keeps its own USD amount here; `amount` on an NGN row
  // stays naira as always. heldAs.nairaAmount below is a separate, naira concept
  // and is unaffected by this.
  currency: { type: String, enum: ['NGN', 'USD'], default: 'NGN' },
  // Set when a final charge replaced a hold (13.7): the hold's own amount, raw text
  // and time, shown greyed on Transaction detail only. Never counted on its own -
  // the hold itself was never a Transaction, so there is nothing else to exclude.
  heldAs: {
    amount:    { type: Number, default: null },
    raw:       { type: String, default: '' },
    eventTime: { type: Date, default: null },
  },
}, { timestamps: true });

// Confirmed self-transfer routes (a pair of the user's own banks). Once a user
// confirms "GTB -> Access is me moving my own money", future matches auto-classify.
const transferRouteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  routeKey: { type: String, required: true },     // direction-agnostic 'access|gtb'
}, { timestamps: true });
transferRouteSchema.index({ userId: 1, routeKey: 1 }, { unique: true });
const TransferRoute = mongoose.model('TransferRoute', transferRouteSchema);
// Indexes for the common per-user queries (date listing & statement grouping).
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, importBatch: 1 });
// Round 7 A2: spending/income by type and date (Home, Cashflow, Insights), the 'needs a category' count
// and 'cash to log' (Action Center), and pairing self-transfers by reference.
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ userId: 1, category: 1 });
transactionSchema.index({ userId: 1, reference: 1 }, { sparse: true });
transactionSchema.index({ userId: 1, clientRef: 1 }, { partialFilterExpression: { clientRef: { $gt: '' } } });
// Never store a channel ("SMS", "Email", "Share") as the bank; record it as the channel.
transactionSchema.pre('validate', function setChannel() {
  if (!this.channel) this.channel = channelFor({ source: this.source, bank: this.bank });
  if (isChannelName(this.bank)) this.bank = (BANK_REGISTRY.find((b) => b.code === this.bankCode) || {}).name || '';
});
const Transaction = mongoose.model('Transaction', transactionSchema);

// A hold the bank has not settled yet (13.7): "we reserved this much", not "this
// moved". Deliberately NOT a Transaction - keeping it in its own collection is
// what makes "a hold never counts toward any total" true by construction, instead
// of depending on every aggregation remembering to filter pending rows out.
// Resolved one of two ways: a matching final charge arrives within 7 days (its
// heldAs is copied onto that Transaction and this row is deleted - lib/holds), or
// nothing does, and the sweep in the hourly cron deletes it unseen.
const holdObservationSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount:      { type: Number, required: true },
  description: { type: String, default: '' },
  raw:         { type: String, default: '' },
  bank:        { type: String, default: '' },
  bankCode:    { type: String, default: '' },
  accountMask: { type: String, default: '' },
  eventTime:   { type: Date, required: true },
  source:      { type: String, default: 'sms' },
}, { timestamps: true });
holdObservationSchema.index({ userId: 1, eventTime: -1 });
const HoldObservation = mongoose.model('HoldObservation', holdObservationSchema);

// A distinct bank account the user has been seen transacting on (spec Addendum A,
// slice 2). Keyed by (bankCode, accountMask); created the first time a transaction
// fingerprints to a new pair, so the app can prompt "name this account" and later
// scope views/transfers per account. label empty ⇒ not yet named by the user.
const userAccountSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bankCode:    { type: String, required: true },   // registry code, e.g. 'gtbank'
  bankName:    { type: String, default: '' },      // display name at first sight
  accountMask: { type: String, default: '' },      // last 3-4 digits, e.g. '4120' ('' = added by hand without them)
  label:       { type: String, default: '' },      // user-given nickname ('' = unnamed)
  type:        { type: String, enum: ['', 'current', 'savings', 'wallet', 'card', 'other'], default: '' },
  addedByUser: { type: Boolean, default: false },  // created in Accounts, not detected from alerts
  mergedInto:  { type: mongoose.Schema.Types.ObjectId, default: null }, // merged into another account: its alerts go there
  txnCount:    { type: Number, default: 0 },
  firstSeen:   { type: Date },
  lastSeen:    { type: Date },
  hidden:      { type: Boolean, default: false },   // user dismissed the naming prompt
  active:      { type: Boolean, default: true },     // false = deactivated (hidden from switcher + 'all' views, reversible)
  deleted:     { type: Boolean, default: false },    // user deleted it; kept so later alerts and imports don't bring it back
  // Dollar card account (round 6, 13.8): its own currency. Funding it from naira is
  // an internal_transfer; spending on it is Spending in dollars. Naira totals only
  // ever include a dollar charge at the real rate the user paid for THOSE dollars -
  // never a guessed or market rate (lib/dollarAccounts.effectiveRate).
  currency:    { type: String, enum: ['NGN', 'USD'], default: 'NGN' },
}, { timestamps: true });
userAccountSchema.index({ userId: 1, bankCode: 1, accountMask: 1 }, { unique: true });
userAccountSchema.pre('validate', function noChannelBank() {
  if (isChannelName(this.bankName)) this.bankName = (BANK_REGISTRY.find((b) => b.code === this.bankCode) || {}).name || '';
});
const UserAccount = mongoose.model('UserAccount', userAccountSchema);

// People & Family ledger. Every person/business the user sends to or receives from,
// built from transfer counterparties (lib/counterparty). Aggregated stats let us show
// "who you send the most to", suggest family by shared surname, and: once the user
// labels a contact (relationship + optional category): auto-categorise their
// transfers. User-set fields (relationship/label/category) are never overwritten by
// re-aggregation. Keyed by account number when known, else normalised name.
const contactSchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  key:           { type: String, required: true },   // contactKey: 'acct:…' | 'name:…'
  name:          { type: String, default: '' },      // best-seen display name
  bank:          { type: String, default: '' },
  account:       { type: String, default: '' },      // may be masked (503****065)
  sentTotal:     { type: Number, default: 0 },       // ₦ you sent them
  sentCount:     { type: Number, default: 0 },
  receivedTotal: { type: Number, default: 0 },       // ₦ they sent you
  receivedCount: { type: Number, default: 0 },
  firstSeen:     { type: Date },
  lastSeen:      { type: Date },
  familySuggested: { type: Boolean, default: false }, // shared-surname signal (suggestion only)
  relationship:  { type: String, enum: ['family', 'friend', 'business', 'self', 'unknown'], default: 'unknown' },
  label:         { type: String, default: '' },      // user nickname
  category:      { type: String, default: '' },      // user-set: auto-apply to their transfers
}, { timestamps: true });
contactSchema.index({ userId: 1, key: 1 }, { unique: true });
const Contact = mongoose.model('Contact', contactSchema);

// Owed to me (13.6): "I lent this" on a transfer, or "Split this" on a bill. The
// lent transaction itself is marked loan_out (Debt, out of spending totals - the
// same idea as loan_in, just the other direction); this collection is only the
// running balance and who it's with.
const owedToMeSchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', required: true },
  person:        { type: String, required: true },
  contactKey:    { type: String, default: '' },
  amount:        { type: Number, required: true, min: 0 },
  repaid:        { type: Number, default: 0, min: 0 },
  status:        { type: String, enum: ['open', 'settled', 'written_off'], default: 'open' },
  lentAt:        { type: Date, required: true },
  // The synthetic Gifts/Family & Friends expense row created on "Forget it" (O3),
  // dated lentAt, so write-off is traceable and undoable the way cash-split rows are.
  writeOffTxnId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
}, { timestamps: true });
owedToMeSchema.index({ userId: 1, status: 1 });
const OwedToMe = mongoose.model('OwedToMe', owedToMeSchema);

// Learn-unknown-senders flywheel (spec Addendum A, slice 3). A sender ID the parser
// couldn't map to a bank becomes an UnknownSender (one global doc per senderKey). As
// users tag it (SenderTag), votes accumulate; once enough distinct users agree on the
// same bank it's promoted, and from then on everyone's alerts from that sender
// resolve automatically. `status`: open → promoted (learned) | dismissed (not a bank).
const unknownSenderSchema = new mongoose.Schema({
  senderKey:       { type: String, required: true, unique: true },
  sample:          { type: String, default: '' },   // one redacted example, for context
  source:          { type: String, default: 'sms' },
  count:           { type: Number, default: 0 },     // total times seen (all users)
  status:          { type: String, enum: ['open', 'promoted', 'dismissed'], default: 'open' },
  promotedBankCode: { type: String, default: '' },
  promotedBankName: { type: String, default: '' },
  lastSeen:        { type: Date },
}, { timestamps: true });
const UnknownSender = mongoose.model('UnknownSender', unknownSenderSchema);

// One user's answer to "which bank is this sender?": their own resolution AND a vote
// toward promoting the sender globally. Unique per (user, sender).
const senderTagSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderKey: { type: String, required: true },
  bankCode:  { type: String, required: true },
  bankName:  { type: String, default: '' },
}, { timestamps: true });
senderTagSchema.index({ userId: 1, senderKey: 1 }, { unique: true });
senderTagSchema.index({ senderKey: 1, bankCode: 1 });
const SenderTag = mongoose.model('SenderTag', senderTagSchema);

const budgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true },
  amount: { type: Number, required: true },
  month: { type: String, required: true },
}, { timestamps: true });
budgetSchema.index({ userId: 1, month: 1 });
const Budget = mongoose.model('Budget', budgetSchema);

// A category the user named themselves via "Other" (round 6, part B item 5), so it
// appears in every category picker afterwards - on web and mobile, not just the
// browser or phone it was typed on. The fixed lists (frontend/mobile constants)
// stay as they are; this is only the per-user additions to them.
const customCategorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:   { type: String, required: true },
  nameLower: { type: String, required: true }, // case-insensitive dedupe/lookup
  type:   { type: String, enum: ['income', 'expense'], required: true },
}, { timestamps: true });
customCategorySchema.index({ userId: 1, type: 1, nameLower: 1 }, { unique: true });
const CustomCategory = mongoose.model('CustomCategory', customCategorySchema);

// round 6, Block 3 (5.1 rules 3, 4): the 24-hour undo record a merge or delete keeps.
// lib/categoryOps.js's undoRecord() builds the plain object this schema stores;
// expiresAt is a TTL index so a row cleans itself up once the window has passed
// rather than needing its own cron job.
const categoryMergeUndoSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  op: { type: String, enum: ['merge'], required: true }, // delete is a merge into Other, same record shape
  fromId: { type: String, required: true },
  intoId: { type: String, required: true },
  transactionIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
  budgetIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
  ruleIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
  createdAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
});
categoryMergeUndoSchema.index({ userId: 1, createdAt: -1 });
categoryMergeUndoSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const CategoryMergeUndo = mongoose.model('CategoryMergeUndo', categoryMergeUndoSchema);

// round 6, Block 3 (5.3): lib/cleanName.js's "user's own rule" and "learned merchant"
// steps read from here. `userRule` is an explicit rename the user typed once, for
// this merchantKey, applied everywhere (5.3's own wording). `learnedName`/
// `confirmations` are the close-spelling-suggestion path: the same suggested name
// accepted twice in a row becomes the learned name cleanName() returns; a different
// name confirmed resets the count to 1 rather than averaging two different guesses
// together.
const merchantNameRuleSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  merchantKey: { type: String, required: true },
  userRule: { type: String, default: '' },
  learnedName: { type: String, default: '' },
  learnedLogo: { type: String, default: '' },
  confirmations: { type: Number, default: 0 },
}, { timestamps: true });
merchantNameRuleSchema.index({ userId: 1, merchantKey: 1 }, { unique: true });
const MerchantNameRule = mongoose.model('MerchantNameRule', merchantNameRuleSchema);

// cleanName()'s { userRule, learnedMerchant } input for one merchantKey, from a
// pre-fetched map (batch-loaded once per request/scan, never per-row - the same
// reason LearnedCategory/ActionAnswer are batched in actionCardInput below).
function nameRuleFor(nameRules, merchantKey) {
  if (!merchantKey) return { userRule: '', learnedMerchant: null };
  const r = nameRules.get(merchantKey);
  if (!r) return { userRule: '', learnedMerchant: null };
  return {
    userRule: r.userRule || '',
    learnedMerchant: r.learnedName && r.confirmations >= 2
      ? { name: r.learnedName, confirmations: r.confirmations, logo: r.learnedLogo || null }
      : null,
  };
}
async function loadNameRules(userId) {
  const rows = await MerchantNameRule.find({ userId }).lean();
  return new Map(rows.map((r) => [r.merchantKey, r]));
}

// Fire-and-forget: remember a category the moment it's used anywhere a transaction
// or budget is written (manual add, detail edit, review, budget, Ask - item 5),
// not only the one "+ Other" dialog. A client's own base list (frontend/mobile
// constants) always wins the dedupe on its side, so remembering a built-in name
// here too (e.g. "Food") is harmless - every client filters it back out before
// it ever shows as a "custom" chip.
const PLACEHOLDER_CATEGORY = /^other(\s+income)?$/i;
function rememberCategory(userId, category, type) {
  const name = String(category || '').trim().slice(0, 40);
  if (!name || PLACEHOLDER_CATEGORY.test(name)) return;
  const nameLower = name.toLowerCase();
  CustomCategory.findOneAndUpdate(
    { userId, type, nameLower },
    { $setOnInsert: { userId, type, nameLower, name } },
    { upsert: true },
  ).catch((e) => console.error('[remember-category]', e.message));
}

const goalSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:     { type: String, required: true },
  target:   { type: Number, required: true, min: 0 },
  current:  { type: Number, default: 0, min: 0 },
  deadline: { type: Date, required: true },
  category: { type: String, default: 'General' },
  notifiedMilestone: { type: Number, default: 0 }, // last 25/50/75/100% a nudge was sent for
  createdAt: { type: Date, default: Date.now }
});
const Goal = mongoose.model('Goal', goalSchema);

// Every nudge sent, which line it used, and whether it was opened (the weekly report).
const nudgeLogSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  trigger:   { type: String, required: true },
  category:  { type: String, default: '' },
  variantId: { type: String, required: true },
  key:       { type: String, required: true }, // the occasion, so it is never sent twice
  sentAt:    { type: Date, required: true },
  openedAt:  { type: Date, default: null },
});
nudgeLogSchema.index({ userId: 1, sentAt: -1 });
nudgeLogSchema.index({ sentAt: -1 });
const NudgeLog = mongoose.model('NudgeLog', nudgeLogSchema);

// Transactions that arrived on their own and are waiting for their "added" notice.
const pendingTxnNoticeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  description: { type: String, default: '' },
  amount: { type: Number, default: 0 },
  type: { type: String, default: 'expense' },
  category: { type: String, default: '' },
  needsLook: { type: Boolean, default: false },
  source: { type: String, default: '' },
  addedAt: { type: Date, default: Date.now, expires: 3 * 86400 },   // an unsent notice older than 3 days is dropped
});
const PendingTxnNotice = mongoose.model('PendingTxnNotice', pendingTxnNoticeSchema);

// Admin edits to the nudge copy (by variant id), applied over data/nudge-copy.json.
const nudgeCopySchema = new mongoose.Schema({
  trigger:    { type: String, required: true },
  variantId:  { type: String, required: true },
  text:       { type: String, required: true },
  withAmount: { type: String, default: '' },
  complete:   { type: Boolean, default: false },
  active:     { type: Boolean, default: true },
}, { timestamps: true });
nudgeCopySchema.index({ trigger: 1, variantId: 1 }, { unique: true });
const NudgeCopy = mongoose.model('NudgeCopy', nudgeCopySchema);


// Learn-from-correction categorization: maps a per-user merchant "key" (a distilled
// signature of a transaction description) to the category the user assigned. Future
// imports look these up first, so categorization improves the more the app is used.
const learnedCategorySchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  key:      { type: String, required: true },
  category: { type: String, required: true },
  updatedAt:{ type: Date, default: Date.now },
});
learnedCategorySchema.index({ userId: 1, key: 1 }, { unique: true });
const LearnedCategory = mongoose.model('LearnedCategory', learnedCategorySchema);

// Global consensus categorizer - a free, self-improving classifier trained on the
// whole userbase's corrections. For each anonymised merchant `key` we tally which
// category people assign it (no amounts, no names, no userIds). New users then get
// accurate categories from the collective. Runs entirely on our own DB - no LLM,
// no per-call cost.
const globalCategorySchema = new mongoose.Schema({
  key:      { type: String, required: true, unique: true },
  counts:   { type: mongoose.Schema.Types.Mixed, default: {} }, // { <catSlug>: votes }
  total:    { type: Number, default: 0 },
  updatedAt:{ type: Date, default: Date.now },
  // Admin review (Round 3, 3.3): a rule only applies to everyone once approved.
  status:           { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  approvedCategory: { type: String, default: '' },
  rejectedCategory: { type: String, default: '' },
  reviewedBy:       { type: String, default: '' },
  reviewedAt:       { type: Date },
});
const GlobalCategory = mongoose.model('GlobalCategory', globalCategorySchema);

// Parse-correction log: every review through the import gate (accepted OR edited)
// is a labelled training example: the raw source text, what we parsed, and what
// the user finalised it to. This is the proprietary dataset that later trains a
// real categoriser. Written fire-and-forget; never blocks a save. Deleted with the
// user's account; skipped entirely for users who set trainingOptOut.
const parseCorrectionSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  createdAt:{ type: Date, default: Date.now },
  // input
  rawText:  { type: String, default: '' },   // exact source string, unmodified
  source:   { type: String, enum: ['sms', 'email', 'statement_pdf', 'statement_csv', 'mono', 'voice', 'manual'], default: 'sms' },
  bankCode: { type: String, default: '' },
  fileFormatHint: { type: String, default: '' },
  // what we parsed
  parsedAmount:       { type: Number, default: null },
  parsedDirection:    { type: String, enum: ['debit', 'credit', null], default: null },
  parsedDate:         { type: Date, default: null },
  parsedCounterparty: { type: String, default: null },
  parsedCategory:     { type: String, default: null },
  parserVersion:      { type: String, default: '' },
  parserPath:         { type: String, enum: ['deterministic', 'llm_fallback', 'none'], default: 'none' },
  confidenceScore:    { type: Number, default: null },
  // what the user finalised it to
  finalAmount:        { type: Number },
  finalDirection:     { type: String, enum: ['debit', 'credit'] },
  finalDate:          { type: Date },
  finalCounterparty:  { type: String, default: '' },
  finalCategory:      { type: String, default: '' },
  wasCorrected:       { type: Boolean, default: false },
  correctedFields:    { type: [String], default: [] },
  userAction:         { type: String, enum: ['accepted', 'edited', 'rejected'], default: 'accepted' },
  // context
  timeToReviewMs:     { type: Number, default: null },
});
const ParseCorrection = mongoose.model('ParseCorrection', parseCorrectionSchema);

// NDPC/NDPR (round 5, 14): what and when. One row per change, not one row per
// user, so "Download my data" and a future "Privacy and data" screen can show
// the whole trail, not just the latest state. Deleted with the account.
const consentSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type:      { type: String, enum: compliance.CONSENT_TYPES, required: true },
  action:    { type: String, enum: ['granted', 'revoked'], required: true },
  version:   { type: String, default: compliance.POLICY_VERSION },
  source:    { type: String, default: 'api' }, // 'web' | 'android' | 'ios' | 'api'
  createdAt: { type: Date, default: Date.now },
});
consentSchema.index({ userId: 1, createdAt: -1 });
const Consent = mongoose.model('Consent', consentSchema);
const recordConsent = (userId, type, action, extra = {}) => {
  if (!compliance.isConsentType(type)) return;
  Consent.create({ userId, type, action, ...extra }).catch((e) => console.error('[consent]', e.message));
};

// Privacy policy 4.3 promises "records of security events such as sign-ins,
// password resets and sign out of all devices requests". One row per event;
// matches the policy's "security logs ... generally not more than 12 months".
const securityEventSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type:      { type: String, enum: compliance.SECURITY_EVENT_TYPES, required: true },
  ip:        { type: String, default: '' },
  createdAt: { type: Date, default: Date.now, expires: 365 * 86400 },
});
const SecurityEvent = mongoose.model('SecurityEvent', securityEventSchema);
const logSecurityEvent = (userId, type, req) => {
  if (!compliance.isSecurityEventType(type)) return;
  SecurityEvent.create({ userId, type, ip: (req && (req.ip || req.get?.('x-forwarded-for'))) || '' }).catch((e) => console.error('[security-event]', e.message));
};

// "Staff/admin access to user data logged" (14): every superadmin-gated
// request, who made it and which account (if any) it named. Not a security
// log of the user's own activity, so it gets its own retention (also 12
// months, the same ceiling the policy sets for security logs).
const adminAccessLogSchema = new mongoose.Schema({
  adminId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  adminEmail: { type: String, default: '' },
  method:     { type: String, default: '' },
  path:       { type: String, default: '' },
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  createdAt:  { type: Date, default: Date.now, expires: 365 * 86400 },
});
const AdminAccessLog = mongoose.model('AdminAccessLog', adminAccessLogSchema);

// One row per user per Lagos day they used the app: the history behind the active-user
// and retention metrics (lastActiveAt alone only knows the latest visit). No content,
// just the day; rows expire after about 13 months.
const activityDaySchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  day:       { type: String, required: true }, // 'YYYY-MM-DD', Lagos
  createdAt: { type: Date, default: Date.now, expires: 400 * 86400 },
});
activityDaySchema.index({ userId: 1, day: 1 }, { unique: true });
activityDaySchema.index({ day: 1 });
const ActivityDay = mongoose.model('ActivityDay', activityDaySchema);

// ── XP ledger (level and XP engine) ──
// One row per thing that earned XP, keyed per user so the same action never pays twice
// (unique index on userId + key). Lives on the server so XP follows the account, not the
// phone. source 'backfill' rows are history the server could prove when the engine
// arrived; they sit outside the daily cap. A row with xp 0 is a capped award: it is kept
// so the action cannot be paid later. Never expires: it is the account's record.
const xpEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  key:    { type: String, required: true },
  action: { type: String, required: true },
  xp:     { type: Number, required: true, min: 0 },
  day:    { type: String, required: true }, // 'YYYY-MM-DD', Lagos
  source: { type: String, enum: ['live', 'backfill'], default: 'live' },
  at:     { type: Date, default: Date.now },
});
xpEventSchema.index({ userId: 1, key: 1 }, { unique: true });
xpEventSchema.index({ userId: 1, day: 1 });
const XpEvent = mongoose.model('XpEvent', xpEventSchema);

const xpTotals = async (userId) => {
  const uid = new mongoose.Types.ObjectId(String(userId));
  const today = metrics.lagosDay(new Date());
  const [all, live] = await Promise.all([
    XpEvent.aggregate([{ $match: { userId: uid } }, { $group: { _id: null, n: { $sum: '$xp' } } }]),
    XpEvent.aggregate([{ $match: { userId: uid, day: today, source: 'live' } }, { $group: { _id: null, n: { $sum: '$xp' } } }]),
  ]);
  return { total: all[0]?.n || 0, today: live[0]?.n || 0 };
};

// Award XP for something the server just recorded. Never throws and never blocks the
// action it follows: a failure here must not undo a goal or a card answer.
async function awardXp(userId, action, key) {
  try {
    // Check the ledger first; the unique index on (userId, key) is the backstop for two
    // requests landing at once.
    if (key && await XpEvent.exists({ userId, key })) return null;
    const { today } = await xpTotals(userId);
    const entry = xp.decide(new Set(), today, action, key);
    if (!entry) return null;
    await XpEvent.create({ userId, key: entry.key, action: entry.action, xp: entry.xp, day: metrics.lagosDay(new Date()), source: 'live' });
    return entry;
  } catch (e) {
    if (e && e.code === 11000) return null; // already paid for this exact thing
    console.error('[xp]', e.message);
    return null;
  }
}
const CLIENTS = new Set(['web', 'android-beta', 'android-play', 'ios']);
const clientOf = (req) => { const c = String(req.get('x-client') || '').toLowerCase(); return CLIENTS.has(c) ? c : ''; };

// Reconciliation outcome per statement import (spec A5/A7). Powers the accuracy
// dashboard's "% of imports that reconcile": the single best measure of parser
// health, tracked per bank. One row per upload that produced transactions.
const reconLogSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  bank:       { type: String, default: '' },
  source:     { type: String, default: 'statement' }, // statement_pdf | statement_csv | statement
  checked:    { type: Boolean, default: false },       // did we have balances to verify?
  ok:         { type: Boolean, default: null },         // balanced (only when checked)
  difference: { type: Number, default: null },
  rows:       { type: Number, default: 0 },
  uncertain:  { type: Number, default: 0 },             // rows flagged low/medium confidence (A6)
  createdAt:  { type: Date, default: Date.now, index: true },
});
const ReconLog = mongoose.model('ReconLog', reconLogSchema);

// Money Wrapped for someone who has not signed up (Round 17 Part D). Everything about this record is
// temporary on purpose: `createdAt` carries a 24 hour expiry, so MongoDB itself removes the whole
// document, statements and all, whether or not any job of ours runs. The person can also delete it
// at once from any screen. Nothing here is ever used for marketing, and the logs record counts only.
const wrappedSessionSchema = new mongoose.Schema({
  key:       { type: String, required: true, unique: true, index: true },  // 32 random hex, the only way in
  createdAt: { type: Date, default: Date.now, expires: 24 * 3600 },
  consent:   {
    age18:      { type: Boolean, default: false },
    processing: { type: Boolean, default: false },
    at:         { type: Date },
  },
  roast:   { type: Boolean, default: false },
  year:    { type: Number, required: true },
  rows:    { type: Array, default: [] },        // parsed transactions, never written to a user account
  answers: { type: Object, default: {} },       // the few questions, all skippable
  counts:  { statements: { type: Number, default: 0 }, rows: { type: Number, default: 0 } },
});
const WrappedSession = mongoose.model('WrappedSession', wrappedSessionSchema);


// Only real merchant/spend categories feed the SHARED pool. Person-to-person
// categories (Transfer, Savings, Family & Friends), income, and the catch-alls are
// excluded - a transfer key can be someone's name, which must never be shared. A
// vote threshold on top of this means a one-off personal key can't reach consensus.
// round 6, Block 3: derived from constants/categories.js, the one catalogue, instead
// of typed out a second time here - same membership, confirmed by categories.test.js.
const categoryCatalogue = require('./constants/categories');
const { displayNameFor } = categoryCatalogue;
const GLOBAL_ELIGIBLE_CATEGORIES = new Set(categoryCatalogue.GLOBAL_ELIGIBLE);
const globalEligible = (c) => GLOBAL_ELIGIBLE_CATEGORIES.has(c);
// Category names hold spaces/&//, which are awkward as Mongo field keys - slug them.
const catSlug = (c) => c.replace(/[^a-z0-9]+/gi, '_');
const SLUG_TO_CAT = new Map([...GLOBAL_ELIGIBLE_CATEGORIES].map((c) => [catSlug(c), c]));
// Consensus is only trusted with enough independent votes AND a clear majority.
const GLOBAL_MIN_VOTES = 5; // different users, then an admin approves it (Admin, Learning)
const GLOBAL_MIN_SHARE = 0.6;

// Support tickets submitted from the Support/FAQ page; superadmins review them.
// `source` covers the one-ticket-inbox goal (round9 B3): 'form' tickets are
// created by the route below; 'email' and 'whatsapp' ones are logged into the
// same inbox by an admin from those channels. `diagnostics` is only ever
// attached with the user's consent (never transactions or message content).
const supportTicketSchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  name:    { type: String, default: '' },
  email:   { type: String, default: '' },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status:  { type: String, enum: ['open', 'resolved'], default: 'open' },
  topic:   { type: String, default: '' },  // e.g. 'email-forwarding', 'statements', 'billing'
  source:  { type: String, enum: ['form', 'email', 'whatsapp'], default: 'form' },
  // Where "Report a problem" was tapped from (round6 Block 9): the item's own IDs and
  // its source's status, never the raw alert/SMS text unless the user ticks rawTextIncluded.
  context: {
    screen:          { type: String, default: '' }, // 'transaction' | 'action_center' | 'source_row'
    transactionId:   { type: String, default: '' },
    sourceLabel:     { type: String, default: '' },  // e.g. 'GTBank', 'OPay notifications'
    sourceStatus:    { type: String, default: '' },  // what the status line said at the time
    rawTextIncluded: { type: Boolean, default: false },
  },
  diagnostics: {
    consent:      { type: Boolean, default: false },
    appVersion:   { type: String, default: '' },
    platform:     { type: String, default: '' },
    phoneModel:   { type: String, default: '' },
    osVersion:    { type: String, default: '' },
    setupCheck:   { type: mongoose.Schema.Types.Mixed, default: null },
    recentLogs:   { type: [String], default: [] },
  },
}, { timestamps: true });
supportTicketSchema.index({ topic: 1, createdAt: -1 });
const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);

// Generic analytics events for the Help Centre and support (round9 B4). userId is
// null for anonymous automonie.com/help traffic. Kept to a fixed event-name allow
// list (ALLOWED_ANALYTICS_EVENTS below) so this can't become a free-form sink.
const analyticsEventSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  name:       { type: String, required: true },
  properties: { type: mongoose.Schema.Types.Mixed, default: {} },
  platform:   { type: String, default: '' }, // 'web' | 'mobile' | 'site'
}, { timestamps: true });
analyticsEventSchema.index({ name: 1, createdAt: -1 });
const AnalyticsEvent = mongoose.model('AnalyticsEvent', analyticsEventSchema);

const ALLOWED_ANALYTICS_EVENTS = new Set([
  'help_opened', 'help_article_viewed', 'help_article_helpful', 'help_search_no_result', 'support_contacted',
]);
const trackEvent = (name, { userId = null, properties = {}, platform = '' } = {}) => {
  if (!ALLOWED_ANALYTICS_EVENTS.has(name)) return;
  AnalyticsEvent.create({ userId, name, properties, platform }).catch((e) => console.error('[trackEvent]', e.message));
};

// Per-article "Did this help?" tallies, keyed by the article slug (stable across
// the local-JSON / Sanity sources since both use the same slug).
const helpArticleStatSchema = new mongoose.Schema({
  slug:       { type: String, required: true, unique: true },
  views:      { type: Number, default: 0 },
  helpfulYes: { type: Number, default: 0 },
  helpfulNo:  { type: Number, default: 0 },
}, { timestamps: true });
const HelpArticleStat = mongoose.model('HelpArticleStat', helpArticleStatSchema);

// In-app notifications (app alerts).
const notificationSchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:    { type: String, default: 'info' }, // 'info' | 'success' | 'ticket'
  title:   { type: String, required: true },
  message: { type: String, default: '' },
  link:    { type: String, default: '' },       // where tapping the item navigates (a real in-app route)
  dedupeKey: { type: String, default: '' },     // idempotency key (e.g. reminder:statement:2026-09); NOT a nav target
  read:    { type: Boolean, default: false },
  // Round 14 Part D (the notification centre). section: which filter it sits under (todo, insights, news; empty
  // = All only). actionLabel + link: the button and where it goes. ref: the thing it is about (a subscription id),
  // so answering that thing elsewhere can settle this entry. doneAt: answered elsewhere; never unread again.
  section:     { type: String, default: '' },
  actionLabel: { type: String, default: '' },
  ref:         { type: String, default: '' },
  doneAt:      { type: Date, default: null },
}, { timestamps: true });
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, ref: 1 });
const Notification = mongoose.model('Notification', notificationSchema);

const createNotification = async (userId, { type = 'info', title, message = '', link = '', dedupeKey = '', section = '', actionLabel = '', ref = '' }) => {
  try { await Notification.create({ userId, type, title, message, link, dedupeKey, section, actionLabel, ref }); }
  catch (e) { console.error('[createNotification]', e.message); }
};
// One row per dedupeKey per person, even when two paths (the push job and the centre opening) both want it.
const upsertNotification = async (userId, fields) => {
  try {
    await Notification.updateOne({ userId, dedupeKey: fields.dedupeKey }, { $setOnInsert: { read: false, ...fields } }, { upsert: true });
  } catch (e) { console.error('[upsertNotification]', e.message); }
};
// A thing a notification asked about was answered somewhere else: settle its entries so the bell stops counting them.
const settleNotifications = (userId, ref) => Notification.updateMany(
  { userId, ref: String(ref), doneAt: null }, { $set: { read: true, doneAt: new Date() } },
).catch((e) => console.error('[settleNotifications]', e.message));

// round 9 part A3: an in-app notice (the persisted "log that it arrived") plus a push
// the moment a forwarding confirmation/notice email lands. Fire-and-forget by design -
// never blocks mail ingestion, and this never acts on the user's behalf.
function notifyForwardingEvent(userId, { title, message, pushBody, dedupeKey, data }) {
  createNotification(userId, { type: 'info', title, message, dedupeKey }).catch(() => {});
  User.findById(userId).select('pushTokens').lean().then((u) => {
    if (u?.pushTokens?.length) sendExpoPush(u.pushTokens, { title, body: pushBody || message, data: data || {} }).catch(() => {});
  }).catch(() => {});
}

// In-app / beta feedback. Any signed-in user can send it; beta testers are nudged to.
// Superadmin reads it in the admin feedback inbox.
const feedbackSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  email:      { type: String, default: '' },
  name:       { type: String, default: '' },
  kind:       { type: String, enum: ['bug', 'idea', 'praise', 'other'], default: 'other' },
  message:    { type: String, required: true },
  platform:   { type: String, default: '' },   // 'web' | 'mobile'
  appVersion: { type: String, default: '' },
  betaTester: { type: Boolean, default: false },
  handled:    { type: Boolean, default: false }, // admin can mark as dealt with
}, { timestamps: true });
feedbackSchema.index({ userId: 1, createdAt: -1 });
const Feedback = mongoose.model('Feedback', feedbackSchema);

// Site-wide dismissible banner. A new doc is created each time it's set (so editing
// re-shows it to everyone); GET returns the latest active one. Per-user dismissal is
// tracked client-side by banner _id.
const globalBannerSchema = new mongoose.Schema({
  message:  { type: String, default: '' },
  type:     { type: String, default: 'info' }, // 'info' | 'warning' | 'success'
  link:     { type: String, default: '' },
  linkText: { type: String, default: '' },
  active:   { type: Boolean, default: false },
  createdBy:{ type: String, default: '' },
}, { timestamps: true });
const GlobalBanner = mongoose.model('GlobalBanner', globalBannerSchema);

// ── Announcements (Round 10 Part D) ────────────────────────────────────────────
// One in-app card at a time under the Home hero, optionally a full-screen notice
// (outage, security, must update only) and an email. Never a push. See lib/announcements.
const announcementSchema = new mongoose.Schema({
  title:       { type: String, required: true, maxlength: 60 },
  body:        { type: String, default: '', maxlength: 240 },       // the card message
  emailBody:   { type: String, default: '', maxlength: 5000 },      // longer email text (falls back to body)
  buttonLabel: { type: String, default: '', maxlength: 30 },
  buttonLink:  { type: String, default: '', maxlength: 300 },
  kind:        { type: String, enum: announcementsLib.KINDS, required: true },
  channels:    { type: [String], default: ['card'] },
  audience:    { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  startsAt:    { type: Date, default: null },
  endsAt:      { type: Date, default: null },
  status:      { type: String, enum: announcementsLib.STATUSES, default: 'draft' },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdByEmail: { type: String, default: '' },
  approvedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  approvedAt:  { type: Date, default: null },
  testedAt:    { type: Date, default: null },     // "Send me a test" done for this exact content
  shareable:   { type: Boolean, default: false },  // may be shown on a share card: copy check bans naira amounts
  legacyKey:   { type: String, default: '', index: true }, // set when migrated from the old PIXLCO card or banner
  // Email delivery: resumable, so a daily cap never loses people.
  emailDone:      { type: Boolean, default: false },
  emailLockUntil: { type: Date, default: null },
  endedAt:     { type: Date, default: null },
}, { timestamps: true });
announcementSchema.index({ status: 1, endsAt: 1 });
const Announcement = mongoose.model('Announcement', announcementSchema);

// What one user did with one announcement. Powers dismissed-never-returns,
// full-screen-shows-once and the stats.
const announcementStateSchema = new mongoose.Schema({
  userId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  announcementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Announcement', required: true },
  delivered:      { type: Boolean, default: true },
  seen:           { type: Boolean, default: false },
  tapped:         { type: Boolean, default: false },
  dismissed:      { type: Boolean, default: false },
  fullscreenShown:{ type: Boolean, default: false },
  emailedAt:      { type: Date, default: null },
}, { timestamps: true });
announcementStateSchema.index({ userId: 1, announcementId: 1 }, { unique: true });
announcementStateSchema.index({ announcementId: 1 });
const AnnouncementState = mongoose.model('AnnouncementState', announcementStateSchema);

// ── Feature flags, loader tips and the admin audit log (Round 13 Part F) ───────
const featureFlagSchema = new mongoose.Schema({
  name:    { type: String, required: true, unique: true },
  mode:    { type: String, enum: featureFlags.MODES, default: 'on' },
  percent: { type: Number, default: 100, min: 0, max: 100 },
  updatedBy: { type: String, default: '' },
}, { timestamps: true });
const FeatureFlag = mongoose.model('FeatureFlag', featureFlagSchema);

// The loader's money tips, when the team has edited them. No row means the phone uses its built-in list.
const loaderTipsSchema = new mongoose.Schema({
  key:  { type: String, default: 'main', unique: true },
  tips: { type: [{ _id: false, id: String, text: String, active: { type: Boolean, default: true } }], default: [] },
}, { timestamps: true });
const LoaderTips = mongoose.model('LoaderTips', loaderTipsSchema);

// Savings and investment apps (Round 13 Part H). The team's edited list; no row means the starting
// list in data/savingsApps.json. Balances a user typed by hand are kept apart, labelled
// "You entered", and are never added to or compared with "Put in".
const savingsAppsSchema = new mongoose.Schema({
  key:  { type: String, default: 'main', unique: true },
  apps: { type: mongoose.Schema.Types.Mixed, default: [] },
  updatedBy: { type: String, default: '' },
}, { timestamps: true });
const SavingsAppsConfig = mongoose.model('SavingsAppsConfig', savingsAppsSchema);
const savingsEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  appId:  { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  enteredAt: { type: Date, default: Date.now },
}, { timestamps: true });
savingsEntrySchema.index({ userId: 1, appId: 1 }, { unique: true });
const SavingsEntry = mongoose.model('SavingsEntry', savingsEntrySchema);
// The classifier reads the list synchronously, so the saved list is loaded at start and re-read
// every minute, and straight after an admin saves.
async function refreshSavingsApps() {
  try {
    const row = await SavingsAppsConfig.findOne({ key: 'main' }).lean();
    const r = row && Array.isArray(row.apps) && row.apps.length ? savingsAppsLib.sanitizeApps(row.apps) : null;
    savingsAppsLib.setOverride(r && r.ok ? r.apps : null);
  } catch (e) { /* keep whatever list is loaded */ }
}
setInterval(refreshSavingsApps, 60000).unref();

// Append-only, hash chained (lib/auditLog). Nothing in the app edits or deletes a row, and the
// model refuses update and delete in code. See the honest limit in lib/auditLog.js.
const adminAuditSchema = new mongoose.Schema({
  at:         { type: Date, required: true },
  actorId:    { type: mongoose.Schema.Types.ObjectId, required: true },
  actorEmail: { type: String, default: '' },
  action:     { type: String, required: true },
  target:     { type: String, default: '' },
  summary:    { type: String, default: '' },
  detail:     { type: String, default: '' },    // JSON text of the before and after, small
  prevHash:   { type: String, default: '' },
  hash:       { type: String, required: true },
}, { timestamps: false });
adminAuditSchema.index({ at: 1 });
const refuseChange = function () { throw new Error('The audit log is append-only.'); };
['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndDelete', 'findOneAndReplace', 'deleteOne', 'deleteMany', 'replaceOne']
  .forEach((op) => adminAuditSchema.pre(op, refuseChange));
adminAuditSchema.pre('save', function () { if (!this.isNew) throw new Error('The audit log is append-only.'); });
const AdminAudit = mongoose.model('AdminAudit', adminAuditSchema);

let auditQueue = Promise.resolve();
// Writes one entry. Queued in-process so the chain cannot fork on this server.
function auditWrite(req, action, target, summary, detail) {
  const run = async () => {
    const last = await AdminAudit.findOne().sort({ at: -1, _id: -1 }).lean();
    const entry = { at: new Date(), actorId: req.user._id, actorEmail: req.user.email || '', action, target: String(target || ''),
      summary: String(summary || '').slice(0, 300), detail: detail ? JSON.stringify(detail).slice(0, 4000) : '' };
    const prevHash = last ? last.hash : '';
    await AdminAudit.create({ ...entry, prevHash, hash: auditLogLib.hashEntry(prevHash, { ...entry, detail: entry.detail || null }) });
  };
  auditQueue = auditQueue.then(run, run);
  return auditQueue.catch((e) => console.error('[admin-audit]', e.message));
}

let flagCache = { at: 0, rows: {} };
async function flagRows() {
  if (Date.now() - flagCache.at < 30000) return flagCache.rows;
  try {
    const rows = await FeatureFlag.find().lean();
    flagCache = { at: Date.now(), rows: Object.fromEntries(rows.map((r) => [r.name, r])) };
  } catch (e) { /* keep the last good copy; unset flags are on */ }
  return flagCache.rows;
}
// Is this flag on for this user? Server-side parts use this; the phone reads /api/features.
async function flagOn(name, userId) { return featureFlags.isOn(name, (await flagRows())[name], userId); }

// Activity log - a durable history of milestone actions in the app (goal
// reached, goal created, Pro subscribed...), distinct from the
// bank/transaction ledger. Surfaced on the History screen.
const activitySchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:    { type: String, required: true }, // 'goal_reached','goal_created','goal_withdrawn','pro_subscribed'
  title:   { type: String, required: true },
  message: { type: String, default: '' },
  amount:  { type: Number, default: 0 },
}, { timestamps: true });
activitySchema.index({ userId: 1, createdAt: -1 });
const Activity = mongoose.model('Activity', activitySchema);

const logActivity = async (userId, { type, title, message = '', amount = 0 }) => {
  try { await Activity.create({ userId, type, title, message, amount }); }
  catch (e) { console.error('[logActivity]', e.message); }
};

// Pre-launch waitlist - captured from the marketing site. Public, no auth.
const waitlistSchema = new mongoose.Schema({
  email:  { type: String, required: true, unique: true, lowercase: true, trim: true },
  name:   { type: String, default: '' },
  phone:  { type: String, default: '' },   // WhatsApp number, for the community group
  source: { type: String, default: 'website' },
  // Newsletter: one-click unsubscribe (compliance). Token minted lazily at send time.
  unsubscribed: { type: Boolean, default: false },
  unsubToken:   { type: String, default: '' },
  newsletter:   { type: Boolean, default: false }, // subscribed through the newsletter form
  // When each welcome email was sent; set once, so signing up twice never sends twice.
  welcomeWaitlistAt:   { type: Date, default: null },
  welcomeNewsletterAt: { type: Date, default: null },
}, { timestamps: true });
const Waitlist = mongoose.model('Waitlist', waitlistSchema);

// A sent newsletter, kept for history/audit. We never store recipient emails here,
// only counts: the audience is always the current waitlist at send time.
const newsletterSchema = new mongoose.Schema({
  subject:   { type: String, required: true },
  html:      { type: String, default: '' },
  sent:      { type: Number, default: 0 },
  failed:    { type: Number, default: 0 },
  audience:  { type: Number, default: 0 },
  sentBy:    { type: String, default: '' },
}, { timestamps: true });
const Newsletter = mongoose.model('Newsletter', newsletterSchema);

// Images uploaded for a newsletter, served from a public URL so email clients can load
// them. Kept small; stored in the DB to avoid needing an external host.
const newsletterAssetSchema = new mongoose.Schema({
  data:        { type: Buffer, required: true },
  contentType: { type: String, required: true },
  createdBy:   { type: String, default: '' },
}, { timestamps: true });
const NewsletterAsset = mongoose.model('NewsletterAsset', newsletterAssetSchema);

// Recap release control - a single global doc. Each window is 'auto' (client's
// schedule rule decides), 'on' (force-dropped to everyone, Spotify-style) or
// 'off' (held). Lets an admin drop the yearly Wrapped exactly when they want.
const recapReleaseSchema = new mongoose.Schema({
  scope: { type: String, default: 'global', unique: true },
  day:   { type: String, enum: ['auto', 'on', 'off'], default: 'auto' },
  week:  { type: String, enum: ['auto', 'on', 'off'], default: 'auto' },
  month: { type: String, enum: ['auto', 'on', 'off'], default: 'auto' },
  year:  { type: String, enum: ['auto', 'on', 'off'], default: 'auto' },
}, { timestamps: true });
const RecapRelease = mongoose.model('RecapRelease', recapReleaseSchema);
async function getRecapRelease() {
  let r = await RecapRelease.findOne({ scope: 'global' });
  if (!r) r = await RecapRelease.create({ scope: 'global' });
  return r;
}

// After spending changes, raise an in-app notification when a category crosses
// 80% ("near") or 100% ("over") of its monthly budget. De-duplicated per
// category+month+threshold (via the notification link) so it fires once, not on
// every transaction.
const checkBudgetAlert = async (userId, category, monthStr) => {
  try {
    if (!category || !/^\d{4}-\d{2}$/.test(monthStr || '')) return;
    const budget = await Budget.findOne({ userId, category, month: monthStr });
    if (!budget || budget.amount <= 0) return;
    const start = new Date(`${monthStr}-01T00:00:00.000Z`);
    const end = new Date(start); end.setUTCMonth(end.getUTCMonth() + 1);
    const agg = await Transaction.aggregate([
      { $match: { userId: budget.userId, type: 'expense', category, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, spent: { $sum: { $abs: '$amount' } } } },
    ]);
    const spent = agg[0]?.spent || 0;
    const pct = spent / budget.amount;
    const threshold = pct >= 1 ? 'over' : pct >= 0.8 ? 'near' : null;
    if (!threshold) return;
    const link = `/budget?c=${encodeURIComponent(category)}&m=${monthStr}&t=${threshold}`;
    if (await Notification.findOne({ userId, link })) return; // already alerted
    const pctRound = Math.round(pct * 100);
    const title = threshold === 'over' ? `Over budget: ${category}` : `Budget alert: ${category}`;
    const message = `You've used ${pctRound}% of your ${category} budget for ${monthStr}.`;
    // In-app only. The push for this goes through the nudge engine (budget_80 /
    // budget_over), which applies the daily limits, quiet hours and the user's settings.
    await createNotification(userId, { type: 'info', title, message, link });
  } catch (e) { console.error('[checkBudgetAlert]', e.message); }
};

const recurringBillSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  dueDate: { type: Number, required: true },
  frequency: { type: String, enum: ['monthly', 'yearly'], default: 'monthly' },
  category: { type: String, default: 'Bills' },
  nextDue: { type: Date, required: true },
  status: { type: String, enum: ['active', 'paused'], default: 'active' },
  createdAt: { type: Date, default: Date.now }
});
const RecurringBill = mongoose.model('RecurringBill', recurringBillSchema);

const subscriptionSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:      { type: String, required: true },
  cost:      { type: Number, required: true, min: 0 },
  frequency: { type: String, enum: ['monthly', 'yearly'], default: 'monthly' },
  category:  { type: String, default: 'Entertainment' },
  // 'cancelling' = the user started the assisted cancel flow; we watch the ledger to
  // confirm the charge actually stops (C1). cancelRequestedAt is the verification
  // baseline: any matching charge dated after it means the cancellation didn't take.
  // 'stopped' = we noticed it: two missed cycles in a row with no new charge, so we
  // moved it ourselves (13.12/section 12 edge cases). 'cancelled' is the user's own
  // "I cancelled this" / assisted-cancel confirmation. Both read-only going forward
  // except that either can go back to 'active' if a charge resumes.
  status:    { type: String, enum: ['active', 'cancelling', 'cancelled', 'stopped'], default: 'active' },
  cancelRequestedAt: { type: Date },
  nextPayment: { type: Date },
  // Auto-linking: when a transaction is recognised as a subscription (import, email,
  // SMS, or manual recategorise) we upsert a Subscription keyed by sourceKey so it
  // shows on the Subscriptions page immediately. autoDetected ones are kept current
  // from the ledger; a user edit takes over.
  sourceKey:    { type: String, default: '' },
  autoDetected: { type: Boolean, default: false },
  lastCharge:   { type: Date },
  // Renewal reminders: the day of the month it bills (inferred from the last charge
  // when tracked from a detection, or set by the user), and how many days ahead to
  // nudge. No money moves: this only powers a "renews soon" notification.
  renewalDay:       { type: Number, min: 1, max: 31 },
  remindDaysBefore: { type: Number, default: 3, min: 0, max: 30 },
  // "Renews tomorrow" switch (6.1/12's alert table). null = use the computed
  // default (on for yearly or NGN 5,000+); an explicit true/false is the user's
  // own choice from "Remind me before it renews" on the detail screen.
  remindRenewal:    { type: Boolean, default: null },
  // Round 14 Part D: when the person last chose "Keep it", so a renewal entry in the notification centre can see it was answered.
  keptAt:           { type: Date, default: null },
  // Auto-detected from a charge we couldn't name (e.g. 'N FLX' we don't know): the
  // user is asked what it is. Cleared once they rename it.
  needsName: { type: Boolean, default: false },
  // Short charge history (last 8), newest first, so GET /api/subscriptions can work
  // out "Price up", "Charged twice" and renewal badges without re-scanning every
  // transaction. A charge that matches an earlier one's amount within 3 days and has
  // a matching reversal in between replaces that entry instead of adding a new one
  // (a failed-then-retried charge is one charge, not two - section 12 edge cases).
  recentCharges: {
    type: [{ amount: Number, date: Date, description: String }],
    default: [],
  },
  // 13.3: a recurring charge to a person/business that isn't a subscription (rent,
  // school fees, ajo, family support) rides in this same collection (storage reuse,
  // not a second catalogue), but is kept out of GET /api/subscriptions and the
  // Subscriptions row in Coming up - it gets its own GET /api/regular-payments and
  // its own Coming up row instead.
  isRegularPayment: { type: Boolean, default: false },
}, { timestamps: true });
subscriptionSchema.index({ userId: 1, sourceKey: 1 });
const Subscription = mongoose.model('Subscription', subscriptionSchema);

// A card the user tapped "Skip for now" on (round 6, Block 4, rule 6). Skipping is
// never punished: the card drops to the back of the queue and, if it is only a
// category question, after 14 days it resolves to the best guess and leaves. One row
// per card key, rewritten each time it is skipped again.
const actionSkipSchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cardKey: { type: String, required: true },
  at:      { type: Date, default: Date.now },
}, { timestamps: true });
actionSkipSchema.index({ userId: 1, cardKey: 1 }, { unique: true });
const ActionSkip = mongoose.model('ActionSkip', actionSkipSchema);

// A card the user has already answered. Card keys are deterministic (`own_move:<id>`,
// `grouped_category:<merchant key>`), so one row per key is all it takes to make sure
// a question is asked once and never again, for every card type at once, without a
// separate "asked" flag on each model the questions come from.
const actionAnswerSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cardKey:  { type: String, required: true },
  kind:     { type: String, default: '' },
  answerId: { type: String, default: '' },
  at:       { type: Date, default: Date.now },
}, { timestamps: true });
actionAnswerSchema.index({ userId: 1, cardKey: 1 }, { unique: true });
const ActionAnswer = mongoose.model('ActionAnswer', actionAnswerSchema);

// How many times this user has given the same answer about the same subject (round 6,
// Block 4, rule 4: "the same answer twice for a name creates a rule automatically").
// The user never has to ask for a rule, and the second answer is what proves it was
// not a slip. `subject` is a merchant key, a contact key or a sender key.
const answerTallySchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  answer:  { type: String, required: true },
  count:   { type: Number, default: 0 },
}, { timestamps: true });
answerTallySchema.index({ userId: 1, subject: 1, answer: 1 }, { unique: true });
const AnswerTally = mongoose.model('AnswerTally', answerTallySchema);

// Detections the user dismissed as "not a subscription", so /detect stops resurfacing
// them. Keyed by the same merchant signature the detector groups on.
const dismissedDetectionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  key:    { type: String, required: true },
}, { timestamps: true });
dismissedDetectionSchema.index({ userId: 1, key: 1 }, { unique: true });
const DismissedDetection = mongoose.model('DismissedDetection', dismissedDetectionSchema);

// Pairs of transactions the user said are both real (not a duplicate), so the Action
// Center stops asking. pairKey = the two ids sorted and joined.
const keptPairSchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pairKey: { type: String, required: true },
}, { timestamps: true });
keptPairSchema.index({ userId: 1, pairKey: 1 }, { unique: true });
const KeptPair = mongoose.model('KeptPair', keptPairSchema);

// --------------------------
// File Parsing Helpers (same as before)
// --------------------------
const isPdfPasswordError = (err) => {
  const msg = (err.message || '').toLowerCase();
  const name = (err.name || '').toLowerCase();
  return (
    msg.includes('password') ||
    msg.includes('encrypted') ||
    msg.includes('no password given') ||
    name.includes('passwordexception') ||
    msg.includes('passwordexception')
  );
};

const isPdfWrongPassword = (err) => {
  const msg = (err.message || '').toLowerCase();
  return (
    msg.includes('incorrect password') ||
    msg.includes('wrong password') ||
    msg.includes('invalid password') ||
    (isPdfPasswordError(err) && msg.includes('incorrect'))
  );
};

const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    let rawContent;
    try { rawContent = fs.readFileSync(filePath, 'utf-8'); }
    catch { rawContent = fs.readFileSync(filePath, 'latin1'); }

    const allLines = rawContent.split('\n').map(l => l.trim()).filter(Boolean);
    const HEADER_KEYWORDS = ['date', 'description', 'narration', 'particulars', 'details'];
    const AMOUNT_KEYWORDS = ['credit', 'debit', 'amount', 'cr', 'dr'];

    let headerLineIdx = -1;
    for (let i = 0; i < Math.min(30, allLines.length); i++) {
      const lower = allLines[i].toLowerCase();
      const hasDate   = lower.includes('date');
      const hasDesc   = HEADER_KEYWORDS.slice(1).some(k => lower.includes(k));
      const hasAmount = AMOUNT_KEYWORDS.some(k => lower.includes(k));
      if (hasDate && hasDesc && hasAmount) { headerLineIdx = i; break; }
    }

    if (headerLineIdx === -1) {
      console.warn('[parseCSV] Could not find header row. First 5 lines:', allLines.slice(0, 5));
      return resolve([]);
    }

    const csvFromHeader = allLines.slice(headerLineIdx).join('\n');
    const stream = Readable.from([csvFromHeader]);
    const rows = [];

    stream.pipe(csv())
      .on('data', (row) => rows.push(row))
      .on('end', () => {
        const transactions = [];
        for (const row of rows) {
          const r = {};
          for (const [k, v] of Object.entries(row)) r[k.toLowerCase().trim()] = (v || '').toString().trim();

          const rawDate = r['date'] || r['transaction date'] || r['trans date'] ||
                          r['value date'] || r['txn date'] || r['posting date'] || '';
          if (!rawDate || !/\d/.test(rawDate)) continue;

          const description = (r['description'] || r['narration'] || r['details'] ||
                               r['particulars'] || r['remarks'] || r['narrative'] || '').trim();
          if (!description) continue;

          const toNum = (raw) => {
            if (!raw) return 0;
            const n = parseFloat(raw.replace(/[₦,\s]/g, ''));
            return isNaN(n) ? 0 : Math.abs(n);
          };

          const credit  = toNum(r['credit'] || r['credit amount'] || r['cr'] || r['amount (cr)'] || r['credit (ngn)']);
          const debit   = toNum(r['debit']  || r['debit amount']  || r['dr'] || r['amount (dr)'] || r['debit (ngn)']);
          const single  = toNum(r['amount'] || r['transaction amount'] || '');
          const balance = toNum(r['balance'] || r['running balance'] || '');

          let amount, type;
          if (credit > 0 && debit === 0)      { amount = credit; type = 'income'; }
          else if (debit > 0 && credit === 0)  { amount = debit;  type = 'expense'; }
          else if (single > 0) {
            type = /credit|salary|deposit|inflow/i.test(description) ? 'income' : 'expense';
            amount = single;
          } else continue;

          let formattedDate = rawDate;
          const parts = rawDate.split(/[\/\-]/);
          if (parts.length === 3 && parts[2].length === 4)
            formattedDate = `${parts[2]}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
          else if (parts.length === 3 && parts[0].length === 4)
            formattedDate = rawDate;

          const reference = (r['reference'] || r['ref'] || r['ref no'] || r['cheque no'] || '').trim() || null;
          transactions.push({ date: formattedDate, description, amount, type,
            ...catFields(description, type), reference, balance: balance || null });
        }
        console.log(`[parseCSV] Header at line ${headerLineIdx}, parsed ${transactions.length} transactions`);
        transactions.bank = detectBank(rawContent);
        resolve(transactions);
      })
      .on('error', reject);
  });
};

const parseExcel = (filePath) => {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const HEADER_KEYWORDS = ['date', 'description', 'narration', 'particulars', 'details', 'remarks'];
  const AMOUNT_KEYWORDS = ['credit', 'debit', 'amount', 'cr', 'dr'];

  let headerIdx = -1, headers = [];
  for (let i = 0; i < Math.min(30, rows.length); i++) {
    const rowLower = rows[i].map(c => c.toString().toLowerCase().trim());
    const hasDate   = rowLower.some(c => c === 'date' || c.includes('date'));
    const hasDesc   = rowLower.some(c => HEADER_KEYWORDS.slice(1).some(k => c.includes(k)));
    const hasAmount = rowLower.some(c => AMOUNT_KEYWORDS.some(k => c.includes(k)));
    if (hasDate && hasDesc && hasAmount) { headerIdx = i; headers = rows[i].map(c => c.toString().trim()); break; }
  }
  if (headerIdx === -1) { console.warn('[parseExcel] No header row found. First 3 rows:', rows.slice(0,3)); return []; }

  const findCol = (...aliases) => headers.findIndex(h => aliases.some(a => h.toLowerCase().includes(a.toLowerCase())));
  const dateIdx    = findCol('date', 'trans date', 'value date', 'txn date');
  const descIdx    = findCol('description', 'narration', 'particulars', 'details', 'remarks', 'narrative');
  const creditIdx  = findCol('credit', 'cr amount', 'amount (cr)', 'credit (ngn)');
  const debitIdx   = findCol('debit', 'dr amount', 'amount (dr)', 'debit (ngn)');
  const amountIdx  = findCol('amount', 'transaction amount');
  const refIdx     = findCol('reference', 'ref', 'cheque', 'session id');
  const balanceIdx = findCol('balance', 'running balance', 'ledger balance');

  if (dateIdx === -1 || descIdx === -1) { console.warn('[parseExcel] Could not map columns. Headers:', headers); return []; }

  const toNum = (val) => {
    if (!val) return 0;
    const n = parseFloat(val.toString().replace(/[₦,\s]/g, ''));
    return isNaN(n) ? 0 : Math.abs(n);
  };

  const transactions = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every(c => !c.toString().trim())) continue;

    const rawDate = (row[dateIdx] || '').toString().trim();
    if (!rawDate || !/\d/.test(rawDate)) continue;

    const description = (row[descIdx] || '').toString().trim();
    if (!description) continue;

    const credit  = creditIdx  !== -1 ? toNum(row[creditIdx])  : 0;
    const debit   = debitIdx   !== -1 ? toNum(row[debitIdx])   : 0;
    const single  = amountIdx  !== -1 ? toNum(row[amountIdx])  : 0;
    const balance = balanceIdx !== -1 ? toNum(row[balanceIdx]) : null;

    let amount, type;
    if (credit > 0 && debit === 0)     { amount = credit; type = 'income'; }
    else if (debit > 0 && credit === 0) { amount = debit;  type = 'expense'; }
    else if (single > 0) {
      type = /credit|salary|deposit|inflow/i.test(description) ? 'income' : 'expense';
      amount = single;
    } else continue;

    let formattedDate = rawDate;
    const parts = rawDate.split(/[\/\-]/);
    if (parts.length === 3 && parts[2].length === 4)
      formattedDate = `${parts[2]}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
    else if (parts.length === 3 && parts[0].length === 4)
      formattedDate = rawDate;

    const reference = refIdx !== -1 ? (row[refIdx] || '').toString().trim() || null : null;
    transactions.push({ date: formattedDate, description, amount, type,
      ...catFields(description, type), reference, balance });
  }

  console.log(`[parseExcel] Header at row ${headerIdx}, parsed ${transactions.length} transactions`);
  transactions.bank = detectBank(rows.slice(0, 15).map(r => r.join(' ')).join(' '));
  return transactions;
};

// Load pdf.js directly (it ships bundled inside pdf-parse) so we can forward a
// password to encrypted PDFs. pdf-parse@1.1.1 calls getDocument(buffer) and never
// passes the password option, so password-protected statements can only be
// decrypted by talking to pdf.js ourselves.
const PDFJS_LIB = require('pdf-parse/lib/pdf.js/v1.10.100/build/pdf.js');

// Re-implements pdf-parse's per-page text extraction.
const renderPdfPage = (pageData) =>
  pageData
    .getTextContent({ normalizeWhitespace: false, disableCombineTextItems: false })
    .then((textContent) => {
      let lastY, text = '';
      for (const item of textContent.items) {
        if (lastY === item.transform[5] || !lastY) text += item.str;
        else text += '\n' + item.str;
        lastY = item.transform[5];
      }
      return text;
    });

// Extract raw text from a (possibly encrypted) PDF buffer. The password is
// forwarded to pdf.js, which decrypts the document. When the PDF is encrypted and
// the password is missing or wrong, pdf.js rejects with a PasswordException -
// callers detect that via isPdfPasswordError().
const PDF_MAX_PAGES = 80;          // a real statement is well under this; a crafted file is not
const PDF_MAX_MS = 30 * 1000;      // checked between pages: one slow file can't hold the process for long
const extractPdfText = async (buffer, password = '') => {
  PDFJS_LIB.disableWorker = true;
  const startedAt = Date.now();
  const params = { data: new Uint8Array(buffer) };
  if (password) params.password = password;

  const doc = await PDFJS_LIB.getDocument(params);
  let text = '';
  try {
    if (doc.numPages > PDF_MAX_PAGES) throw new Error(`PDF has too many pages (${doc.numPages})`);
    for (let i = 1; i <= doc.numPages; i++) {
      if (Date.now() - startedAt > PDF_MAX_MS) throw new Error('PDF took too long to read');
      const page = await doc.getPage(i);
      text += '\n\n' + (await renderPdfPage(page));
    }
  } finally {
    doc.destroy();
  }
  return text;
};

// Month map for DD-Mon-YYYY dates used by most Nigerian banks.
// Money: 1,234.56 / 50.00 / .75  (comma thousands optional, leading digits optional)
const STMT_MONEY_RE = /(?:\d{1,3}(?:,\d{3})+|\d+)?\.\d{2}/g;
// A line that *starts* a transaction record begins with a date in one of these forms:
//   30-APR-2026 / 01-Apr-2026   (DD-Mon-YYYY, Union/GTBank)
//   09/05/26 / 09/05/2026 / 30-04-2026   (DD/MM/YY[YY], Kuda etc.)
//   2026-05-09   (YYYY-MM-DD)
const STMT_DATE_START_RE = /^(\d{1,2}[\/-][A-Za-z]{3}[\/-]\d{2,4}|\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4}-\d{2}-\d{2})/;




// Broader date normaliser for the generic fallback strategies, which also see
// "2 May 2024" and "02.05.2024" / "2024/05/02" forms. Returns YYYY-MM-DD or null.
const genericToISO = (token) => {
  const t = (token || '').trim();
  // Numeric / and - forms (incl. dotted, after normalising "." to "-").
  let iso = normalizeAnyDate(t.replace(/\./g, '-'));
  if (iso) return iso;
  // DD Mon YYYY (e.g. "2 May 2024")
  let m = t.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{2,4})$/);
  if (m) {
    const mon = MONTH_MAP[m[2].toLowerCase()];
    if (mon) {
      const y = fixYear(m[3]), day = m[1].padStart(2, '0');
      if (isSaneDate(y, mon, day)) return `${y}-${mon}-${day}`;
    }
  }
  // YYYY/MM/DD (slash form not covered above)
  m = t.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/);
  if (m && isSaneDate(m[1], m[2], m[3])) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  return null;
};

// GTBank/GTCO (and similar) statements print an "Originating Branch" column
// (e.g. "635 AKIN ADESOLA") between the running balance and the free-text
// "Remarks". Because the balance parser flattens each row, that branch, plus the
// leading Reference token: gets glued to the front of every description, pushing
// the meaningful remarks out of view. The branch is IDENTICAL on every row, so we
// find it as the longest common prefix of each row's "<3-digit code> ..." tail and
// strip it (and anything before it), leaving the Remarks as the description. Bails
// safely (leaves descriptions untouched) when a statement isn't this layout.
const stripBranchPrefix = (transactions) => {
  const starts = [];
  const tails = [];
  for (const t of transactions) {
    const m = t.description.match(/\b\d{3}\s+[A-Z]/); // branch code + branch name start
    starts.push(m ? m.index : -1);
    tails.push(m ? t.description.slice(m.index) : null);
  }
  const present = tails.filter(Boolean);
  // Need the pattern on a real majority of rows before we trust it as the branch.
  if (present.length < Math.max(3, transactions.length * 0.5)) return;
  let lcp = present[0];
  for (const s of present) {
    let i = 0;
    while (i < lcp.length && i < s.length && lcp[i] === s[i]) i++;
    lcp = lcp.slice(0, i);
    if (!lcp) return; // no shared branch → don't risk mangling descriptions
  }
  // Drop a trailing partial word, unless most rows end that word right there (a row
  // like "...ADESOLAInstant Payment" glues the next word on; that is not a partial).
  const wordEnds = present.filter((t) => t.length === lcp.length || /^(?:[\s:;,'"’.\-]|[A-Z][a-z])/.test(t.slice(lcp.length, lcp.length + 2))).length;
  if (wordEnds < present.length * 0.5) lcp = lcp.replace(/\s+\S*$/, '');
  lcp = lcp.trim();
  if (!/^\d{3}\s+[A-Za-z]/.test(lcp) || lcp.length < 4 || lcp.length > 48) return;
  for (let i = 0; i < transactions.length; i++) {
    if (starts[i] === -1) continue;
    const t = transactions[i];
    const remarks = t.description.slice(starts[i] + lcp.length).replace(/^[\s:;,'"’.\-]+/, '').trim();
    if (remarks) {
      t.description = remarks.slice(0, 140).trim();
      Object.assign(t, catFields(t.description, t.type)); // re-categorise on the cleaner text
    }
  }
};

// Balance-aware parser for Nigerian bank statement PDFs (Union Bank, GTBank, etc.).
// These statements have no delimiters between columns, so the debit/credit columns
// are unreliable. Instead we read the running BALANCE at the end of each record and
// derive the transaction amount and direction from the balance change. This makes
// the extracted ledger reconcile exactly with the statement's opening/closing balance.
const parseStatementByBalance = (rawText) => {
  const lines = rawText.split('\n').map(l => l.replace(/ /g, ' ').trim()).filter(Boolean);

  // Opening + closing balance read straight from the statement's labelled summary
  // ("Opening Balance ..." / "Closing Balance ..."). The opening seeds the running-
  // balance derivation below; the closing is the independent anchor for reconciliation
  // (A5): opening + credits - debits must equal it, or a row was lost/misread.
  const { openingBalance, closingBalance } = extractBalances(rawText);
  let prevBalance = openingBalance != null ? openingBalance : null;

  // Group lines into records; each record starts on a line beginning with a date.
  const records = [];
  let cur = null;
  for (const line of lines) {
    if (STMT_DATE_START_RE.test(line)) {
      if (cur) records.push(cur);
      cur = [line];
    } else if (cur) {
      cur.push(line);
    }
  }
  if (cur) records.push(cur);

  const transactions = [];
  for (const rec of records) {
    const block = rec.join(' ').replace(/\s+/g, ' ');
    const dm = block.match(STMT_DATE_START_RE);
    if (!dm) continue;
    const date = normalizeAnyDate(dm[1]);
    if (!date) continue;

    // Skip summary/header blocks that merely start with a date (e.g. the statement
    // period line "03/05/2026 - 01/06/2026" followed by the opening/closing summary).
    if (/opening balance|closing balance/i.test(block)) continue;

    const monies = (block.match(STMT_MONEY_RE) || [])
      .map(s => parseFloat(s.replace(/,/g, '')))
      .filter(n => !isNaN(n));
    if (monies.length === 0) continue;
    const balance = monies[monies.length - 1]; // last money on the record is the balance

    let type, amount, confidenceLevel, columnAmount = null;
    if (prevBalance !== null && Math.abs(balance - prevBalance) > 0.005) {
      // Derive amount + direction from how the running balance moved: the balance
      // column validates both, so this is our high-confidence path (A6).
      amount = Math.abs(balance - prevBalance);
      type = balance >= prevBalance ? 'income' : 'expense';
      confidenceLevel = 'high';
      // The printed debit/credit, used to catch a lost row hiding in this jump.
      if (monies.length >= 2) columnAmount = monies[monies.length - 2];
    } else {
      // No usable balance baseline - fall back to the amount column + keywords.
      // Unvalidated → medium confidence, flagged for a look in the review gate.
      amount = monies.length >= 2 ? monies[monies.length - 2] : monies[0];
      type = inferTransactionType(block);
      confidenceLevel = 'medium';
    }
    prevBalance = balance;
    if (!amount || amount < 0.005) continue;

    // Build a readable description: drop dates, times, money, long refs, footers.
    const description = (block
      .replace(/\d{1,2}[\/-][A-Za-z]{3}[\/-]\d{2,4}/g, ' ')
      .replace(/\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}/g, ' ')
      .replace(/\d{4}-\d{2}-\d{2}/g, ' ')
      .replace(/\d{1,2}:\d{2}(?::\d{2})?/g, ' ')   // timestamps
      .replace(STMT_MONEY_RE, ' ')
      .replace(/₦|NGN/gi, ' ')
      .replace(/'?\b\d{6,}\b/g, ' ')
      .replace(/\*{2,}\d*/g, ' ')
      .replace(/\bPage\s+\d+\s+of\s+\d+\b/gi, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[-'\s]+/, '')
      .trim()
      .slice(0, 140)
      .trim()) || 'Transaction';

    transactions.push({
      date,
      description,
      amount: +amount.toFixed(2),
      type,
      ...catFields(description, type),
      reference: null,
      balance,
      confidenceLevel,
      ...(columnAmount != null ? { columnAmount } : {}),
    });
  }
  // Reduce each description to the bank's "Remarks" narration where the layout has a
  // repeated Originating Branch column glued to the front (GTBank/GTCO etc.).
  stripBranchPrefix(transactions);
  // Reconcile the parsed ledger against the statement's own opening/closing balance.
  // Attached to the array (like .bank) so the upload route can surface it and flag
  // an import that doesn't balance before the user saves anything.
  transactions.openingBalance = openingBalance;
  transactions.closingBalance = closingBalance;
  // A statement is one account: fingerprint it once and stamp every row so the
  // import can attribute all of them to (bankCode, accountMask): Addendum A slice 2.
  const acct = fingerprintAccount(rawText);
  transactions.bankCode = acct.bankCode;
  transactions.accountMask = acct.accountMask;
  transactions.forEach((t) => { t.bankCode = acct.bankCode; t.accountMask = acct.accountMask; });
  const rec = reconcile({ transactions, openingBalance, closingBalance });
  transactions.reconciliation = rec;
  // If the ledger doesn't balance, the whole import is suspect: no row is "clean"
  // any more (drop high→medium), and the first divergent row and everything after it
  // are where the error lives (→ low). This is A6 confidence driven by A5.
  if (rec.checked && rec.ok === false) {
    const flagged = new Set(rec.amountMismatches || []);
    transactions.forEach((t, i) => {
      if (t.confidenceLevel === 'high') t.confidenceLevel = 'medium';
      // Amount-column mismatches pinpoint the rows; otherwise everything from the
      // first divergence on is suspect.
      if (flagged.size ? flagged.has(i) : (rec.firstDivergenceIndex != null && i >= rec.firstDivergenceIndex)) t.confidenceLevel = 'low';
    });
  }
  return transactions;
};

const parsePDF = async (filePath, password = '') => {
  const buffer = fs.readFileSync(filePath);

  let rawText;
  try {
    rawText = await extractPdfText(buffer, password);
  } catch (pdfErr) {
    // Encrypted PDF with a missing or incorrect password - re-throw so the upload
    // route can prompt for a password or report that it was wrong.
    if (isPdfPasswordError(pdfErr)) {
      throw pdfErr;
    }
    // Otherwise the PDF may be a scanned image or corrupt.
    console.error('[parsePDF] pdf.js error:', pdfErr.message);
    return [];
  }

  console.log(`[parsePDF] Extracted ${rawText.length} chars of text`);
  
  // If very little text was extracted, the PDF is likely a scanned image
  if (rawText.length < 50) {
    console.warn('[parsePDF] Very little text extracted - PDF may be a scanned image');
    return [];
  }

  // Dedicated strategy: OPay / OWealth wallet statements (space+time dates, glued
  // debit/credit/balance columns). The balance-aware parser can't read these and the
  // generic fallback used to turn their timestamps into hundreds of garbage rows, so
  // we detect and parse them explicitly, tagging OWealth churn + own-name transfers
  // as internal so they don't inflate income/spending.
  const opayParsed = parseOpayStatement(rawText);
  if (opayParsed && opayParsed.length > 0) {
    console.log(`[parsePDF] OPay parser found ${opayParsed.length} transactions (${opayParsed.filter(t => t.internal).length} internal)`);
    // Stamp every row with the OPay wallet's account fingerprint (bank code + last
    // 4 of the wallet number) so the wallet registers as its own traceable account
    // for per-account views, like every other bank the parsers detect.
    const opayMask = (opayParsed.accountNumber || '').toString().replace(/\D/g, '').slice(-4);
    opayParsed.forEach((t) => {
      if (!t.category) Object.assign(t, catFields(t.description, t.type === 'income' ? 'income' : 'expense', { internal: !!t.internal }));
      t.bankCode = 'opay';
      if (opayMask) t.accountMask = opayMask;
    });
    opayParsed.bank = 'OPay';
    opayParsed.bankCode = 'opay';
    opayParsed.accountMask = opayMask;
    // Balance can't reconcile on OPay (OWealth-funded debits bypass the wallet
    // balance), but the explicit debit/credit columns are authoritative → trusted.
    opayParsed.reconciliation = { checked: false, ok: null };
    return opayParsed;
  }

  // Primary strategy: balance-aware parser for delimiter-less Nigerian bank PDFs.
  const balanceParsed = parseStatementByBalance(rawText);
  if (balanceParsed.length > 0) {
    console.log(`[parsePDF] Balance-aware parser found ${balanceParsed.length} transactions`);
    balanceParsed.bank = detectBank(rawText);
    return balanceParsed;
  }

  // Hybrid LLM fallback: the sustainability layer. When NO deterministic strategy
  // recognises the layout (a bank/fintech format we haven't hand-coded), ask the
  // configured model to extract the rows. It's validated the same way as everything
  // else: the reconciliation oracle re-checks the ledger, so a hallucinated amount
  // can't slip in. This is what lets new banks import with zero per-bank code.
  const llmParsed = await llmParseStatement(rawText);
  if (llmParsed && llmParsed.length > 0) {
    console.log(`[parsePDF] LLM parser found ${llmParsed.length} transactions (reconciled=${llmParsed.reconciliation?.ok})`);
    return llmParsed;
  }
  console.log('[parsePDF] Balance-aware + LLM found nothing - trying generic strategies…');

  const transactions = [];
  
  // ── More flexible date regex ──
  const DATE_PATTERNS = [
    /\b(\d{2}[\/\-]\d{2}[\/\-]\d{4})\b/,           // 02/05/2024 or 02-05-2024
    /\b(\d{4}[\/\-]\d{2}[\/\-]\d{2})\b/,           // 2024/05/02 or 2024-05-02
    /\b(\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b/i, // 2 May 2024
    /\b(\d{2}\.\d{2}\.\d{4})\b/,                   // 02.05.2024
  ];

  // ── Flexible amount regex ──
  const AMOUNT_PATTERN = /(?:₦|NGN)?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:₦|NGN)?/;
  
  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
  console.log(`[parsePDF] Processing ${lines.length} lines`);

  // ── Strategy 1: Look for lines that contain both a date and an amount ──
  for (const line of lines) {
    // Try each date pattern
    let dateMatch = null;
    for (const pattern of DATE_PATTERNS) {
      dateMatch = line.match(pattern);
      if (dateMatch) break;
    }
    if (!dateMatch) continue;

    // Find all amounts in the line
    const amountMatches = [...line.matchAll(new RegExp(AMOUNT_PATTERN.source, 'g'))];
    if (amountMatches.length === 0) continue;

    // Extract numeric amounts
    const amounts = amountMatches
      .map(m => parseFloat(m[1].replace(/,/g, '')))
      .filter(n => !isNaN(n) && n > 0);
    
    if (amounts.length === 0) continue;

    // Build description by removing the date and amounts
    let description = line
      .replace(dateMatch[0], '')
      .replace(AMOUNT_PATTERN, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    
    // If description is too short, try the next line
    if (description.length < 2 && lines.indexOf(line) + 1 < lines.length) {
      description = lines[lines.indexOf(line) + 1];
    }

    if (!description || description.length < 2) continue;

    // Determine transaction amount and balance
    let txnAmount, balance;
    if (amounts.length >= 2) {
      txnAmount = amounts[0];
      balance = amounts[amounts.length - 1];
    } else {
      txnAmount = amounts[0];
      balance = null;
    }

    // Normalise + validate the date (repairs glued years, rejects bad rows).
    const formattedDate = genericToISO(dateMatch[1] || dateMatch[0]);
    if (!formattedDate) continue;

    const type = inferTransactionType(description);
    transactions.push({
      date: formattedDate,
      description,
      amount: txnAmount,
      type,
      ...catFields(description, type),
      reference: null,
      balance,
      confidenceLevel: 'medium', // generic column parse, no balance validation (A6)
    });
  }

  // ── Strategy 2: If Strategy 1 found nothing, try line‑pair matching ──
  if (transactions.length === 0) {
    console.log('[parsePDF] Strategy 1 found nothing, trying line‑pair matching...');
    for (let i = 0; i < lines.length - 1; i++) {
      const line1 = lines[i];
      const line2 = lines[i + 1];
      
      // Check if line1 has a date
      let dateMatch = null;
      for (const pattern of DATE_PATTERNS) {
        dateMatch = line1.match(pattern);
        if (dateMatch) break;
      }
      if (!dateMatch) continue;

      // Check if line2 has an amount
      const amountMatch = line2.match(AMOUNT_PATTERN);
      if (!amountMatch) continue;

      const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
      if (isNaN(amount) || amount <= 0) continue;

      const description = line1.replace(dateMatch[0], '').trim() || line2.replace(AMOUNT_PATTERN, '').trim();
      if (description.length < 2) continue;

      const formattedDate = genericToISO(dateMatch[1] || dateMatch[0]);
      if (!formattedDate) continue;

      const type = inferTransactionType(description);
      transactions.push({
        date: formattedDate,
        description,
        amount,
        type,
        ...catFields(description, type),
        reference: null,
        balance: null,
        confidenceLevel: 'low', // speculative line-pair guess: flag for the user (A6)
      });

      i++; // skip the next line since we used it
    }
  }

  console.log(`[parsePDF] Parsed ${transactions.length} transactions`);
  transactions.bank = detectBank(rawText);
  // Even on the generic path, reconcile against any labelled opening/closing balance
  // in the text: it's the check that catches a dropped row on an unfamiliar format.
  const { openingBalance, closingBalance } = extractBalances(rawText);
  transactions.openingBalance = openingBalance;
  transactions.closingBalance = closingBalance;
  transactions.reconciliation = reconcile({ transactions, openingBalance, closingBalance });

  // SAFETY GATE: the generic strategies are best-effort guesses (they once turned an
  // OPay statement's timestamps into 500+ bogus rows). If the statement gave us a
  // real opening AND closing balance and this parse provably does NOT balance, the
  // ledger is wrong: returning nothing (→ the upload route asks the user to try
  // pasting alerts) is far safer than importing garbage the user might trust.
  if (transactions.reconciliation.checked && transactions.reconciliation.ok === false) {
    console.warn(`[parsePDF] Generic parse rejected: does not reconcile (off by ${transactions.reconciliation.difference}). Refusing ${transactions.length} untrusted rows.`);
    const rejected = [];
    rejected.bank = transactions.bank;
    rejected.rejectedReason = 'unreadable';
    return rejected;
  }
  return transactions;
};
const inferTransactionType = (description) => {
  const lower = description.toLowerCase();
  const incomeWords  = ['credit','salary','deposit','inflow','nip cr','transfer in','received','refund','reversal','dividend','interest credit'];
  const expenseWords = ['debit','withdrawal','purchase','payment','charge','fee','atm','pos','transfer out','nip dr','subscription'];
  for (const w of incomeWords)  if (lower.includes(w)) return 'income';
  for (const w of expenseWords) if (lower.includes(w)) return 'expense';
  return 'expense';
};

// categorizeTransaction now lives in lib/categorize (pure + corpus-tested against
// real bank alerts); imported at the top. Category names stay in sync with
// frontend/src/constants/categories.js so budgets cross-check correctly.

// Fold duplicate subscriptions of the same service into one. Rows the user created
// or edited win over auto-detected ones; among auto rows the most recently charged
// survives. Auto rows also take the brand's clean name once we recognise it.
async function mergeDuplicateSubscriptions(userId) {
  const subs = await Subscription.find({ userId, status: { $ne: 'cancelled' } });
  const groups = new Map();
  for (const s of subs) {
    const key = subscriptionKey(s.name) || s.sourceKey;
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  for (const group of groups.values()) {
    const brand = brandFor(group[0].name);
    if (group.length > 1) {
      group.sort((a, b) => (a.autoDetected - b.autoDetected)
        || (new Date(b.lastCharge || b.createdAt) - new Date(a.lastCharge || a.createdAt)));
      const [keep, ...dupes] = group;
      const autoDupes = dupes.filter((d) => d.autoDetected);
      if (autoDupes.length) {
        const latest = autoDupes.reduce((m, d) => (new Date(d.lastCharge || 0) > new Date(m || 0) ? d.lastCharge : m), keep.lastCharge);
        if (latest) keep.lastCharge = latest;
        await Subscription.deleteMany({ _id: { $in: autoDupes.map((d) => d._id) }, userId, autoDetected: true });
      }
      if (brand && keep.autoDetected && keep.name !== brand.name) { keep.name = brand.name; keep.needsName = false; }
      await keep.save();
    } else if (brand && group[0].autoDetected && group[0].name !== brand.name) {
      group[0].name = brand.name;
      group[0].needsName = false;
      await group[0].save();
    }
  }
}

// Auto-link a recognised subscription so it shows on the Subscriptions page no matter
// how it entered: import, email forwarding, SMS scan, or a manual recategorise.
// Triggered when a transaction's category is 'Subscriptions': upsert a Subscription
// keyed by the merchant signature. Never clobbers a user's edits: only auto-detected
// rows are kept current from the ledger, and a service the user said is not a
// subscription is never re-added. Fire-and-forget safe.
async function maybeLinkSubscription(userId, { description, amount, category, date, bankName }) {
  if ((category || '').toString().trim().toLowerCase() !== 'subscriptions') return;
  const cost = Math.abs(Number(amount) || 0);
  if (!(cost > 0)) return;
  const brand = brandFor(description);
  const key = subscriptionKey(description);
  if (!key) return;
  const when = date ? new Date(date) : new Date();
  try {
    if (await DismissedDetection.exists({ userId, key })) return;
    // The same service under any spelling, or one the user added by hand by name.
    const or = [{ sourceKey: key }];
    if (brand) or.push({ name: new RegExp(`^${brand.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    const existing = await Subscription.findOne({ userId, $or: or });
    if (existing) {
      const patch = { lastCharge: when };
      if (existing.autoDetected) patch.cost = Math.round(cost); // keep auto ones current; respect edits
      const history = Array.isArray(existing.recentCharges) ? existing.recentCharges.slice() : [];
      const last = history[0];
      // A failed-then-retried charge (same amount, within 3 days, a reversal sits
      // between them) is one charge: replace the earlier entry rather than add a
      // new one, so it never reads as "Charged twice" (S6).
      let reversedRetry = false;
      if (last && Math.round(Math.abs(last.amount)) === Math.round(cost) && Math.abs(when - new Date(last.date)) <= 3 * 86400000) {
        reversedRetry = await Transaction.exists({
          userId, type: 'reversal', amount: { $gte: cost - 0.5, $lte: cost + 0.5 },
          date: { $gte: last.date, $lte: when },
          ...(bankName ? { bank: bankName } : {}),
        });
      }
      const entry = { amount: cost, date: when, description: (description || '').toString().slice(0, 80) };
      patch.recentCharges = (reversedRetry ? history.slice(1) : history).slice(0, 7);
      patch.recentCharges.unshift(entry);
      await Subscription.updateOne({ _id: existing._id }, { $set: patch });
      return;
    }
    const name = brand ? brand.name : (((description || '').toString().replace(/\s{2,}/g, ' ').trim().slice(0, 40)) || 'Subscription');
    await new Subscription({
      userId, name, cost: Math.round(cost), frequency: 'monthly', category: 'Subscriptions',
      status: 'active', autoDetected: true, sourceKey: key, lastCharge: when, needsName: !brand,
      recentCharges: [{ amount: cost, date: when, description: (description || '').toString().slice(0, 80) }],
    }).save();
  } catch (e) { if (e && e.code !== 11000) console.error('[maybeLinkSubscription]', e.message); }
}

// ── Round 10, A2: the one place a category is decided ──
// Every ingestion path asks lib/categorise, in its fixed order, and writes the answer
// together with WHY (`categorySource`, shown on transaction detail). The maps hold what
// the user has taught the app, batch-loaded once per request or scan, never per row.
const catFields = (description, type, extra = {}) => {
  const c = categorise({ txn: { description, type, ...extra } });
  return { category: c.category, categorySource: c.source };
};
async function loadCategoriseMaps(userId, descriptions = []) {
  const keys = new Set();
  for (const d of descriptions) { const k = deriveCategoryKey(d); if (k) keys.add(k); }
  const [rules, contacts, nameRules, docs] = await Promise.all([
    LearnedCategory.find({ userId }, { key: 1, category: 1 }).lean(),
    Contact.find({ userId, $or: [{ category: { $ne: '' } }, { relationship: { $in: ['family', 'friend'] } }] }, { key: 1, category: 1, relationship: 1 }).lean(),
    loadNameRules(userId),
    keys.size ? GlobalCategory.find({ key: { $in: [...keys] }, status: 'approved' }).lean() : [],
  ]);
  const consensus = new Map();
  for (const d of docs) {
    const w = globalWinner(d);
    if (w.ready && d.approvedCategory === w.category) consensus.set(d.key, w.category);
  }
  return {
    userRules: new Map(rules.map((r) => [r.key, r.category])),
    contacts: new Map(contacts.map((c) => [c.key, { category: c.category || '', relationship: c.relationship }])),
    nameRules,
    consensus,
  };
}
// Re-decide the category of parsed rows with the user's own maps applied. Keeps the
// `learned` / `globalGuess` flags the clients already read.
const applyCategorise = async (user, rows) => {
  if (!rows.length) return rows;
  const maps = await loadCategoriseMaps(user._id, rows.map((r) => r.description));
  return rows.map((r) => {
    const c = categorise({ txn: { description: r.description, type: r.type, amount: r.amount, internal: r.internal, isFee: r.isFee }, user, maps });
    return {
      ...r, category: c.category, categorySource: c.source,
      ...(['rule', 'contact', 'learned'].includes(c.source) ? { learned: true } : {}),
      ...(c.source === 'consensus' ? { globalGuess: true } : {}),
    };
  });
};

// Cast global votes as deltas keyed by "<key>\0<category>" -> ±n. Only eligible
// (merchant) categories are shared.
const castGlobalVotes = async (deltas) => {
  if (!deltas || !deltas.size) return;
  const ops = [];
  for (const [k, d] of deltas) {
    if (!d) continue;
    const [key, category] = k.split('|');   // key/category can't contain '|'
    ops.push({ updateOne: {
      filter: { key },
      update: { $inc: { [`counts.${catSlug(category)}`]: d, total: d }, $set: { updatedAt: new Date() } },
      upsert: true,
    } });
  }
  if (!ops.length) return;
  try { await GlobalCategory.bulkWrite(ops, { ordered: false }); }
  catch (e) { console.error('[castGlobalVotes]', e.message); }
};

// Persist description -> category mappings so future imports auto-apply them, and
// contribute one NET vote per user+key to the shared consensus (so a user can't
// stuff the global count, and changing your mind moves the vote, not adds one).
const learnCategories = async (userId, transactions) => {
  const byKey = new Map(); // dedupe within this batch (last choice wins)
  for (const t of transactions) {
    if (!t.description || !t.category) continue;
    const key = deriveCategoryKey(t.description);
    if (key) byKey.set(key, t.category);
  }
  if (!byKey.size) return;

  const prev = await LearnedCategory.find({ userId, key: { $in: [...byKey.keys()] } }).lean();
  const prevMap = new Map(prev.map((r) => [r.key, r.category]));

  const ops = [];
  const deltas = new Map();
  const bump = (key, category, d) => {
    if (!globalEligible(category)) return;
    const gk = `${key}|${category}`;
    deltas.set(gk, (deltas.get(gk) || 0) + d);
  };
  for (const [key, category] of byKey) {
    const old = prevMap.get(key);
    if (old === category) continue;            // no change → no new vote
    ops.push({ updateOne: { filter: { userId, key }, update: { $set: { category, updatedAt: new Date() } }, upsert: true } });
    if (old) bump(key, old, -1);               // move the vote off the old category
    bump(key, category, +1);
  }
  if (ops.length) {
    try { await LearnedCategory.bulkWrite(ops, { ordered: false }); }
    catch (e) { console.error('[learnCategories]', e.message); }
  }
  await castGlobalVotes(deltas);
};

// Log parse corrections from an import review. `rows` are the user-finalised
// transactions; each MAY carry a `_parse` object with the original parsed values
// + raw source text + parser metadata. Fire-and-forget (call without awaiting) so
// it never adds latency or blocks a save.
const dayKey = (d) => { try { return new Date(d).toISOString().slice(0, 10); } catch { return ''; } };
const normCp = (s) => (s || '').toString().toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const cleanDir = (v) => (v === 'debit' || v === 'credit' ? v : null);
const logParseCorrections = async (user, rows) => {
  try {
    if (!user || user.trainingOptOut) return;
    const uid = user._id;
    const docs = [];
    for (const t of rows || []) {
      const p = t && t._parse;
      if (!p) continue;                       // only log rows the client instrumented
      const finalDirection = t.type === 'income' ? 'credit' : 'debit';
      const finalAmount = Math.abs(Number(t.amount)) || 0;
      const finalCategory = t.category || 'Other';
      const finalCounterparty = t.description || '';
      const fields = [];
      if (p.amount != null && Math.abs(Number(p.amount)) !== finalAmount) fields.push('amount');
      if (cleanDir(p.direction) && cleanDir(p.direction) !== finalDirection) fields.push('direction');
      if (p.date && dayKey(p.date) !== dayKey(t.date)) fields.push('date');
      if (p.counterparty != null && normCp(p.counterparty) !== normCp(finalCounterparty)) fields.push('counterparty');
      if (p.category != null && p.category !== finalCategory) fields.push('category');
      const wasCorrected = fields.length > 0;
      docs.push({
        userId: uid,
        rawText: (p.rawText || '').toString(),
        source: p.source || 'sms',
        bankCode: (p.bank || p.bankCode || '').toString().toLowerCase().slice(0, 24),
        fileFormatHint: (p.fileFormatHint || '').toString().slice(0, 60),
        parsedAmount: p.amount != null ? Math.abs(Number(p.amount)) : null,
        parsedDirection: cleanDir(p.direction),
        parsedDate: p.date ? new Date(p.date) : null,
        parsedCounterparty: p.counterparty != null ? String(p.counterparty) : null,
        parsedCategory: p.category != null ? String(p.category) : null,
        parserVersion: (p.parserVersion || '').toString().slice(0, 40),
        parserPath: ['deterministic', 'llm_fallback', 'none'].includes(p.parserPath) ? p.parserPath : 'none',
        confidenceScore: p.confidence != null ? Number(p.confidence) : (p.confidenceScore != null ? Number(p.confidenceScore) : null),
        finalAmount, finalDirection, finalDate: new Date(t.date),
        finalCounterparty, finalCategory,
        wasCorrected, correctedFields: fields,
        userAction: p.action === 'rejected' ? 'rejected' : (wasCorrected ? 'edited' : 'accepted'),
        timeToReviewMs: p.timeToReviewMs != null ? Number(p.timeToReviewMs) : null,
      });
    }
    if (docs.length) await ParseCorrection.insertMany(docs, { ordered: false });
  } catch (e) { console.error('[parse-corrections]', e.message); }
};

// Internal-transfer reconciliation (Spec 3). Loads the user's transactions (a
// recent window after an import, or all history for the manual backfill), finds
// self-transfer pairs, and for each high-confidence pair marks BOTH sides
// 'internal_transfer' (excluded from spending/income) with a shared transferPairId.
// When the debited amount exceeds the credited amount, the difference is booked as
// a real 'Bank Charges' expense so the money still reconciles.
const reconcileTransfers = async (userId, { allHistory = false } = {}) => {
  const query = { userId, type: { $in: ['income', 'expense'] } };
  if (!allHistory) {
    const since = new Date(Date.now() - 120 * 86400000); // last ~120 days after an import
    query.date = { $gte: since };
  }
  const [txns, user, routes] = await Promise.all([
    Transaction.find(query).select('type amount date bank description reference').lean(),
    User.findById(userId).select('name').lean(),
    TransferRoute.find({ userId }).select('routeKey').lean(),
  ]);
  if (txns.length < 2) return { classified: 0, charges: 0, ask: 0 };

  const routeKeys = new Set(routes.map((r) => r.routeKey));
  const { auto, ask } = detectTransfers(txns, { userName: user?.name || '', routeKeys });
  if (!auto.length) return { classified: 0, charges: 0, ask: ask.length };

  const ops = [];
  let charges = 0;
  for (const pair of auto) {
    const pairId = new mongoose.Types.ObjectId().toString();
    ops.push({ updateOne: { filter: { _id: pair.debit._id, userId }, update: { $set: { type: 'internal_transfer', transferPairId: pairId } } } });
    ops.push({ updateOne: { filter: { _id: pair.credit._id, userId }, update: { $set: { type: 'internal_transfer', transferPairId: pairId } } } });
    if (pair.fee > 0) {
      ops.push({ insertOne: { document: {
        userId, date: new Date(pair.debit.date), amount: -Math.abs(pair.fee),
        description: 'Transfer fee', category: 'Bank Charges', type: 'expense',
        source: 'import', bank: pair.debit.bank || '', transferPairId: pairId,
      } } });
      charges++;
    }
  }
  if (ops.length) { try { await Transaction.bulkWrite(ops, { ordered: false }); } catch (e) { console.error('[reconcileTransfers]', e.message); } }
  return { classified: auto.length, charges, ask: ask.length };
};



// Record that a (bankCode, accountMask) pair was seen for a user, creating the
// UserAccount on first sight (unnamed) and bumping its counters otherwise. Needs a
// mask AND a resolved bank to be meaningful; a bare mask with no bank is ignored so
// we don't create ghost "unknown-bank" accounts. Fire-and-forget safe.
// Accounts the user merged into another one: 'code|mask' -> the account they went
// into, so new alerts and imports for the old fingerprint land on the merged account.
async function mergedAccountMap(userId) {
  const merged = await UserAccount.find({ userId, mergedInto: { $ne: null } }, { bankCode: 1, accountMask: 1, mergedInto: 1 }).lean();
  if (!merged.length) return new Map();
  const targets = await UserAccount.find({ userId, _id: { $in: merged.map((m) => m.mergedInto) } }, { bankCode: 1, accountMask: 1, bankName: 1 }).lean();
  const byId = new Map(targets.map((t) => [String(t._id), t]));
  return new Map(merged.filter((m) => byId.has(String(m.mergedInto)))
    .map((m) => [`${m.bankCode}|${m.accountMask}`, byId.get(String(m.mergedInto))]));
}
// The fingerprint a transaction should carry, after following any merge.
async function resolveAccountStamp(userId, bankCode, accountMask, map) {
  if (!bankCode) return { merged: false, bankCode, accountMask };
  const m = map || await mergedAccountMap(userId).catch(() => new Map());
  const t = m.get(`${bankCode}|${accountMask || ''}`);
  return t ? { merged: true, bankCode: t.bankCode, accountMask: t.accountMask, bankName: t.bankName || '' } : { merged: false, bankCode, accountMask };
}

async function touchUserAccount(userId, { bankCode, bankName, accountMask }, when) {
  if (!bankCode || !accountMask) return;
  const at = when ? new Date(when) : new Date();
  try {
    await UserAccount.updateOne(
      { userId, bankCode, accountMask },
      {
        $setOnInsert: { userId, bankCode, accountMask, label: '', hidden: false, firstSeen: at },
        $set: { bankName: cleanBank(bankName) || (BANK_REGISTRY.find((b) => b.code === bankCode) || {}).name || '', lastSeen: at },
        $inc: { txnCount: 1 },
      },
      { upsert: true },
    );
  } catch (e) {
    // A concurrent upsert can race the unique index; ignore duplicate-key noise.
    if (e && e.code !== 11000) console.error('[touchUserAccount]', e.message);
  }
}

// ── Learn-unknown-senders flywheel (Addendum A slice 3) ──
const SENDER_PROMOTE_THRESHOLD = 3; // distinct users agreeing on the same bank

// Record a sender ID we couldn't resolve, so it can be tagged. Idempotent-ish upsert.
async function logUnknownSender(senderKey, sample, source) {
  if (!senderKey || senderKey.length < 4) return;
  try {
    await UnknownSender.updateOne(
      { senderKey },
      {
        $setOnInsert: { senderKey, status: 'open', sample: (sample || '').slice(0, 160), source: source || 'sms' },
        $set: { lastSeen: new Date() },
        $inc: { count: 1 },
      },
      { upsert: true },
    );
  } catch (e) { if (e && e.code !== 11000) console.error('[logUnknownSender]', e.message); }
}

// The bank a sender resolves to via learning: the user's own tag first, then a
// globally-promoted consensus. Returns { code, name } or null.
async function learnedBankFor(userId, senderKey) {
  if (!senderKey) return null;
  const mine = await SenderTag.findOne({ userId, senderKey }).lean();
  if (mine && mine.bankCode) return { code: mine.bankCode, name: mine.bankName || '' };
  const promoted = await UnknownSender.findOne({ senderKey, status: 'promoted' }).lean();
  if (promoted && promoted.promotedBankCode) return { code: promoted.promotedBankCode, name: promoted.promotedBankName || '' };
  return null;
}

// After a tag lands, promote the sender if enough distinct users agree on one bank.
async function maybePromoteSender(senderKey) {
  try {
    const tags = await SenderTag.find({ senderKey }).select('userId bankCode bankName').lean();
    const byBank = new Map();
    for (const t of tags) {
      const e = byBank.get(t.bankCode) || { users: new Set(), name: t.bankName || '' };
      e.users.add(String(t.userId));
      if (!e.name && t.bankName) e.name = t.bankName;
      byBank.set(t.bankCode, e);
    }
    let winner = null;
    for (const [code, e] of byBank) {
      if (e.users.size >= SENDER_PROMOTE_THRESHOLD && (!winner || e.users.size > winner.size)) {
        winner = { code, name: e.name, size: e.users.size };
      }
    }
    if (winner) {
      await UnknownSender.updateOne(
        { senderKey },
        { $set: { status: 'promoted', promotedBankCode: winner.code, promotedBankName: winner.name } },
        { upsert: true },
      );
    }
  } catch (e) { console.error('[maybePromoteSender]', e.message); }
}

// --------------------------
// Middleware
// --------------------------
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: 'No token', authExpired: true });
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    req.user = await User.findById(decoded.userId);
    if (!req.user) return res.status(401).json({ message: 'User not found', authExpired: true });
    // "Log out of all devices": reject tokens issued before the cutoff.
    if (req.user.sessionsValidFrom && decoded.iat && decoded.iat * 1000 < req.user.sessionsValidFrom.getTime()) {
      return res.status(401).json({ message: 'Session ended. Please log in again.', authExpired: true });
    }
    // A 30 day token with nothing to renew it means every person is thrown back to the sign-in
    // screen a month after they signed in, in the middle of whatever they were doing, which is
    // what happened on the owner's phone mid-capture. A token past a third of its life is now
    // quietly replaced on any authenticated request: the client stores the new one and nobody is
    // logged out for still being here. Signing out, a password change and log out of all devices
    // still end a session at once, because each moves sessionsValidFrom or clears the token.
    if (decoded.iat && Date.now() - decoded.iat * 1000 > 10 * 86400000) {
      res.set('X-Refreshed-Token', jwt.sign({ userId: String(req.user._id) }, JWT_SECRET, { expiresIn: '30d' }));
    }
    // When the user was last in the app (for the "not opened in 5 days" nudge and the
    // active-user metrics). At most one write an hour or at the first visit of a Lagos
    // day, and never in the way of the request.
    const last = req.user.lastActiveAt;
    const today = metrics.lagosDay(new Date());
    // Which client and build this is, for announcement targeting; written only when it changes.
    const seenClient = clientOf(req);
    const seenVersion = String(req.get('x-app-version') || '').trim().slice(0, 20);
    if ((seenClient && seenClient !== req.user.lastClient) || (/^\d+(\.\d+){0,3}$/.test(seenVersion) && seenVersion !== req.user.lastAppVersion)) {
      const set = {};
      if (seenClient) set.lastClient = seenClient;
      if (/^\d+(\.\d+){0,3}$/.test(seenVersion)) set.lastAppVersion = seenVersion;
      User.updateOne({ _id: req.user._id }, { $set: set }).catch(() => {});
    }
    if (!last || Date.now() - last.getTime() > 3600000 || metrics.lagosDay(last) !== today) {
      User.updateOne({ _id: req.user._id }, { $set: { lastActiveAt: new Date() } }).catch(() => {});
      ActivityDay.updateOne({ userId: req.user._id, day: today }, { $setOnInsert: { userId: req.user._id, day: today } }, { upsert: true }).catch(() => {});
    }
    next();
  } catch (error) {
    // expired or invalid token - flag it so the client can send the user to login
    const expired = error.name === 'TokenExpiredError';
    res.status(401).json({ message: expired ? 'Session expired. Please log in again.' : 'Token invalid', authExpired: true });
  }
};

const superAdminAuth = async (req, res, next) => {
  try {
    if (req.user.role !== 'superadmin') return res.status(403).json({ message: 'Access denied. Superadmin only.' });
    // Every admin-gated request touches other users' data in some form
    // (a list, a lookup, a change), so log it here once rather than at each
    // of the 30+ routes this guards.
    AdminAccessLog.create({
      adminId: req.user._id, adminEmail: req.user.email, method: req.method, path: req.baseUrl + req.path,
      targetUserId: mongoose.isValidObjectId(req.params?.id) ? req.params.id : null,
    }).catch((e) => console.error('[admin-access-log]', e.message));
    next();
  } catch (error) { res.status(403).json({ message: 'Access denied' }); }
};

// Newsletter composer access: superadmins, or a user flagged newsletterEditor. Lets you
// hand the newsletter to someone without giving them the whole admin panel.
const newsletterAuth = async (req, res, next) => {
  try {
    if (req.user.role === 'superadmin' || req.user.newsletterEditor) return next();
    return res.status(403).json({ message: 'Access denied. Newsletter access only.' });
  } catch (error) { res.status(403).json({ message: 'Access denied' }); }
};

// --------------------------
// Multer configuration
// --------------------------
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB cap
  fileFilter: (req, file, cb) => {
    const ext = (file.originalname.split('.').pop() || '').toLowerCase();
    if (['csv', 'pdf', 'xls', 'xlsx'].includes(ext)) cb(null, true);
    else cb(new Error('Unsupported file type. Please upload a CSV, Excel, or PDF file.'));
  },
});

// Run multer for a single "file" field and turn its errors into clean 400s
// (otherwise size/type errors fall through to the generic 500 handler).
const uploadSingle = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE'
        ? 'File too large. Maximum size is 15 MB.'
        : (err.message || 'File upload failed.');
      return res.status(400).json({ message: msg });
    }
    next();
  });
};

// --------------------------
// API Routes
// --------------------------

// Health & test
// Cheap liveness check for the host's health probe: no database call, so a slow Mongo
// never makes the host restart a working server. /api/health below also checks the DB.
app.get('/health', (req, res) => res.json({ status: 'OK' }));
app.get('/api/health', async (req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    // Which commit is actually serving. Twice now a fix has been pushed and then
    // tested against a server that had not picked it up yet, with no way to tell
    // from outside. Render sets RENDER_GIT_COMMIT on every deploy.
    const version = (process.env.RENDER_GIT_COMMIT || '').slice(0, 7);
    res.json({ status: 'OK', database: 'Connected', version, timestamp: new Date().toISOString() });
  } catch { res.status(503).json({ status: 'Error', database: 'Disconnected' }); }
});

// Minimum/recommended app version and the signed remote parser rules (13.12).
// Public: a client checks this before signing in, including on a build too old
// to hold a valid session. Config values are env-driven so a version bump or a
// new parser rule ships without a server redeploy; APP_MIN_VERSION unset means
// nothing is ever blocked (never fail closed on a missing env var).
const REMOTE_PARSER_RULES = require('./data/remoteParserRules.json');
const rulesSigningSecret = () => process.env.RULES_SIGNING_SECRET || JWT_SECRET;
app.get('/api/app-config', (req, res) => {
  const minVersion = process.env.APP_MIN_VERSION || '';
  const recommendedVersion = process.env.APP_RECOMMENDED_VERSION || '';
  const catalogueVersion = Number(process.env.CATALOGUE_VERSION) || 1;
  const payload = remoteRules.buildSignedPayload({
    rulesVersion: REMOTE_PARSER_RULES.version || 1,
    catalogueVersion,
    rules: REMOTE_PARSER_RULES.rules || [],
  }, rulesSigningSecret());
  res.json({ minVersion, recommendedVersion, ...payload });
});

// Auth
// ── Invite codes (Round 13 Part G, lib/invite.js) ─────────────────────────────
// A code is attached to a new account only when it is real and belongs to someone else. Anything
// else is quietly ignored: a bad code must never stop a person signing up.
const invite = require('./lib/invite');
const inviteOpenSchema = new mongoose.Schema({
  code: { type: String, required: true },
  key:  { type: String, required: true },   // salted hash of visitor + day, never the raw address
  day:  { type: String, required: true },
  at:   { type: Date, default: Date.now, expires: 60 * 60 * 24 * 400 },
});
inviteOpenSchema.index({ code: 1, key: 1 }, { unique: true });
const InviteOpen = mongoose.model('InviteOpen', inviteOpenSchema);
async function validInviteCode(raw, newEmail) {
  const code = invite.normalise(raw);
  if (!code) return '';
  const owner = await User.findOne({ inviteCode: code }).select('email').lean();
  return owner && invite.canAttach({ code, ownerEmail: owner.email, newEmail }) ? code : '';
}
async function ensureInviteCode(userId) {
  const u = await User.findById(userId).select('inviteCode').lean();
  if (u && u.inviteCode) return u.inviteCode;
  for (let i = 0; i < 6; i += 1) {
    const code = invite.generate();
    try {
      const r = await User.updateOne({ _id: userId, $or: [{ inviteCode: { $exists: false } }, { inviteCode: null }] }, { $set: { inviteCode: code } });
      if (r.modifiedCount) return code;
      const again = await User.findById(userId).select('inviteCode').lean();   // another request won the race
      if (again && again.inviteCode) return again.inviteCode;
    } catch (e) { if (e.code !== 11000) throw e; }   // duplicate code: draw again
  }
  throw new Error('could not make an invite code');
}
app.get('/api/me/invite', auth, async (req, res) => {
  try {
    const code = await ensureInviteCode(req.user._id);
    const [opens, signups] = await Promise.all([InviteOpen.countDocuments({ code }), User.countDocuments({ invitedByCode: code })]);
    // `installs` is deliberately absent: the app cannot be told which link brought it (see lib/invite.js).
    res.json({ code, link: `${PUBLIC_API_URL}/i/${code}`, opens, signups });
  } catch (e) { console.error('[me/invite]', e.message); res.status(500).json({ message: 'Server error' }); }
});
// The link people tap. Counts one open per visitor per day, then sends them to the download page
// with the code in the address so the sign-up form can pick it up. Never an error page.
app.get('/i/:code', rateLimit({ windowMs: 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false }), async (req, res) => {
  const code = invite.normalise(req.params.code);
  const dest = `${SITE_URL}/download${code ? `?invite=${code}` : ''}`;
  try {
    if (code && await User.exists({ inviteCode: code })) {
      const day = invite.dayStamp();
      const key = invite.openKey({ code, ip: req.ip, ua: req.get('user-agent'), day, salt: JWT_SECRET });
      await InviteOpen.updateOne({ code, key }, { $setOnInsert: { code, key, day } }, { upsert: true }).catch(() => {});
    }
  } catch { /* counting must never block the redirect */ }
  res.redirect(302, dest);
});

app.post('/api/register', authLimiter, async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    // Phone is now required at sign-up.
    const cleanPhone = (phone || '').toString().trim();
    if (!name || !email || !password || !cleanPhone) {
      return res.status(400).json({ message: 'Name, email, phone and password are all required' });
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      return res.status(400).json({ message: 'Enter a valid phone number' });
    }
    if (passwordProblem(password)) return res.status(400).json({ message: passwordProblem(password) });
    const cleanEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) return res.status(400).json({ message: 'User already exists' });
    const invitedByCode = await validInviteCode(req.body.inviteCode, cleanEmail);
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // The account is created ONLY after the email code is confirmed. Until then
    // the sign-up lives in PendingRegistration (auto-expiring); verify-login-otp
    // promotes it to a real User. If email isn't configured, fall back to
    // creating the account immediately so sign-up still works.
    if (emailConfigured()) {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      await PendingRegistration.findOneAndUpdate(
        { email: cleanEmail },
        {
          email: cleanEmail, name, phone: cleanPhone.slice(0, 20), password: hashedPassword, invitedByCode,
          otpHash: hashToken(otp), otpExpiry: new Date(Date.now() + 15 * 60 * 1000), createdAt: new Date(),
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      sendEmail({
        to: cleanEmail,
        subject: 'Verify your Automonie email',
        text: `Welcome to Automonie! Your verification code is ${otp}. It expires in 15 minutes.`,
        html: `<p>Welcome to Automonie! Your verification code is <strong style="font-size:20px">${otp}</strong>.</p><p>It expires in 15 minutes.</p>`,
      }).catch((e) => console.error('[register-verify] email failed:', e.message));
      return res.status(201).json({ otpRequired: true, email: cleanEmail });
    }
    const user = new User({ name, email: cleanEmail, password: hashedPassword, phone: cleanPhone.slice(0, 20), emailVerified: true, signupClient: clientOf(req), invitedByCode });
    await user.save();
    recordConsent(user._id, 'terms', 'granted', { source: clientOf(req) || 'web' });
    recordConsent(user._id, 'privacy', 'granted', { source: clientOf(req) || 'web' });
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '30d' });
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, newsletterEditor: !!user.newsletterEditor, betaTester: !!user.betaTester, onboarded: user.onboarded } });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    // New accounts must verify their email before signing in (we email a fresh
    // code and reuse the OTP verify flow). Existing accounts predate this field
    // (undefined) and are treated as already verified.
    if (user.emailVerified === false) {
      if (emailConfigured()) {
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        user.loginOtpHash = hashToken(otp);
        user.loginOtpExpiry = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();
        sendEmail({
          to: user.email,
          subject: 'Verify your Automonie email',
          text: `Your verification code is ${otp}. It expires in 15 minutes.`,
          html: `<p>Your verification code is <strong style="font-size:20px">${otp}</strong>.</p><p>It expires in 15 minutes.</p>`,
        }).catch((e) => console.error('[login-verify] email failed:', e.message));
        return res.json({ otpRequired: true, email: user.email });
      }
      user.emailVerified = true; // email not configured → don't lock them out
    }

    user.lastLogin = new Date();
    await user.save();
    logSecurityEvent(user._id, 'login', req);
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, newsletterEditor: !!user.newsletterEditor, betaTester: !!user.betaTester, onboarded: user.onboarded } });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});

// Step 2 of 2FA login: verify the emailed OTP and issue the token.
app.post('/api/verify-login-otp', authLimiter, async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: 'Email and code are required' });
    const cleanEmail = email.toLowerCase().trim();
    const code = String(otp).trim();

    const user = await User.findOne({ email: cleanEmail });
    if (user) {
      // Existing account: 2FA login, or a legacy unverified account confirming.
      if (!user.loginOtpHash || !user.loginOtpExpiry) return res.status(400).json({ message: 'No pending verification. Please sign in again.' });
      if (user.loginOtpExpiry < new Date()) return res.status(400).json({ message: 'Code expired. Please sign in again.' });
      if (user.loginOtpHash !== hashToken(code)) return res.status(400).json({ message: 'Incorrect code' });
      user.loginOtpHash = undefined;
      user.loginOtpExpiry = undefined;
      user.emailVerified = true;
      user.lastLogin = new Date();
      await user.save();
      logSecurityEvent(user._id, 'login', req);
      const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '30d' });
      return res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, newsletterEditor: !!user.newsletterEditor, betaTester: !!user.betaTester, onboarded: user.onboarded } });
    }

    // No account yet → this code confirms a sign-up. Promote the pending record
    // into a real User now (this is where account creation actually happens).
    const pending = await PendingRegistration.findOne({ email: cleanEmail });
    if (!pending) return res.status(400).json({ message: 'No pending verification. Please sign in again.' });
    if (pending.otpExpiry < new Date()) return res.status(400).json({ message: 'Code expired. Please sign up again.' });
    if (pending.otpHash !== hashToken(code)) return res.status(400).json({ message: 'Incorrect code' });
    const created = new User({ name: pending.name, email: pending.email, password: pending.password, phone: pending.phone, emailVerified: true, lastLogin: new Date(), signupClient: clientOf(req), invitedByCode: pending.invitedByCode || '' });
    await created.save();
    recordConsent(created._id, 'terms', 'granted', { source: clientOf(req) || 'web' });
    recordConsent(created._id, 'privacy', 'granted', { source: clientOf(req) || 'web' });
    logSecurityEvent(created._id, 'login', req);
    await PendingRegistration.deleteOne({ _id: pending._id });
    const token = jwt.sign({ userId: created._id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: created._id, name: created.name, email: created.email, role: created.role, onboarded: created.onboarded } });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});

// Resend the email-verification code for an unverified account.
app.post('/api/resend-verification', authLimiter, async (req, res) => {
  try {
    const cleanEmail = (req.body.email || '').toLowerCase().trim();
    if (cleanEmail && emailConfigured()) {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      const expiry = new Date(Date.now() + 15 * 60 * 1000);
      const user = await User.findOne({ email: cleanEmail });
      if (user && user.emailVerified === false) {
        user.loginOtpHash = hashToken(otp);
        user.loginOtpExpiry = expiry;
        await user.save();
        sendEmail({ to: cleanEmail, subject: 'Verify your Automonie email', text: `Your verification code is ${otp}. It expires in 15 minutes.`, html: `<p>Your verification code is <strong style="font-size:20px">${otp}</strong>.</p><p>It expires in 15 minutes.</p>` }).catch(() => {});
      } else if (!user) {
        const pending = await PendingRegistration.findOne({ email: cleanEmail });
        if (pending) {
          pending.otpHash = hashToken(otp);
          pending.otpExpiry = expiry;
          await pending.save();
          sendEmail({ to: cleanEmail, subject: 'Verify your Automonie email', text: `Your verification code is ${otp}. It expires in 15 minutes.`, html: `<p>Your verification code is <strong style="font-size:20px">${otp}</strong>.</p><p>It expires in 15 minutes.</p>` }).catch(() => {});
        }
      }
    }
    res.json({ message: 'If that account needs verification, a new code has been sent.' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Google sign-in (keys-pending). Verifies a Google ID token, then finds or
// creates the matching user and issues our JWT. Configure by setting
// GOOGLE_CLIENT_IDS (comma-separated web/android/ios client IDs) on the server.
const { OAuth2Client } = require('google-auth-library');
const GOOGLE_CLIENT_IDS = (process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || '')
  .split(',').map((s) => s.trim()).filter(Boolean);
const googleClient = new OAuth2Client();
app.post('/api/auth/google', authLimiter, async (req, res) => {
  try {
    if (GOOGLE_CLIENT_IDS.length === 0) {
      return res.status(503).json({ message: 'Google sign-in is not configured yet.' });
    }
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ message: 'Missing Google credential' });

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_IDS });
      payload = ticket.getPayload();
    } catch (e) {
      return res.status(401).json({ message: 'Could not verify your Google sign-in. Try again.' });
    }
    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({ message: 'Your Google email could not be verified.' });
    }

    const email = payload.email.toLowerCase().trim();
    let user = await User.findOne({ email });
    if (!user) {
      const randomPw = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), await bcrypt.genSalt(10));
      user = new User({
        name: payload.name || email.split('@')[0],
        email,
        password: randomPw,
        googleId: payload.sub,
        signupClient: clientOf(req),
        invitedByCode: await validInviteCode(req.body.inviteCode, email),
      });
    } else if (!user.googleId) {
      user.googleId = payload.sub;
    }
    const isNewUser = user.isNew;
    user.lastLogin = new Date();
    await user.save();
    if (isNewUser) {
      recordConsent(user._id, 'terms', 'granted', { source: clientOf(req) || 'web' });
      recordConsent(user._id, 'privacy', 'granted', { source: clientOf(req) || 'web' });
    }
    logSecurityEvent(user._id, 'login', req);

    // Google itself is the strong factor, so we skip our email OTP here.
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, newsletterEditor: !!user.newsletterEditor, betaTester: !!user.betaTester, onboarded: user.onboarded } });
  } catch (error) {
    console.error('[google-auth]', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// Current user's profile
app.get('/api/me', auth, async (req, res) => {
  const u = req.user;
  const ent = plans.entitlement(u);
  res.json({
    ...trialOut(u, ent),
    id: u._id, name: u.name, email: u.email, role: u.role,
    newsletterEditor: !!u.newsletterEditor,
    betaTester: !!u.betaTester,
    productEmails: !!u.productEmails,
    plan: u.plan || 'free',
    // What the user can use right now (trial and Student included), and its name.
    tier: ent.tier, tierName: ent.name,
    phone: u.phone || '', monthlyIncome: u.monthlyIncome || 0,
    primaryGoal: u.primaryGoal || '', emailAlerts: u.emailAlerts !== false,
    twoFactorEnabled: !!u.twoFactorEnabled,
    onboarded: !!u.onboarded, lastLogin: u.lastLogin || null,
    birthdayDay: u.birthdayDay || null, birthdayMonth: u.birthdayMonth || null, birthdayEmails: u.birthdayEmails !== false, audience: u.audience || '',
    incomeProfile: u.incomeProfile || '',
    trainingOptOut: !!u.trainingOptOut,
    seenTips: u.seenTips || [],
  });
});

// First-time tips: mark one as seen (it never shows again, on any device), or clear
// them all to see the tips again.
app.post('/api/me/tips', auth, async (req, res) => {
  try {
    const id = (req.body?.id || '').toString().trim();
    if (!/^[a-z0-9:_-]{1,60}$/i.test(id)) return res.status(400).json({ message: 'Bad tip id' });
    await User.updateOne({ _id: req.user._id }, { $addToSet: { seenTips: id } });
    res.json({ ok: true });
  } catch (e) { console.error('[me/tips]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/me/tips', auth, async (req, res) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $set: { seenTips: [] } });
    res.json({ ok: true });
  } catch (e) { console.error('[me/tips]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Help Centre (round9 B2). Content comes from helpContent.js (Sanity when an owner
// has set it up, else backend/data/help.json) - one source for the app, admin and
// automonie.com/help. `sections` is kept alongside `categories`/`articles` so older
// clients still on the flat shape keep working during rollout.
app.get('/api/help', auth, async (req, res) => {
  try {
    const articles = await helpContent.getArticles();
    trackEvent('help_opened', { userId: req.user._id, properties: { source: req.query.source || '' }, platform: req.query.platform || 'web' });
    res.json({ categories: helpContent.CATEGORIES, articles, sections: articles.map((a) => ({ id: a.slug, title: a.title, summary: a.summary, videoUrl: a.videoUrl, steps: a.steps })) });
  } catch (e) { console.error('[help]', e.message); res.status(500).json({ message: 'Could not load help.' }); }
});

// Search, with a small Nigerian-phrasing synonym map (helpContent.js). Logs
// help_search_no_result when nothing scores, so B4's weekly report can surface
// real gaps in the articles.
app.get('/api/help/search', auth, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 200);
    const results = q ? await helpContent.searchArticles(q) : [];
    if (q && !results.length) trackEvent('help_search_no_result', { userId: req.user._id, properties: { query: q } });
    res.json({ query: q, results });
  } catch (e) { console.error('[help/search]', e.message); res.status(500).json({ message: 'Search failed.' }); }
});

// "Did this help? Yes / No" on an article.
app.post('/api/help/:slug/vote', auth, async (req, res) => {
  try {
    const helpful = !!req.body.helpful;
    const article = await helpContent.getArticleBySlug(req.params.slug);
    if (!article) return res.status(404).json({ message: 'Article not found' });
    await HelpArticleStat.updateOne(
      { slug: req.params.slug },
      { $inc: helpful ? { helpfulYes: 1 } : { helpfulNo: 1 } },
      { upsert: true },
    );
    trackEvent('help_article_helpful', { userId: req.user._id, properties: { slug: req.params.slug, helpful } });
    res.json({ ok: true });
  } catch (e) { console.error('[help/vote]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// A single place for other screens' app events (B4): help_opened (with a `source`
// screen name), help_article_viewed, support_contacted. Restricted to the fixed
// event allow-list in trackEvent, so this can't become a free-form log sink.
app.post('/api/analytics/track', auth, async (req, res) => {
  const name = String(req.body?.name || '');
  if (!ALLOWED_ANALYTICS_EVENTS.has(name)) return res.status(400).json({ message: 'Unknown event' });
  trackEvent(name, { userId: req.user._id, properties: req.body?.properties || {}, platform: req.body?.platform || 'web' });
  res.json({ ok: true });
});

// Support's "we usually reply within X hours" line, and whether WhatsApp support
// is live, read from env so it can change without a release.
app.get('/api/support/info', auth, (req, res) => {
  const number = process.env.WHATSAPP_SUPPORT_NUMBER || '';
  res.json({
    responseHours: Number(process.env.SUPPORT_RESPONSE_HOURS || 24),
    hours: process.env.SUPPORT_HOURS_TEXT || '9am to 9pm, every day',
    whatsapp: number ? { enabled: true, link: `https://wa.me/${number.replace(/[^0-9]/g, '')}` } : { enabled: false, link: '' },
  });
});

// Opt in / out of the beta testers program. Returns the beta community link on opt-in.
app.patch('/api/me/beta', auth, async (req, res) => {
  try {
    const on = !!req.body.enabled;
    await User.updateOne({ _id: req.user._id }, { $set: { betaTester: on } });
    recordConsent(req.user._id, 'beta', on ? 'granted' : 'revoked', { source: clientOf(req) || 'web' });
    res.json({ ok: true, betaTester: on, groupUrl: on ? WHATSAPP_CHANNEL_URL : '' });
  } catch (e) { console.error('[me/beta]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Send in-app feedback (bug / idea / praise). Any signed-in user.
app.post('/api/feedback', auth, async (req, res) => {
  try {
    const message = String(req.body.message || '').trim().slice(0, 4000);
    if (message.length < 3) return res.status(400).json({ message: 'Please write a little more.' });
    const kinds = ['bug', 'idea', 'praise', 'other'];
    const kind = kinds.includes(req.body.kind) ? req.body.kind : 'other';
    await Feedback.create({
      userId: req.user._id, email: req.user.email, name: req.user.name, kind, message,
      platform: String(req.body.platform || '').slice(0, 20),
      appVersion: String(req.body.appVersion || '').slice(0, 20),
      betaTester: !!req.user.betaTester,
    });
    res.json({ ok: true, message: 'Thank you. Your feedback is in.' });
  } catch (e) { console.error('[feedback]', e.message); res.status(500).json({ message: 'Could not send feedback.' }); }
});

// Admin: read recent feedback (newest first), with an open/handled count.
app.get('/api/admin/feedback', auth, superAdminAuth, async (req, res) => {
  try {
    const items = await Feedback.find({}).sort({ createdAt: -1 }).limit(300).lean();
    res.json({ items, open: items.filter((f) => !f.handled).length });
  } catch (e) { console.error('[admin/feedback]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Admin: mark a feedback item handled / re-open it.
app.patch('/api/admin/feedback/:id', auth, superAdminAuth, async (req, res) => {
  try {
    const handled = !!req.body.handled;
    const f = await Feedback.findByIdAndUpdate(req.params.id, { $set: { handled } }, { new: true }).lean();
    if (!f) return res.status(404).json({ message: 'Not found' });
    res.json({ ok: true, id: f._id, handled: f.handled });
  } catch (e) { console.error('[admin/feedback/patch]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The Plus trial for the clients' chip: days left while it runs, or that it ended
// (only for someone who never paid).
const trialOut = (u, ent) => ({
  trialDaysLeft: ent.source === 'trial' ? plans.daysLeft(ent.until) : null,
  trialEnded: ent.source === 'none' && !!ent.trialEndsAt && ent.trialEndsAt < new Date() && !u.planEverPaid,
});

// Pro / billing status for the client paywall. checkoutAvailable is false until
// Paystack subscription billing is wired: the gate is real regardless, and flips
// the moment a user's plan becomes 'pro'.
app.get('/api/billing/status', auth, async (req, res) => {
  const ps = req.user.proSub || {};
  const cfg = plans.config();
  const ent = plans.entitlement(req.user, new Date(), cfg);
  const playAccountId = googlePlay.configured() ? await playAccountIdFor(req.user).catch(() => '') : '';
  res.json({
    plan: req.user.plan || 'free',
    tier: ent.tier, tierName: ent.name, source: ent.source,
    ...trialOut(req.user, ent),
    isPro: isPro(req.user),
    paywall: cfg.paywall,
    priceNaira: cfg.plusPrice,
    features: plans.PLUS_FEATURES.map((f) => plans.FEATURE_LABELS[f]),
    plans: plans.catalog(cfg),
    student: studentOut(req.user),
    planExpiry: req.user.planExpiry || null,
    checkoutAvailable: proCheckoutReady(),
    // The Play Store app buys through Google Play: its product ids and the account id
    // it must send with a purchase.
    play: playAccountId ? {
      products: Object.fromEntries(Object.entries(googlePlay.config().products).map(([sku, code]) => [code, sku])),
      accountId: playAccountId,
      source: !!req.user.playToken,
    } : null,
    autoRenew: !!ps.autoRenew,
    card: ps.last4 ? { last4: ps.last4, cardType: ps.cardType || '' } : null,
  });
});

// Update profile / onboarding fields
app.put('/api/me', auth, async (req, res) => {
  try {
    const { name, phone, monthlyIncome, primaryGoal, emailAlerts, productEmails, onboarded, twoFactorEnabled, birthdayDay, birthdayMonth, birthdayEmails, audience, incomeProfile } = req.body;
    const u = req.user;
    // Birthday: both numbers together, a real date, or both empty to clear it.
    let birthdayChanged = false;
    if (birthdayDay !== undefined || birthdayMonth !== undefined) {
      if ((birthdayDay === null || birthdayDay === '') && (birthdayMonth === null || birthdayMonth === '')) {
        u.birthdayDay = undefined; u.birthdayMonth = undefined; birthdayChanged = true;
      } else {
        const bd = birthday.clean(birthdayDay, birthdayMonth);
        if (!bd) return res.status(400).json({ message: 'That is not a real day and month.' });
        u.birthdayDay = bd.day; u.birthdayMonth = bd.month; birthdayChanged = true;
      }
    }
    if (birthdayEmails !== undefined) u.birthdayEmails = !!birthdayEmails;
    if (audience !== undefined) u.audience = ['student', 'corper'].includes(audience) ? audience : '';
    if (incomeProfile !== undefined) u.incomeProfile = ['salaried', 'hustling'].includes(incomeProfile) ? incomeProfile : '';
    if (name !== undefined && name.trim()) u.name = name.trim();
    if (phone !== undefined) u.phone = phone.toString().slice(0, 20);
    if (monthlyIncome !== undefined) u.monthlyIncome = Math.max(0, parseFloat(monthlyIncome) || 0);
    if (primaryGoal !== undefined) u.primaryGoal = primaryGoal.toString().slice(0, 100);
    if (emailAlerts !== undefined) u.emailAlerts = !!emailAlerts;
    if (productEmails !== undefined) u.productEmails = !!productEmails;
    if (twoFactorEnabled !== undefined) u.twoFactorEnabled = !!twoFactorEnabled;
    if (onboarded !== undefined) u.onboarded = !!onboarded;
    await u.save();
    if (birthdayChanged || birthdayEmails !== undefined) syncBirthdayToBrevo(u).catch(() => {});
    res.json({ id: u._id, name: u.name, email: u.email, role: u.role, phone: u.phone, monthlyIncome: u.monthlyIncome, primaryGoal: u.primaryGoal, emailAlerts: u.emailAlerts, productEmails: !!u.productEmails, twoFactorEnabled: u.twoFactorEnabled, onboarded: u.onboarded, birthdayDay: u.birthdayDay || null, birthdayMonth: u.birthdayMonth || null, birthdayEmails: u.birthdayEmails !== false, audience: u.audience || '', incomeProfile: u.incomeProfile || '' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Change password (while logged in)
app.post('/api/change-password', sensitiveLimiter, auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Current and new password are required' });
    if (passwordProblem(newPassword)) return res.status(400).json({ message: passwordProblem(newPassword) });
    const acct = await User.findById(req.user._id).select('+password');
    if (!acct) return res.status(404).json({ message: 'Account not found' });
    const ok = await bcrypt.compare(currentPassword, acct.password);
    if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });
    acct.password = await bcrypt.hash(newPassword, await bcrypt.genSalt(10));
    acct.sessionsValidFrom = new Date(); // sign out other sessions on password change
    await acct.save();
    logSecurityEvent(acct._id, 'password_change', req);
    res.json({ message: 'Password changed successfully.' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Change email (requires current password; enforces uniqueness)
app.post('/api/change-email', sensitiveLimiter, auth, async (req, res) => {
  try {
    const { password, newEmail } = req.body;
    const email = (newEmail || '').toLowerCase().trim();
    if (!password || !email) return res.status(400).json({ message: 'Password and new email are required' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
    const acct = await User.findById(req.user._id).select('+password');
    const ok = acct && await bcrypt.compare(password, acct.password);
    if (!ok) return res.status(400).json({ message: 'Password is incorrect' });
    const taken = await User.findOne({ email, _id: { $ne: req.user._id } });
    if (taken) return res.status(400).json({ message: 'That email is already in use' });
    req.user.email = email;
    await req.user.save();
    res.json({ message: 'Email updated.', email });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Log out of all devices (invalidate every existing token)
app.post('/api/logout-all', auth, async (req, res) => {
  try {
    req.user.sessionsValidFrom = new Date();
    await req.user.save();
    logSecurityEvent(req.user._id, 'logout_all', req);
    res.json({ message: 'Logged out of all devices.' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Collections from retired features (wallet, auto-savings, debts, bill payments).
// Their models are gone, but older accounts may still hold rows, so export and
// deletion reach them by collection name.
const LEGACY_USER_COLLECTIONS = ['wallets', 'wallettransactions', 'savingsrules', 'debts', 'billpayments'];
const legacyRows = async (userId) => {
  const out = {};
  for (const name of LEGACY_USER_COLLECTIONS) {
    const rows = await mongoose.connection.collection(name).find({ userId }).toArray().catch(() => []);
    if (rows.length) out[name] = rows;
  }
  return out;
};

// Remove everything we hold about a user. ProPayment rows stay: they are payment
// records we must retain for accounting.
async function deleteUserData(userId, email) {
  const uid = new mongoose.Types.ObjectId(String(userId));
  await Promise.all([
    Transaction, Budget, Goal, Subscription, RecurringBill, LearnedCategory, ParseCorrection,
    SupportTicket, Notification, TransferRoute, UserAccount, Contact, SenderTag, ReconLog,
    Feedback, Activity, DismissedDetection, KeptPair, NudgeLog, StudentReview, PendingAlert, CorrectionEvent, AiChat,
    Consent, SecurityEvent, CustomCategory, CategoryMergeUndo, MerchantNameRule,
    // Found missing while reviewing round 6's Block 4/5/10 sweep commits: these all
    // carry a real userId and were never added here when they were built.
    ActionSkip, ActionAnswer, AnswerTally, HoldObservation, OwedToMe, DollarFunding, ProductEvent,
    // 16 Nov 2026, found while writing the Play Data safety answers: these rows carry a
    // userId, so leaving them behind contradicted "data can be deleted" on the form.
    // AnalyticsEvent also holds anonymous rows (userId null) from the public site;
    // deleting by userId leaves those alone, which is what we want.
    AnalyticsEvent,
  ].map((M) => M.deleteMany({ userId: uid })));
  // Deliberately NOT deleted, and disclosed as such: ProPayment, PlayPurchase and the
  // bill purchases that carry a VTpass requestId. They are payment records kept for
  // accounting, refunds and subscription disputes, which is a lawful retention reason
  // and the one exception the Data safety answer names.
  await ActivityDay.deleteMany({ userId: uid });
  // 'billpayments' also holds the current bill purchases (they carry a VTpass
  // requestId). Those are payment records kept for accounting and refunds, like
  // ProPayment; only the retired feature's rows are deleted.
  await Promise.all(LEGACY_USER_COLLECTIONS.map((name) =>
    mongoose.connection.collection(name).deleteMany(name === 'billpayments' ? { userId: uid, requestId: { $exists: false } } : { userId: uid }).catch(() => null)));
  if (email) {
    await Waitlist.deleteMany({ email });
    await PendingRegistration.deleteMany({ email });
  }
  await User.deleteOne({ _id: uid });
}

// Export all of the user's data. "Download my data" (14): JSON by default
// (the full record), or ?format=csv for just the transactions, matching the
// portability promise in the privacy policy ("You can export your
// transactions from the Service").
app.get('/api/me/export', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const [transactions, budgets, goals, subscriptions, bills, accounts, contacts, tickets, consents, legacy] = await Promise.all([
      Transaction.find({ userId: uid }).lean(),
      Budget.find({ userId: uid }).lean(),
      Goal.find({ userId: uid }).lean(),
      Subscription.find({ userId: uid }).lean(),
      RecurringBill.find({ userId: uid }).lean(),
      UserAccount.find({ userId: uid }).lean(),
      Contact.find({ userId: uid }).lean(),
      SupportTicket.find({ userId: uid }).lean(),
      Consent.find({ userId: uid }).sort({ createdAt: 1 }).lean(),
      legacyRows(uid),
    ]);
    if (String(req.query.format || '').toLowerCase() === 'csv') {
      res.set('Content-Type', 'text/csv; charset=utf-8');
      res.set('Content-Disposition', 'attachment; filename="automonie-transactions.csv"');
      return res.send(compliance.transactionsToCSV(transactions));
    }
    res.json({
      exportedAt: new Date().toISOString(),
      profile: { name: req.user.name, email: req.user.email, phone: req.user.phone, monthlyIncome: req.user.monthlyIncome, primaryGoal: req.user.primaryGoal },
      transactions, budgets, goals, subscriptions, bills, accounts, contacts, supportTickets: tickets, consents,
      ...(Object.keys(legacy).length ? { legacy } : {}),
    });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Consent history alone (14): what and when, for a future "Privacy and data" screen.
app.get('/api/me/consents', auth, async (req, res) => {
  try {
    const consents = await Consent.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ consents });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Delete account and all associated data (requires current password)
app.delete('/api/me', sensitiveLimiter, auth, async (req, res) => {
  try {
    const { password } = req.body || {};
    if (!password) return res.status(400).json({ message: 'Password is required to delete your account' });
    const acct = await User.findById(req.user._id).select('+password');
    const ok = acct && await bcrypt.compare(password, acct.password);
    if (!ok) return res.status(400).json({ message: 'Password is incorrect' });
    await deleteUserData(req.user._id, req.user.email);
    sendDeletedEmail(req.user.email, req.user.name).catch((e) => console.error('[delete-account] confirmation email failed:', e.message));
    res.json({ message: 'Your account and all data have been deleted.' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Account deletion without the app (www.automonie.com/delete-account, which Google
// Play requires). Anyone can ask, so nothing is deleted until the owner of the
// email clicks a one-time link (hashed, 24 hours). The optional reason is kept
// without the email so we can learn why people leave.
const deletionRequestSchema = new mongoose.Schema({
  email:     { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  reason:    { type: String, default: '' },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });
deletionRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const DeletionRequest = mongoose.model('DeletionRequest', deletionRequestSchema);
const deletionReasonSchema = new mongoose.Schema({
  reason:     { type: String, default: '' },
  hadAccount: { type: Boolean, default: false },
  via:        { type: String, enum: ['web', 'app'], default: 'web' },
}, { timestamps: true });
const DeletionReason = mongoose.model('DeletionReason', deletionReasonSchema);
const SITE_URL = (process.env.SITE_URL || 'https://www.automonie.com').replace(/\/$/, '');

const sendDeletedEmail = async (to, name) => {
  if (!emailConfigured()) return false;
  const firstName = name ? String(name).split(' ')[0] : '';
  const hi = firstName ? `Hi ${firstName},` : 'Hi,';
  const hiHtml = firstName ? `Hi ${escapeHtml(firstName)},` : 'Hi,';
  await sendEmail({
    to,
    subject: 'Your Automonie account has been deleted',
    text: `${hi}\n\nYour Automonie account and its data (transactions, budgets, goals, bills, accounts, contacts and settings) have been deleted. Copies in our routine backups are overwritten within 90 days. Payment records we must keep by law are retained.\n\nIf you didn't ask for this, reply to this email straight away.\n\nThe Automonie team`,
    html: `<p>${hiHtml}</p><p>Your Automonie account and its data (transactions, budgets, goals, bills, accounts, contacts and settings) have been deleted. Copies in our routine backups are overwritten within 90 days. Payment records we must keep by law are retained.</p><p>If you didn't ask for this, reply to this email straight away.</p><p>The Automonie team</p>`,
  });
  return true;
};

app.post('/api/account-deletion/request', authLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ message: 'Enter the email address you use for Automonie.' });
    const generic = { message: 'If that email has an Automonie account or is on our list, we have sent a link to confirm the deletion. It expires in 24 hours.' };
    const [user, listed] = await Promise.all([User.findOne({ email }).select('_id name email'), Waitlist.exists({ email })]);
    if (!user && !listed) return res.json(generic);
    const raw = crypto.randomBytes(32).toString('hex');
    await DeletionRequest.create({ email, tokenHash: hashToken(raw), reason, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) });
    const link = `${SITE_URL}/delete-account?token=${raw}`;
    if (!emailConfigured()) {
      if (process.env.NODE_ENV !== 'production') console.log(`[delete-account] (dev, email off) confirm link for ${email}: ${link}`);
      return res.json(generic);
    }
    const what = user ? 'your Automonie account and all its data' : 'your email from the Automonie waitlist and newsletter';
    sendEmail({
      to: email,
      subject: 'Confirm: delete your Automonie account',
      text: `Someone (hopefully you) asked us to delete ${what}.\n\nTo confirm, open this link within 24 hours:\n${link}\n\nThis can't be undone. If you didn't ask for this, ignore this email and nothing will change.`,
      html: `<p>Someone (hopefully you) asked us to delete ${what}.</p><p><a href="${link}">Confirm the deletion</a> (the link works for 24 hours).</p><p>This can't be undone. If you didn't ask for this, ignore this email and nothing will change.</p>`,
    }).catch((e) => console.error('[delete-account] email send failed:', e.message));
    res.json(generic);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Look up a link before confirming, so the page can say what will be deleted.
app.get('/api/account-deletion/:token', authLimiter, async (req, res) => {
  try {
    const reqDoc = await DeletionRequest.findOne({ tokenHash: hashToken(String(req.params.token)), expiresAt: { $gt: new Date() } });
    if (!reqDoc) return res.status(404).json({ message: 'This link has expired or was already used. Ask for a new one below.' });
    const hasAccount = !!(await User.exists({ email: reqDoc.email }));
    const [name, domain] = reqDoc.email.split('@');
    res.json({ email: `${name.slice(0, 2)}***@${domain}`, hasAccount });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/account-deletion/confirm', sensitiveLimiter, async (req, res) => {
  try {
    const token = String(req.body?.token || '');
    // Claim the request atomically so a double click deletes once.
    const reqDoc = token && await DeletionRequest.findOneAndDelete({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
    if (!reqDoc) return res.status(404).json({ message: 'This link has expired or was already used. Ask for a new one below.' });
    const user = await User.findOne({ email: reqDoc.email }).select('_id name email');
    if (user) await deleteUserData(user._id, user.email);
    else await Promise.all([Waitlist.deleteMany({ email: reqDoc.email }), PendingRegistration.deleteMany({ email: reqDoc.email })]);
    await DeletionRequest.deleteMany({ email: reqDoc.email });
    if (reqDoc.reason) await DeletionReason.create({ reason: reqDoc.reason, hadAccount: !!user, via: 'web' });
    if (user) sendDeletedEmail(user.email, user.name).catch((e) => console.error('[delete-account] confirmation email failed:', e.message));
    res.json({ deleted: true, hadAccount: !!user, message: user ? 'Your account and its data have been deleted.' : 'Your email has been removed from our list.' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Request a password reset link. Always responds the same way (no account
// enumeration). Stores a hashed, 1-hour token and emails the raw token's link.
app.post('/api/forgot-password', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    const generic = { message: 'If an account with that email exists, a reset link has been sent.' };

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      user.resetToken = hashToken(rawToken);
      user.resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await user.save();
      const link = `${FRONTEND_URL}/reset-password?token=${rawToken}`;
      // Fire-and-forget: never block the response on SMTP, never surface email
      // errors to the client (avoids slow requests / 500s when mail is slow).
      sendResetEmail(user.email, link).catch(e => console.error('[forgot-password] email send failed:', e.message));
      // Never return the link in the API response - that would let anyone reset
      // any account. If email isn't configured, sendResetEmail logs it server-side.
    }
    return res.json(generic);
  } catch (error) {
    console.error('[forgot-password]', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// Complete a reset using the token from the email link.
app.post('/api/reset-password', authLimiter, async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ message: 'Token and new password are required' });
    if (passwordProblem(password)) return res.status(400).json({ message: passwordProblem(password) });
    // Claim the token in one atomic step so two requests with the same link can't both win.
    const user = await User.findOneAndUpdate(
      { resetToken: hashToken(token), resetTokenExpiry: { $gt: new Date() } },
      { $unset: { resetToken: 1, resetTokenExpiry: 1 } },
      { new: true },
    );
    if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });

    user.password = await bcrypt.hash(password, await bcrypt.genSalt(10));
    // A reset often follows a compromise: end every existing session so a stolen
    // token stops working immediately (same as a normal password change).
    user.sessionsValidFrom = new Date();
    await user.save();
    logSecurityEvent(user._id, 'password_reset', req);
    res.json({ message: 'Password updated. You can now log in with your new password.' });
  } catch (error) {
    console.error('[reset-password]', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// --------------------------
// Support tickets
// --------------------------
app.post('/api/support/tickets', sensitiveLimiter, auth, async (req, res) => {
  try {
    const { subject, message, topic } = req.body;
    if (!subject || !message) return res.status(400).json({ message: 'Subject and message are required' });
    // Diagnostics (app version, phone model, OS, setup-check results, a handful of
    // recent client log lines) are attached only when the user ticked consent on
    // the form; never transactions or message content (round9 B3).
    const d = req.body.diagnostics;
    const diagnostics = (d && d.consent) ? {
      consent: true,
      appVersion: String(d.appVersion || '').slice(0, 30),
      platform: String(d.platform || '').slice(0, 20),
      phoneModel: String(d.phoneModel || '').slice(0, 60),
      osVersion: String(d.osVersion || '').slice(0, 30),
      setupCheck: d.setupCheck || null,
      recentLogs: Array.isArray(d.recentLogs) ? d.recentLogs.slice(-20).map((l) => String(l).slice(0, 300)) : [],
    } : { consent: false };
    // "Report a problem" from a specific spot (round6 Block 9): the item's own IDs
    // and source status only. rawTextIncluded is just a record of the user's choice -
    // the raw text itself, if any, is whatever the client folded into `message`.
    const c = req.body.context;
    const context = c ? {
      screen: String(c.screen || '').slice(0, 30),
      transactionId: String(c.transactionId || '').slice(0, 40),
      sourceLabel: String(c.sourceLabel || '').slice(0, 60),
      sourceStatus: String(c.sourceStatus || '').slice(0, 120),
      rawTextIncluded: !!c.rawTextIncluded,
    } : undefined;
    const ticket = await SupportTicket.create({
      userId: req.user._id,
      name: req.user.name,
      email: req.user.email,
      subject: subject.toString().slice(0, 150),
      message: message.toString().slice(0, 4000),
      topic: String(topic || '').slice(0, 60),
      source: 'form',
      diagnostics,
      ...(context ? { context } : {}),
    });
    trackEvent('support_contacted', { userId: req.user._id, properties: { topic: ticket.topic, source: 'form' } });
    // Notify superadmins of the new ticket (in-app).
    const admins = await User.find({ role: 'superadmin' }, { _id: 1 }).lean();
    await Promise.all(admins.map(a => createNotification(a._id, {
      type: 'ticket', title: 'New support ticket',
      message: `${req.user.name}: ${ticket.subject}`, link: '/admin',
    })));
    res.status(201).json(ticket);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// A user's own tickets
app.get('/api/support/tickets', auth, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Missing-payment finder (round6 Block 9, highest-value support tool): "I sent/got
// money and it's not here." Takes which bank and roughly when, checks whether a
// matching transaction already exists, and if not, diagnoses why (never connected,
// or connected but quiet) so the fix offered is the right one.
app.get('/api/support/missing-payment', auth, async (req, res) => {
  try {
    const bankCode = String(req.query.bankCode || '').toLowerCase().trim();
    if (!bankCode) return res.status(400).json({ message: 'bankCode is required' });
    const bank = BANK_REGISTRY.find((b) => b.code === bankCode);
    const bankName = bank ? bank.name : bankCode;

    // "Roughly when": a date, defaulting to today; search a 7-day window around it
    // since "roughly" is the point - most users won't know the exact day.
    const around = req.query.around ? new Date(req.query.around) : new Date();
    const from = new Date(around.getTime() - 4 * 24 * 60 * 60 * 1000);
    const to = new Date(around.getTime() + 3 * 24 * 60 * 60 * 1000);

    const [account, matches] = await Promise.all([
      UserAccount.findOne({ userId: req.user._id, bankCode, deleted: { $ne: true } }).sort({ lastSeen: -1 }).lean(),
      Transaction.find({ userId: req.user._id, bankCode, date: { $gte: from, $lte: to } })
        .sort({ date: -1 }).limit(10)
        .select('_id date description amount type').lean(),
    ]);

    if (matches.length) {
      return res.json({
        found: true,
        bankName,
        matches: matches.map((m) => ({ id: m._id, date: m.date, description: m.description, amount: m.amount, type: m.type })),
      });
    }

    // Not found: work out why, so the fix offered is the right one.
    const daysSinceSeen = account?.lastSeen ? Math.floor((Date.now() - new Date(account.lastSeen).getTime()) / (24 * 60 * 60 * 1000)) : null;
    let reason, actions;
    if (!account) {
      reason = `We haven't seen any transactions from ${bankName} on your account yet.`;
      actions = [
        { id: 'turn_on', label: 'Turn on automatic tracking', route: '/automatic-tracking' },
        { id: 'paste', label: 'Paste the alert text', route: '/add-transaction?mode=paste' },
        { id: 'upload', label: 'Upload a statement', route: '/import-statement' },
      ];
    } else if (daysSinceSeen !== null && daysSinceSeen >= 3) {
      reason = `${bankName} last reached us ${daysSinceSeen} day${daysSinceSeen === 1 ? '' : 's'} ago. Tracking may have stopped.`;
      actions = [
        { id: 'check_setup', label: 'Check my setup', route: '/setup-check' },
        { id: 'battery', label: 'Allow Automonie in battery settings', openSettings: true },
        { id: 'paste', label: 'Paste the alert text', route: '/add-transaction?mode=paste' },
        { id: 'upload', label: 'Upload a statement', route: '/import-statement' },
      ];
    } else {
      reason = `${bankName} is connected and recently active, but nothing matches that date.`;
      actions = [
        { id: 'paste', label: 'Paste the alert text', route: '/add-transaction?mode=paste' },
        { id: 'upload', label: 'Upload a statement', route: '/import-statement' },
        { id: 'report', label: 'Report this to support', route: '/support' },
      ];
    }
    res.json({ found: false, bankName, lastSeen: account?.lastSeen || null, reason, actions });
  } catch (e) { console.error('[missing-payment]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Superadmin: all tickets
app.get('/api/admin/tickets', auth, superAdminAuth, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({}).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Superadmin: log a ticket that came in by email or WhatsApp, so the admin ticket
// list is one inbox for all three channels (round9 B3). userId is left null when
// the contact can't be matched to an account by email.
app.post('/api/admin/tickets', auth, superAdminAuth, async (req, res) => {
  try {
    const { subject, message, topic, source, email, name } = req.body;
    if (!subject || !message) return res.status(400).json({ message: 'Subject and message are required' });
    if (!['email', 'whatsapp'].includes(source)) return res.status(400).json({ message: "source must be 'email' or 'whatsapp'" });
    const matched = email ? await User.findOne({ email: String(email).toLowerCase() }, { _id: 1 }).lean() : null;
    const ticket = await SupportTicket.create({
      userId: matched ? matched._id : null,
      name: String(name || '').slice(0, 80),
      email: String(email || '').slice(0, 120),
      subject: subject.toString().slice(0, 150),
      message: message.toString().slice(0, 4000),
      topic: String(topic || '').slice(0, 60),
      source,
    });
    trackEvent('support_contacted', { userId: matched ? matched._id : null, properties: { topic: ticket.topic, source } });
    res.status(201).json(ticket);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Superadmin: the weekly "learn and shrink" report (round9 B4) - no-result
// searches, "No" votes, top ticket topics, and which screens open Help most, over
// the last N days (default 7). Computed on request rather than on a cron, since
// nothing else in this project runs a background job server; see the brief for
// the follow-up (a scheduled email of this) if the owner wants it pushed weekly.
app.get('/api/admin/analytics/help-report', auth, superAdminAuth, async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 7, 1), 90);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const events = await AnalyticsEvent.find({ createdAt: { $gte: since } }).lean();
    const byName = (name) => events.filter((e) => e.name === name);
    const topCount = (list, keyFn, limit = 10) => {
      const counts = new Map();
      for (const item of list) {
        const k = keyFn(item) || '(none)';
        counts.set(k, (counts.get(k) || 0) + 1);
      }
      return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([key, count]) => ({ key, count }));
    };
    const tickets = await SupportTicket.find({ createdAt: { $gte: since } }).lean();
    const stats = await HelpArticleStat.find({}).lean();
    res.json({
      since,
      days,
      helpOpened: byName('help_opened').length,
      helpOpenedBySource: topCount(byName('help_opened'), (e) => e.properties?.source),
      articleViews: byName('help_article_viewed').length,
      noResultSearches: topCount(byName('help_search_no_result'), (e) => e.properties?.query, 25),
      notHelpfulVotes: topCount(byName('help_article_helpful').filter((e) => e.properties?.helpful === false), (e) => e.properties?.slug),
      supportContacted: byName('support_contacted').length,
      topTicketTopics: topCount(tickets, (t) => t.topic),
      ticketsBySource: topCount(tickets, (t) => t.source),
      articlesNeedingWork: stats.filter((s) => s.helpfulNo > s.helpfulYes).map((s) => ({ slug: s.slug, helpfulYes: s.helpfulYes, helpfulNo: s.helpfulNo })),
    });
  } catch (e) { console.error('[admin/help-report]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Superadmin: update ticket status
app.patch('/api/admin/tickets/:id', auth, superAdminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['open', 'resolved'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const before = await SupportTicket.findById(req.params.id);
    if (!before) return res.status(404).json({ message: 'Ticket not found' });
    before.status = status;
    await before.save();
    // App alert to the ticket owner when it's resolved.
    if (status === 'resolved') {
      await createNotification(before.userId, {
        type: 'success', title: 'Your support ticket was resolved',
        message: `"${before.subject}" has been marked resolved.`, link: '/support',
      });
    }
    res.json(before);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// --------------------------
// Notifications (in-app alerts)
// --------------------------
app.get('/api/notifications', auth, async (req, res) => {
  try {
    const now = new Date();
    const userId = req.user._id;
    // History is 90 days. Old rows are removed here, when their owner opens the list, because there is no
    // reliable cron to do it. Rows that carry an "only once" promise are hidden, never deleted.
    Notification.deleteMany({ userId, createdAt: { $lt: centre.cutoff(now) }, dedupeKey: { $not: /^bank-suggest:|-once(:|$)/ } }).catch(() => {});
    // The Insights tab dot has a row behind it: open weekly and monthly insights become entries when the list opens.
    try {
      const open = insightCalendar.openItems(await calendarContext(req.user, now), { dailyOptIn: req.user.insightDaily === true, feedback: req.user.insightFeedback });
      for (const i of open) {
        if (i.type === 'weekly' || i.type === 'monthly') await upsertNotification(userId, { ...centre.insightRowFields(i), read: (req.user.insightSeen || {})[i.type] === i.periodKey });
      }
    } catch (e) { /* the list works without it */ }
    const rows = await Notification.find({ userId, createdAt: { $gte: centre.cutoff(now) } }).sort({ createdAt: -1 }).limit(300).lean();
    const subIds = [...new Set(rows.map((n) => centre.renewalRef(n).id).filter(Boolean))];
    const annIds = [...new Set(rows.map((n) => centre.announcementId(n)).filter(Boolean))];
    const [subs, anns] = await Promise.all([
      subIds.length ? Subscription.find({ userId, _id: { $in: subIds } }, { status: 1, keptAt: 1, nextPayment: 1 }).lean() : [],
      annIds.length ? AnnouncementState.find({ userId, announcementId: { $in: annIds } }, { announcementId: 1, tapped: 1, dismissed: 1 }).lean() : [],
    ]);
    const items = centre.present(rows, {
      subs: new Map(subs.map((x) => [String(x._id), x])),
      annStates: new Map(anns.map((x) => [String(x.announcementId), x])),
    }, now);
    // Entries answered elsewhere stop counting as unread for good (the bell count reads the stored flag).
    const settle = items.filter((x, i) => x.state === 'done' && rows[i] && !rows[i].doneAt).map((x) => x._id);
    if (settle.length) Notification.updateMany({ userId, _id: { $in: settle } }, { $set: { read: true, doneAt: now } }).catch(() => {});
    // Quick look is a pointer, never a copy: built from its own queue, absent when that is empty.
    let live = [];
    try { const q = await actionCardQueueCached(req.user); const l = centre.quickLookRow(q.counts, now); if (l) live = [l]; } catch (e) { /* no pointer */ }
    res.json({ items, live, unread: centre.unreadCount(items), retentionDays: centre.RETENTION_DAYS });
  } catch (e) { console.error('[notifications]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The current site-wide banner (or null). Any signed-in user; dismissal is client-side.
app.get('/api/global-banner', auth, async (req, res) => {
  try {
    const b = await GlobalBanner.findOne({ active: true }).sort({ createdAt: -1 }).lean();
    if (!b) return res.json({ banner: null });
    res.json({ banner: { id: String(b._id), message: b.message, type: b.type, link: b.link, linkText: b.linkText } });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Admin: broadcast an in-app notification to every active user's bell (fan-out).
app.post('/api/admin/notify-all', auth, superAdminAuth, async (req, res) => {
  try {
    const title = (req.body?.title || '').toString().trim();
    if (!title) return res.status(400).json({ message: 'A title is required.' });
    const type = ['info', 'success', 'warning', 'danger'].includes(req.body?.type) ? req.body.type : 'info';
    const message = (req.body?.message || '').toString().slice(0, 500);
    const link = (req.body?.link || '').toString().slice(0, 300);
    const users = await User.find({ isActive: { $ne: false } }, { _id: 1 }).lean();
    const docs = users.map((u) => ({ userId: u._id, title, message, type, link, section: 'news' }));
    if (docs.length) await Notification.insertMany(docs, { ordered: false });
    res.json({ sent: docs.length });
  } catch (e) { console.error('[notify-all]', e.message); res.status(500).json({ message: 'Broadcast failed.' }); }
});

// Admin: set or clear the site-wide banner. active:false (or empty message) clears it.
app.post('/api/admin/global-banner', auth, superAdminAuth, async (req, res) => {
  try {
    const message = (req.body?.message || '').toString().trim().slice(0, 300);
    const active = !!req.body?.active && !!message;
    await GlobalBanner.updateMany({ active: true }, { $set: { active: false } }); // retire any current one
    if (!active) return res.json({ banner: null });
    const type = ['info', 'warning', 'success'].includes(req.body?.type) ? req.body.type : 'info';
    const b = await GlobalBanner.create({
      message, type, active: true,
      link: (req.body?.link || '').toString().slice(0, 300),
      linkText: (req.body?.linkText || '').toString().slice(0, 60),
      createdBy: req.user.email,
    });
    res.json({ banner: { id: String(b._id), message: b.message, type: b.type, link: b.link, linkText: b.linkText } });
  } catch (e) { console.error('[global-banner]', e.message); res.status(500).json({ message: 'Could not update the banner.' }); }
});
// ── Announcements: app side (Round 10 Part D) ──────────────────────────────────
const ANN_USER_FIELDS = 'name email plan audience lastClient lastAppVersion banksUsed customBanks createdAt lastActiveAt lastLogin betaTester isActive productEmails lastAnnouncementEmailAt announcementUnsubToken';

// The ONE audience resolver. The live count in the composer and every send path call
// this, so the number the admin sees can never disagree with who receives it.
async function resolveAudience(filter, now = new Date()) {
  const users = await User.find({ isActive: { $ne: false } }).select(ANN_USER_FIELDS).lean();
  return users.filter((u) => announcementsLib.matchesAudience(u, filter, now));
}

const annEsc = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const annCard = (a) => ({
  id: String(a._id), title: a.title, body: a.body, kind: a.kind,
  buttonLabel: a.buttonLabel || '', buttonLink: a.buttonLink || '',
  endsAt: a.endsAt, fullscreen: (a.channels || []).includes('fullscreen'),
});
const annAbsLink = (l) => (l && l.startsWith('/') ? `https://automonie.com${l}` : l || '');

function annEmail(a, unsubUrl) {
  const text = a.emailBody || a.body || '';
  const link = annAbsLink(a.buttonLink);
  const button = a.buttonLabel && link
    ? `<p style="margin:22px 0"><a href="${annEsc(link)}" style="background:#0f6e56;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:12px;display:inline-block">${annEsc(a.buttonLabel)}</a></p>` : '';
  const foot = unsubUrl
    ? `You are getting this because you allowed product emails from automonie. <a href="${annEsc(unsubUrl)}" style="color:#8a97a8">Unsubscribe</a>.`
    : 'This is a service message about your automonie account or the app, so it is sent to everyone it affects.';
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0b1326">
    <div style="font-weight:800;font-size:20px;color:#0f6e56;margin-bottom:16px">automonie</div>
    <h2 style="margin:0 0 12px;font-size:20px">${annEsc(a.title)}</h2>
    ${annEsc(text).split(/\n{2,}/).map((p) => `<p style="line-height:1.6;font-size:16px">${p.replace(/\n/g, '<br>')}</p>`).join('')}
    ${button}
    <p style="color:#8a97a8;font-size:12px;margin-top:28px">${foot}</p></div>`;
  const plain = `${a.title}\n\n${text}${a.buttonLabel && link ? `\n\n${a.buttonLabel}: ${link}` : ''}\n\n${unsubUrl ? `Unsubscribe: ${unsubUrl}` : 'This is a service message about your automonie account or the app.'}`;
  return { subject: a.title, html, text: plain };
}

// Product mail goes out as the newsletter no-reply identity; service mail as the main sender.
const annSend = (a, to, mail) => (announcementsLib.isServiceKind(a.kind)
  ? sendEmail({ to, subject: mail.subject, html: mail.html, text: mail.text })
  : sendNewsletterEmail({ to, subject: mail.subject, html: mail.html, text: mail.text }));

async function annUnsubToken(u) {
  if (u.announcementUnsubToken) return u.announcementUnsubToken;
  const token = crypto.randomBytes(16).toString('hex');
  await User.updateOne({ _id: u._id }, { $set: { announcementUnsubToken: token } });
  return token;
}

// Send an announcement's email to whoever is eligible and not yet emailed. Resumable:
// a daily cap (ANNOUNCEMENT_EMAIL_CAP, default 300, the Brevo free limit) leaves the rest
// for the next run. Product kinds need product-email consent and one a week; service
// kinds go to everyone in the audience and are not counted against the week.
async function sendAnnouncementEmails(id, now = new Date()) {
  if (!emailConfigured()) return { skipped: 'email not configured' };
  const a = await Announcement.findOneAndUpdate(
    { _id: id, status: 'scheduled', channels: 'email', emailDone: false, $or: [{ emailLockUntil: null }, { emailLockUntil: { $lt: now } }] },
    { $set: { emailLockUntil: new Date(now.getTime() + 10 * 60000) } }, { new: true },
  ).lean();
  if (!a) return { skipped: 'nothing to send' };
  if (announcementsLib.effectiveStatus(a, now) !== 'live') { await Announcement.updateOne({ _id: id }, { $set: { emailLockUntil: null } }); return { skipped: 'not live' }; }
  const cap = Math.max(1, Number(process.env.ANNOUNCEMENT_EMAIL_CAP) || 300);
  const audience = await resolveAudience(a.audience, now);
  const done = new Set((await AnnouncementState.find({ announcementId: a._id, emailedAt: { $ne: null } }).select('userId').lean()).map((s) => String(s.userId)));
  const todo = announcementsLib.emailRecipients(a, audience, now).filter((u) => !done.has(String(u._id)));
  let sent = 0, failed = 0;
  for (const u of todo.slice(0, cap)) {
    try {
      const unsub = announcementsLib.isServiceKind(a.kind) ? null : `${PUBLIC_API_URL}/unsubscribe?token=${await annUnsubToken(u)}`;
      await annSend(a, u.email, annEmail(a, unsub));
      await AnnouncementState.updateOne({ userId: u._id, announcementId: a._id }, { $set: { emailedAt: new Date() }, $setOnInsert: { delivered: false } }, { upsert: true });
      if (!announcementsLib.isServiceKind(a.kind)) await User.updateOne({ _id: u._id }, { $set: { lastAnnouncementEmailAt: new Date() } });
      sent += 1;
    } catch (e) { failed += 1; console.error('[announcement-email]', e.response?.data?.message || e.message); }
  }
  await Announcement.updateOne({ _id: id }, { $set: { emailLockUntil: null, emailDone: todo.length <= cap } });
  return { sent, failed, remaining: Math.max(0, todo.length - cap) };
}

// The user's current card and any full-screen they have not seen. Delivery is recorded
// here (and a bell entry made) the first time something is served.
app.get('/api/announcements/active', auth, async (req, res) => {
  try {
    const now = new Date();
    const live = await Announcement.find({ status: 'scheduled', endsAt: { $gt: now }, startsAt: { $lte: now } }).lean();
    if (!live.length) return res.json({ card: null, loaderCard: null, fullscreen: [] });
    const rows = await AnnouncementState.find({ userId: req.user._id, announcementId: { $in: live.map((a) => a._id) } }).lean();
    const states = Object.fromEntries(rows.map((r) => [String(r.announcementId), r]));
    const card = announcementsLib.pickActiveCard(live, states, req.user, now);
    const full = announcementsLib.pickFullscreen(live, states, req.user, now);
    const loader = (await flagOn('r13_announce_loader', req.user._id)) ? announcementsLib.pickLoaderCard(live, states, req.user, now) : null;
    for (const a of [card, loader, ...full].filter(Boolean)) {
      if (states[String(a._id)]) continue;
      states[String(a._id)] = { delivered: true };
      try {
        await AnnouncementState.create({ userId: req.user._id, announcementId: a._id });
        await createNotification(req.user._id, {
          type: 'info', title: a.title, message: a.body,
          link: a.buttonLink && a.buttonLink.startsWith('/') ? a.buttonLink : '', dedupeKey: `announcement:${a._id}`,
          section: 'news', actionLabel: a.buttonLink && a.buttonLink.startsWith('/') ? String(a.buttonLabel || '').slice(0, 60) : '',
        });
      } catch (e) { /* already recorded by a parallel request */ }
    }
    res.json({ card: card ? annCard(card) : null, loaderCard: loader ? annCard(loader) : null, fullscreen: full.map(annCard) });
  } catch (e) { console.error('[announcements/active]', e.message); res.status(500).json({ message: 'Server error' }); }
});

for (const [action, field] of [['seen', 'seen'], ['tap', 'tapped'], ['dismiss', 'dismissed']]) {
  app.post(`/api/announcements/:id/${action}`, auth, async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
      const a = await Announcement.findById(req.params.id).select('channels').lean();
      if (!a) return res.status(404).json({ message: 'Not found' });
      const set = { [field]: true };
      // Full-screen shows once: opening it (seen) or leaving it (dismiss) both retire it.
      if (a.channels.includes('fullscreen') && (field === 'seen' || field === 'dismissed')) set.fullscreenShown = true;
      await AnnouncementState.updateOne({ userId: req.user._id, announcementId: a._id }, { $set: set }, { upsert: true });
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ message: 'Server error' }); }
  });
}

// ── Announcements: admin (superadmin and newsletter editors) ───────────────────
const ANN_CONTENT_KEYS = ['title', 'body', 'emailBody', 'buttonLabel', 'buttonLink', 'kind', 'channels', 'audience', 'shareable'];
const annFromBody = (b) => ({
  title: String(b.title || '').trim().slice(0, 100), body: String(b.body || '').trim().slice(0, 400),
  emailBody: String(b.emailBody || '').slice(0, 6000), buttonLabel: String(b.buttonLabel || '').trim().slice(0, 60),
  buttonLink: String(b.buttonLink || '').trim().slice(0, 300), kind: b.kind,
  channels: [...new Set((Array.isArray(b.channels) ? b.channels : []).filter((c) => announcementsLib.CHANNELS.includes(c)))],
  audience: announcementsLib.sanitizeAudience(b.audience), shareable: !!b.shareable,
  startsAt: b.startsAt ? new Date(b.startsAt) : null, endsAt: b.endsAt ? new Date(b.endsAt) : null,
});
const annOut = (a) => ({
  ...a, id: String(a._id), effectiveStatus: announcementsLib.effectiveStatus(a),
  needsApproval: announcementsLib.needsSecondApproval(a),
});
async function annStats(a) {
  const rows = await AnnouncementState.aggregate([{ $match: { announcementId: a._id } }, { $group: {
    _id: null, delivered: { $sum: { $cond: ['$delivered', 1, 0] } }, seen: { $sum: { $cond: ['$seen', 1, 0] } },
    tapped: { $sum: { $cond: ['$tapped', 1, 0] } }, dismissed: { $sum: { $cond: ['$dismissed', 1, 0] } },
    emailed: { $sum: { $cond: [{ $ne: ['$emailedAt', null] }, 1, 0] } } } }]);
  const s = rows[0] || {};
  // emailOpened needs an open-tracking webhook we do not have: null means "not tracked", never 0.
  return { delivered: s.delivered || 0, seen: s.seen || 0, tapped: s.tapped || 0, dismissed: s.dismissed || 0, emailed: s.emailed || 0, emailOpened: null };
}

app.get('/api/admin/announcements/templates', auth, newsletterAuth, (req, res) => res.json({ templates: announcementsLib.TEMPLATES }));

// Live audience count. Same resolver as the send path; also says how many of them
// the email would reach once consent and the weekly limit are applied.
app.get('/api/admin/announcements/audience-count', auth, newsletterAuth, async (req, res) => {
  try {
    let filter = {};
    try { filter = req.query.audience ? JSON.parse(String(req.query.audience)) : {}; } catch { return res.status(400).json({ message: 'Bad audience' }); }
    const users = await resolveAudience(filter);
    const kind = announcementsLib.KINDS.includes(req.query.kind) ? req.query.kind : 'feature';
    const email = announcementsLib.emailRecipients({ kind, audience: filter }, users).length;
    res.json({ count: users.length, email });
  } catch (e) { console.error('[announcements/count]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.get('/api/admin/announcements', auth, newsletterAuth, async (req, res) => {
  try {
    const items = await Announcement.find({}).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ items: items.map(annOut) });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/admin/announcements', auth, newsletterAuth, async (req, res) => {
  try {
    const data = annFromBody(req.body || {});
    const problems = announcementsLib.validate(data);
    if (problems.length) return res.status(400).json({ message: problems[0], problems });
    const a = await Announcement.create({ ...data, status: 'draft', createdBy: req.user._id, createdByEmail: req.user.email });
    auditWrite(req, 'announcement.create', a._id, `Created draft "${a.title}"`, { channels: a.channels, kind: a.kind });
    res.status(201).json(annOut(a.toObject()));
  } catch (e) { console.error('[announcements/create]', e.message); res.status(500).json({ message: 'Could not save.' }); }
});

app.get('/api/admin/announcements/:id', auth, newsletterAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const a = await Announcement.findById(req.params.id).lean();
    if (!a) return res.status(404).json({ message: 'Not found' });
    res.json({ ...annOut(a), stats: await annStats(a) });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Edit (draft or scheduled-not-yet-live) and schedule / unschedule. Changing any content
// clears the test and the approval: what was tested and approved is what goes out.
app.patch('/api/admin/announcements/:id', auth, newsletterAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const a = await Announcement.findById(req.params.id);
    if (!a) return res.status(404).json({ message: 'Not found' });
    if (announcementsLib.effectiveStatus(a) === 'ended') return res.status(409).json({ message: 'That announcement has ended.' });
    if (announcementsLib.effectiveStatus(a) === 'live') return res.status(409).json({ message: 'It is live. End it now, or make a new one.' });
    const body = req.body || {};
    const next = annFromBody({ ...a.toObject(), ...body });
    if (!('startsAt' in body)) next.startsAt = a.startsAt;
    if (!('endsAt' in body)) next.endsAt = a.endsAt;
    const changed = ANN_CONTENT_KEYS.some((k) => k in body) || 'startsAt' in body || 'endsAt' in body;
    Object.assign(a, next);
    if (changed) { a.testedAt = null; a.approvedBy = null; a.approvedAt = null; a.emailDone = false; }
    const wantStatus = body.status;
    if (wantStatus === 'scheduled') {
      if (!a.startsAt) a.startsAt = new Date();
      const problems = announcementsLib.validate(a.toObject(), { forSchedule: true });
      if (problems.length) return res.status(400).json({ message: problems[0], problems });
      a.status = 'scheduled';
    } else if (wantStatus === 'draft') a.status = 'draft';
    else {
      const problems = announcementsLib.validate(a.toObject());
      if (problems.length) return res.status(400).json({ message: problems[0], problems });
    }
    await a.save();
    if (a.status === 'scheduled' && a.channels.includes('email') && a.startsAt <= new Date()) sendAnnouncementEmails(a._id).catch((e) => console.error('[announcement-email]', e.message));
    auditWrite(req, wantStatus === 'scheduled' ? 'announcement.publish' : 'announcement.edit', a._id, `${wantStatus === 'scheduled' ? 'Published' : 'Edited'} "${a.title}"`, { status: a.status, channels: a.channels, audience: a.audience, shareable: a.shareable });
    res.json(annOut(a.toObject()));
  } catch (e) { console.error('[announcements/patch]', e.message); res.status(500).json({ message: 'Could not save.' }); }
});

app.delete('/api/admin/announcements/:id', auth, newsletterAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const r = await Announcement.deleteOne({ _id: req.params.id, status: 'draft' });
    if (!r.deletedCount) return res.status(409).json({ message: 'Only a draft can be deleted. End it instead.' });
    auditWrite(req, 'announcement.delete', req.params.id, 'Deleted a draft');
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// A second superadmin approves security and full-screen announcements. Enforced here,
// not in the client: the creator can never approve their own.
app.post('/api/admin/announcements/:id/approve', auth, superAdminAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const a = await Announcement.findById(req.params.id);
    if (!a) return res.status(404).json({ message: 'Not found' });
    const check = announcementsLib.canApprove(a, req.user);
    if (!check.ok) return res.status(403).json({ message: check.message });
    a.approvedBy = req.user._id; a.approvedAt = new Date();
    await a.save();
    auditWrite(req, 'announcement.approve', a._id, `Approved "${a.title}"`);
    res.json(annOut(a.toObject()));
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Send the admin their own preview: a bell entry (the card) and, if email is a channel,
// the real email. A test counts only when everything it covers was delivered.
app.post('/api/admin/announcements/:id/test', auth, newsletterAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const a = await Announcement.findById(req.params.id);
    if (!a) return res.status(404).json({ message: 'Not found' });
    const problems = announcementsLib.validate(a.toObject());
    if (problems.length) return res.status(400).json({ message: problems[0], problems });
    if (a.channels.includes('email')) {
      if (!emailConfigured()) return res.status(503).json({ message: 'Email is not configured here, so the test email could not be sent.' });
      const unsub = announcementsLib.isServiceKind(a.kind) ? null : `${PUBLIC_API_URL}/unsubscribe?token=preview`;
      const m = annEmail(a, unsub);
      try { await annSend(a, req.user.email, { ...m, subject: `[TEST] ${m.subject}` }); }
      catch (e) { console.error('[announcements/test]', e.response?.data || e.message); return res.status(502).json({ message: 'The test email failed. Check the email config.' }); }
    }
    await createNotification(req.user._id, { type: 'info', title: `[Test] ${a.title}`, message: a.body, link: '' });
    a.testedAt = new Date();
    await a.save();
    res.json({ ok: true, testedAt: a.testedAt, sentEmail: a.channels.includes('email') });
  } catch (e) { console.error('[announcements/test]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// End now: gone on the next fetch.
app.post('/api/admin/announcements/:id/end', auth, newsletterAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const a = await Announcement.findByIdAndUpdate(req.params.id, { $set: { status: 'ended', endedAt: new Date() } }, { new: true }).lean();
    if (!a) return res.status(404).json({ message: 'Not found' });
    auditWrite(req, 'announcement.end', a._id, `Ended "${a.title}" now`);
    res.json(annOut(a));
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Import the old PIXLCO card and known-issue banner as announcements, once each. The old
// endpoints keep serving older app builds; the new builds read announcements only.
app.post('/api/admin/announcements/import-legacy', auth, superAdminAuth, async (req, res) => {
  try {
    const made = [];
    const pix = promo.pixlcoVote();
    if (pix && !(await Announcement.exists({ legacyKey: 'pixlco-vote' }))) {
      const a = await Announcement.create({
        title: 'We would love your vote', body: pix.text.slice(0, 240), kind: 'event', channels: ['card'],
        buttonLabel: pix.linkText.slice(0, 30), buttonLink: pix.url, startsAt: new Date(),
        endsAt: pix.endsAt ? new Date(pix.endsAt) : new Date(Date.now() + 14 * 86400000),
        status: 'scheduled', createdBy: req.user._id, createdByEmail: req.user.email, legacyKey: 'pixlco-vote',
      });
      made.push(String(a._id));
    }
    const b = await GlobalBanner.findOne({ active: true }).sort({ createdAt: -1 }).lean();
    if (b && !(await Announcement.exists({ legacyKey: `banner:${b._id}` }))) {
      const a = await Announcement.create({
        title: 'Known issue', body: b.message.slice(0, 240), kind: 'outage', channels: ['card'],
        buttonLabel: b.link ? (b.linkText || 'Learn more').slice(0, 30) : '', buttonLink: b.link || '',
        startsAt: new Date(), endsAt: new Date(Date.now() + 3 * 86400000), // banners had no end; a card must have one
        status: 'scheduled', createdBy: req.user._id, createdByEmail: req.user.email, legacyKey: `banner:${b._id}`,
      });
      made.push(String(a._id));
    }
    if (made.length) auditWrite(req, 'announcement.import-legacy', made.join(','), `Imported ${made.length} old card(s) as announcements`);
    res.json({ imported: made.length, ids: made });
  } catch (e) { console.error('[announcements/import-legacy]', e.message); res.status(500).json({ message: 'Server error' }); }
});


// ── Feature flags, loader tips, audit log: admin only, enforced here (Round 13 Part F) ──
// superAdminAuth reads the role from the database user the token resolves to, so hiding the
// route in the web app is not what protects these. Every change writes an audit entry.
app.get('/api/admin/flags', auth, superAdminAuth, async (req, res) => {
  try {
    const rows = await FeatureFlag.find().lean();
    const by = Object.fromEntries(rows.map((r) => [r.name, r]));
    res.json({ flags: featureFlags.FLAG_NAMES.map((name) => ({
      name, label: featureFlags.FLAGS[name], mode: (by[name] && by[name].mode) || 'on', percent: by[name] ? by[name].percent : 100,
      updatedAt: by[name] ? by[name].updatedAt : null, updatedBy: by[name] ? by[name].updatedBy : '',
    })) });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.put('/api/admin/flags/:name', auth, superAdminAuth, async (req, res) => {
  try {
    const name = req.params.name;
    if (!featureFlags.FLAG_NAMES.includes(name)) return res.status(404).json({ message: 'Unknown flag.' });
    const next = featureFlags.sanitize(req.body || {});
    if (!next) return res.status(400).json({ message: 'Mode must be on, off or percent.' });
    const before = await FeatureFlag.findOne({ name }).lean();
    await FeatureFlag.updateOne({ name }, { $set: { ...next, updatedBy: req.user.email || '' } }, { upsert: true });
    flagCache.at = 0;
    await auditWrite(req, 'flag.set', name, `Set ${name} to ${next.mode}${next.mode === 'percent' ? ` ${next.percent}%` : ''}`,
      { before: before ? { mode: before.mode, percent: before.percent } : { mode: 'on', percent: 100 }, after: next });
    res.json({ ok: true, name, ...next });
  } catch (e) { console.error('[admin/flags]', e.message); res.status(500).json({ message: 'Could not save.' }); }
});

// The phone's loader tips: the team's edited list, or null (use the built-in list).
app.get('/api/loader-tips', auth, async (req, res) => {
  try {
    const row = await LoaderTips.findOne({ key: 'main' }).lean();
    res.json({ tips: row ? row.tips.filter((t) => t.active !== false).map((t) => ({ id: t.id, text: t.text })) : null });
  } catch (e) { res.json({ tips: null }); }
});
app.get('/api/admin/loader-tips', auth, superAdminAuth, async (req, res) => {
  try { const row = await LoaderTips.findOne({ key: 'main' }).lean(); res.json({ tips: row ? row.tips : null }); }
  catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.put('/api/admin/loader-tips', auth, superAdminAuth, async (req, res) => {
  try {
    const raw = Array.isArray(req.body && req.body.tips) ? req.body.tips : null;
    if (!raw || raw.length > 200) return res.status(400).json({ message: 'Send a list of tips (up to 200).' });
    const tips = []; const seen = new Set();
    for (const t of raw) {
      const id = String(t && t.id || '').trim().slice(0, 20) || `t${Date.now().toString(36)}${tips.length}`;
      const text = String(t && t.text || '').trim();
      if (!text) continue;
      if (seen.has(id)) return res.status(400).json({ message: `The id ${id} is used twice.` });
      seen.add(id);
      if (text.length > 120) return res.status(400).json({ message: `A tip is over 120 characters: "${text.slice(0, 30)}..."` });
      const problems = checkCopy({ tip: text }, { shareable: true });   // tips never carry amounts either
      if (problems.length) return res.status(400).json({ message: problems[0], problems });
      tips.push({ id, text, active: t.active !== false });
    }
    if (tips.filter((t) => t.active).length < 10) return res.status(400).json({ message: 'Keep at least 10 active tips so the loader does not repeat.' });
    const before = await LoaderTips.findOne({ key: 'main' }).lean();
    await LoaderTips.updateOne({ key: 'main' }, { $set: { tips } }, { upsert: true });
    await auditWrite(req, 'loader-tips.set', 'main', `Saved ${tips.length} loader tips`, { before: before ? before.tips.length : 'built-in', after: tips.length });
    res.json({ ok: true, count: tips.length });
  } catch (e) { console.error('[admin/loader-tips]', e.message); res.status(500).json({ message: 'Could not save.' }); }
});

// ── Savings and investment apps (Round 13 Part H) ──
// Figures for the Plan card and the Insights line. Gated by the r13_savings_apps flag: with it
// off the card and the line disappear, but rows already classified keep their kind, because
// moving them back would put savings into spending again.
const escapeForRegex = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[ -]?');
async function loadSavingsFigures(user, now = new Date()) {
  const userId = user._id;
  const range = monthRange(now);
  const pattern = savingsAppsLib.getApps().flatMap((a) => a.names).map(escapeForRegex).join('|');
  const pick = 'amount type date description bank bankCode';
  const [moves, interest, reversals, monthIncomeRows, entries] = await Promise.all([
    Transaction.find({ userId, type: { $in: ['savings_out', 'savings_back'] } }).select(pick).lean(),
    pattern ? Transaction.find({ userId, type: 'income', date: { $gte: range.from, $lt: range.to }, description: { $regex: pattern, $options: 'i' } }).select(pick).lean() : [],
    pattern ? Transaction.find({ userId, type: 'reversal', description: { $regex: pattern, $options: 'i' } }).select(pick).lean() : [],
    Transaction.find({ userId, type: 'income', date: { $gte: range.from, $lt: range.to } }).select('amount').lean(),
    SavingsEntry.find({ userId }).lean(),
  ]);
  const monthIncome = monthIncomeRows.reduce((t, r) => t + Math.abs(r.amount), 0);
  const entered = Object.fromEntries(entries.map((e) => [e.appId, { amount: e.amount, at: e.enteredAt }]));
  return savingsFigures({ rows: [...moves, ...interest, ...reversals], range, monthIncome, entered });
}

app.get('/api/savings/summary', auth, async (req, res) => {
  try {
    if (!(await flagOn('r13_savings_apps', req.user._id))) return res.json({ enabled: false });
    // Optional ?month=YYYY-MM for a past month (Round 14 Part B, month wrapped on the 1st). Anything else is this month.
    const m = /^(\d{4})-(\d{2})$/.exec(String(req.query.month || ''));
    const asked = m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? new Date(Number(m[1]), Number(m[2]) - 1, 15) : null;
    const when = asked && asked <= new Date() ? asked : new Date();
    const fig = await loadSavingsFigures(req.user, when);
    const month = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}`;
    res.json({ enabled: true, ...fig, month, insight: savingsInsight(fig) });
  } catch (e) { console.error('[savings/summary]', e.message); res.status(500).json({ message: 'Server error' }); }
});
// The balance a person types by hand. Shown as "You entered" with its date, nothing more.
app.put('/api/savings/entered/:appId', auth, async (req, res) => {
  try {
    const appId = String(req.params.appId || '').toLowerCase();
    if (!savingsAppsLib.getApps().some((a) => a.id === appId)) return res.status(404).json({ message: 'Unknown app.' });
    const amount = Number(req.body && req.body.amount);
    if (!Number.isFinite(amount) || amount < 0 || amount > 1e12) return res.status(400).json({ message: 'Enter an amount of zero or more.' });
    await SavingsEntry.updateOne({ userId: req.user._id, appId }, { $set: { amount, enteredAt: new Date() } }, { upsert: true });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/savings/entered/:appId', auth, async (req, res) => {
  try { await SavingsEntry.deleteOne({ userId: req.user._id, appId: String(req.params.appId || '').toLowerCase() }); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/admin/savings-apps', auth, superAdminAuth, async (req, res) => {
  try {
    const row = await SavingsAppsConfig.findOne({ key: 'main' }).lean();
    const custom = !!(row && Array.isArray(row.apps) && row.apps.length);
    res.json({ apps: custom ? row.apps : savingsAppsLib.shippedApps(), custom });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.put('/api/admin/savings-apps', auth, superAdminAuth, async (req, res) => {
  try {
    const before = await SavingsAppsConfig.findOne({ key: 'main' }).lean();
    // apps: null puts the starting list back.
    if (req.body && req.body.apps === null) {
      await SavingsAppsConfig.updateOne({ key: 'main' }, { $set: { apps: [], updatedBy: req.user.email || '' } }, { upsert: true });
      await refreshSavingsApps();
      await auditWrite(req, 'savings-apps.reset', 'main', 'Put the starting savings and investment apps list back', { before: before ? (before.apps || []).length : 'built-in', after: 'built-in' });
      return res.json({ ok: true, custom: false });
    }
    const r = savingsAppsLib.sanitizeApps(req.body && req.body.apps);
    if (!r.ok) return res.status(400).json({ message: r.message });
    await SavingsAppsConfig.updateOne({ key: 'main' }, { $set: { apps: r.apps, updatedBy: req.user.email || '' } }, { upsert: true });
    await refreshSavingsApps();
    await auditWrite(req, 'savings-apps.set', 'main', `Saved ${r.apps.length} savings and investment apps`, { before: before ? (before.apps || []).length : 'built-in', after: r.apps.length });
    res.json({ ok: true, custom: true, count: r.apps.length });
  } catch (e) { console.error('[admin/savings-apps]', e.message); res.status(500).json({ message: 'Could not save.' }); }
});

app.get('/api/admin/audit-log', auth, superAdminAuth, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 500);
    const rows = await AdminAudit.find().sort({ at: -1, _id: -1 }).limit(limit).lean();
    let chain = null;
    if (req.query.verify === '1') {
      const all = await AdminAudit.find().sort({ at: 1, _id: 1 }).lean();
      chain = auditLogLib.verifyChain(all);
    }
    res.json({ items: rows.map((r) => ({ id: String(r._id), at: r.at, actorEmail: r.actorEmail, action: r.action, target: r.target, summary: r.summary, detail: r.detail })), chain });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// External scheduler: start emails for announcements whose start time has arrived, and
// keep going on any that hit the daily cap.
app.post('/api/cron/announcements', async (req, res) => {
  if (!cronAuthorized(req)) return res.status(401).json({ message: 'Unauthorized' });
  try {
    const now = new Date();
    const due = await Announcement.find({ status: 'scheduled', channels: 'email', emailDone: false, startsAt: { $lte: now }, endsAt: { $gt: now } }).select('_id').lean();
    const results = [];
    for (const d of due) results.push(await sendAnnouncementEmails(d._id, now));
    res.json({ processed: results.length, results });
  } catch (e) { console.error('[cron/announcements]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Reading an insight entry counts as opening that insight, so the Insights tab dot and the bell go together.
async function markInsightRowsSeen(user) {
  const items = insightCalendar.openItems(await calendarContext(user, new Date()), { dailyOptIn: user.insightDaily === true, feedback: user.insightFeedback });
  const set = {};
  for (const i of items) if (i.type === 'weekly' || i.type === 'monthly') set[`insightSeen.${i.type}`] = i.periodKey;
  if (Object.keys(set).length) await User.updateOne({ _id: user._id }, { $set: set });
}
app.patch('/api/notifications/:id/read', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const n = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { read: true }).lean();
    if (n && centre.sectionOf(n) === 'insights') await markInsightRowsSeen(req.user).catch(() => {});
    res.json({ message: 'ok' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
// The action button on an entry. Reads it; for an announcement it also records the tap. It never marks a to do done:
// that happens only when the thing itself is answered (Keep or cancel, Quick look).
app.post('/api/notifications/:id/act', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const n = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { read: true }).lean();
    if (!n) return res.status(404).json({ message: 'Not found' });
    const aid = centre.announcementId(n);
    if (aid) await AnnouncementState.updateOne({ userId: req.user._id, announcementId: aid }, { $set: { tapped: true } }, { upsert: true }).catch(() => {});
    res.json({ route: centre.routeOf(n) });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/notifications/read-all', auth, async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
    await markInsightRowsSeen(req.user).catch(() => {});
    res.json({ message: 'ok' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/notifications/:id', auth, async (req, res) => {
  try {
    await Notification.deleteOne({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'ok' });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Transactions
app.get('/api/transactions', auth, async (req, res) => {
  try {
    const { month, bank, category, type, q: search, sort, order } = req.query;
    // Ignored rows ("Not mine") are not part of the user's money, so no list carries them;
    // GET /api/transactions/ignored is the one place they show.
    const query = { userId: req.user._id, type: { $nin: ['ignored', 'split', 'friend_share'] } };
    if (/^\d{4}-\d{2}$/.test(month || '')) {
      const start = new Date(`${month}-01T00:00:00.000Z`);
      const end = new Date(start); end.setUTCMonth(end.getUTCMonth() + 1);
      query.date = { $gte: start, $lt: end };
    }
    if (bank) query.bank = bank;
    if (category) query.category = category;
    if (type === 'income' || type === 'expense') query.type = type;
    if (search) query.description = { $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const sortField = sort === 'amount' ? 'amount' : 'date';
    const sortOrder = order === 'asc' ? 1 : -1;
    // lean(): plain objects, no Mongoose document wrapping, which is most of the cost of returning
    // thousands of rows. The JSON the apps receive is the same.
    const transactions = await Transaction.find(query).sort({ [sortField]: sortOrder }).lean();
    // round 6, Block 3 (5.3/5.4): a clean name alongside the raw description, so a
    // client can stop showing "VAT"-as-raw-narration, "POS PUR 11 PLC FESTAC 23RD..."
    // etc. (5.4) without needing its own copy of the match order. Additive only -
    // `description` is unchanged and still the source for Transaction detail's
    // "Original alert" (rule 4). `categoryName` is 5.1 rule 1's rename-keeps-the-id
    // decoration, additive the same way - `category` is still the stored id.
    const nameRules = await loadNameRules(req.user._id);
    for (const t of transactions) {
      const { userRule, learnedMerchant } = nameRuleFor(nameRules, deriveCategoryKey(t.description));
      t.cleanName = cleanName({ raw: t.description, type: t.type, userRule, learnedMerchant }).name;
      t.categoryName = displayNameFor(t.category, req.user.categoryRenames);
    }
    // Round 13 Part D: merchantKey / merchantName / personName, so context lines and Money
    // search group on the server's own merchant key and person test (lib/rowIdentity.js).
    stampIdentity(transactions, req.user.name);
    // Round 16 Part C item 4 (TX11): balanceAfter, in naira, taken from the balance a bank put in
    // its own alert and kept in mergedFrom. Additive like the two above, and absent on a row no
    // source gave a balance for, so the apps can tell "none" from "zero" and never estimate one.
    stampBalances(transactions);
    res.json(transactions);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
// Where a manual entry was last paid from / received into for a category: the default
// the "Paid from" chips start on. Cash entries carry paymentMethod 'cash' and no bank.
async function lastManualSource(userId, category) {
  const q = { userId, source: 'manual', $or: [{ bank: { $ne: '' } }, { paymentMethod: 'cash' }] };
  if (category) q.category = String(category).trim();
  let t = await Transaction.findOne(q).sort({ date: -1, _id: -1 }).select('bank bankCode accountMask paymentMethod').lean();
  if (!t && category) { delete q.category; t = await Transaction.findOne(q).sort({ date: -1, _id: -1 }).select('bank bankCode accountMask paymentMethod').lean(); }
  if (!t) return null;
  if (t.bank) return { kind: 'bank', bank: t.bank, bankCode: t.bankCode || '', accountMask: t.accountMask || '' };
  return { kind: 'cash' };
}
app.get('/api/transactions/manual-default', auth, async (req, res) => {
  try { res.json({ source: await lastManualSource(req.user._id, req.query.category) }); }
  catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/transactions', auth, async (req, res) => {
  const { date, description, amount, category, type, source, bank, bankCode, accountMask, parseConfidence, parseId, dedupeGroupId, paymentMethod } = req.body;
  if (!date || !description || !amount || !type) return res.status(400).json({ message: 'All fields required' });
  // Round 10, A2: a manual entry with no category is decided the same way every other
  // path is, with the user's rules applied. A category the person picked is their rule.
  let categoryValue = (category || '').toString().trim();
  let categorySource = 'rule';
  if (!categoryValue || source === 'share' || source === 'receipt') {
    const maps = await loadCategoriseMaps(req.user._id, [description]);
    const c = categorise({ txn: { description, type }, user: req.user, maps });
    if (!categoryValue) { categoryValue = c.category; categorySource = c.source; }
    else if (categoryValue === c.category) categorySource = c.source; // accepted our suggestion as is
  }
  if (!categoryValue) return res.status(400).json({ message: 'All fields required' });
  // Round 14 Part H: an entry the phone queued while offline. The same entry sent twice (the first
  // reply was lost) is one row; and an entry for money a bank alert already saved is merged into
  // that row, by the same rules the alert path uses, instead of being added beside it.
  const clientRef = String(req.body.clientRef || '').slice(0, 64);
  let possibleDuplicateOf = null;
  if (clientRef) {
    const prior = await Transaction.findOne({ userId: req.user._id, clientRef });
    if (prior) return res.status(200).json(prior);
  }
  if (req.body.queued === true) {
    const when = new Date(date).getTime();
    const near = await Transaction.find({ userId: req.user._id, date: { $gte: new Date(when - 2 * 86400000), $lte: new Date(when + 2 * 86400000) } })
      .select('amount type date bank description source').lean();
    const v = queuedWrites.queuedCreateVerdict({ amount: Math.abs(amount), type, date, bank: bank || '', description }, near);
    if (v.verdict === 'merge') {
      await attachObservation(req.user._id, v.existingId, { amount: Math.abs(amount), type, date, description, bank: bank || '', raw: '' }, 'manual', { step: 4, rule: 'queued-entry' });
      const kept = await Transaction.findOne({ _id: v.existingId, userId: req.user._id });
      return res.status(200).json({ ...(kept ? kept.toObject() : {}), merged: true, mergedInto: v.existingId });
    }
    if (v.verdict === 'possible') possibleDuplicateOf = v.existingId;
  }
  // Provenance for a share-sheet confirm (spec §8): stamp source + parse metadata + the
  // account fingerprint so a confirmed shared alert behaves like any imported row.
  const shared = source === 'share';
  const st = await resolveAccountStamp(req.user._id, (bankCode || '').toString().toLowerCase().slice(0, 24), (accountMask || '').toString().replace(/\D/g, '').slice(0, 4));
  const bCode = st.bankCode;
  const bMask = st.accountMask;
  const transaction = new Transaction({
    userId: req.user._id, date: new Date(date), description: description.trim(),
    amount: type === 'expense' ? -Math.abs(amount) : Math.abs(amount), category: categoryValue, categorySource, type,
    ...(shared ? { source: 'share', importedAt: new Date() } : {}),
    ...(source === 'receipt' ? { source: 'receipt' } : {}),
    ...(['cash', 'card', 'transfer'].includes(paymentMethod) ? { paymentMethod } : {}),
    ...(bank ? { bank: String(bank).slice(0, 40) } : {}),
    ...(bCode ? { bankCode: bCode } : {}), ...(bMask ? { accountMask: bMask } : {}),
    ...(parseConfidence ? { parseConfidence: String(parseConfidence).slice(0, 8) } : {}),
    ...(parseId ? { parseId: String(parseId).slice(0, 64) } : {}),
    ...(dedupeGroupId ? { dedupeGroupId: String(dedupeGroupId).slice(0, 64) } : {}),
    ...(clientRef ? { clientRef } : {}),
  });
  await transaction.save();
  rememberCategory(req.user._id, transaction.category, transaction.type === 'income' ? 'income' : 'expense');
  if (shared && bCode) { try { await touchUserAccount(req.user._id, { bankCode: bCode, bankName: bank || '', accountMask: bMask }, transaction.date); } catch { /* non-fatal */ } }
  await maybeLinkSubscription(req.user._id, { description: transaction.description, amount: transaction.amount, category: transaction.category, date: transaction.date, bankName: bank });
  if (transaction.type === 'expense') {
    checkBudgetAlert(req.user._id, transaction.category, new Date(transaction.date).toISOString().slice(0, 7));
  }
  res.status(201).json(possibleDuplicateOf ? { ...transaction.toObject(), possibleDuplicateOf } : transaction);
});
// Receipt scanning (Plus). The phone reads the receipt's text on-device and sends only
// that text: the photo never leaves the phone. The total and date come from the rules
// in lib/receipt; the AI may only name the shop and the category, from the text with
// every number and name removed, on the free stripped-data chain. Nothing is stored
// here (the user checks the fields and saves through POST /api/transactions), and the
// text is never logged.
const RECEIPT_CATEGORIES = [...GLOBAL_ELIGIBLE_CATEGORIES].filter((c) => !['Bank Charges', 'Subscriptions'].includes(c));
app.post('/api/receipts/parse', aiLimiter, auth, async (req, res) => {
  try {
    if (!hasFeature(req.user, 'receipts')) return res.status(402).json(upgradeRequired('receipts'));
    const text = String(req.body?.text || '').slice(0, 8000);
    if (!text.trim()) return res.status(400).json({ message: 'We couldn’t read any text in that photo. Try again in better light.' });
    const r = receipt.parseReceipt(text);
    let category = r.merchant ? categorise({ txn: { description: r.merchant, type: 'expense' } }).category : '';
    if (!RECEIPT_CATEGORIES.includes(category)) category = '';
    let assisted = false;
    if (aiProviders.strippedChain().length && (!r.merchant || !category)) {
      const redacted = receipt.redactForAi(text);
      try {
        const s = receipt.validateSuggestion(await receipt.suggestReceiptLLM(redacted, RECEIPT_CATEGORIES, (q) => aiProviders.runStripped(q)), redacted, RECEIPT_CATEGORIES);
        if (!r.merchant && s.merchant) { r.merchant = s.merchant; assisted = true; }
        if (!category && s.category) { category = s.category; assisted = true; }
      } catch (e) { console.error('[receipts/parse] ai', e.message); }
    }
    res.json({ total: r.total, date: r.date, merchant: r.merchant, category, confidence: r.confidence, assisted, categories: RECEIPT_CATEGORIES });
  } catch (e) { console.error('[receipts/parse]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Edit a transaction (also teaches the categorizer when the category changes).
app.put('/api/transactions/:id', auth, async (req, res) => {
  try {
    const txn = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    // Round 14 Part F: a split's amount and kind are fixed, or the parts would stop adding up.
    if (txn.type === 'split') return res.status(409).json({ message: 'This payment is split. Undo the split to change it.' });
    if (txn.splitParentId && (req.body.amount !== undefined || req.body.type !== undefined)) return res.status(409).json({ message: 'This is part of a split. Undo the split to change its amount.' });
    let { date, description, amount, category, type } = req.body;
    // Round 14 Part H: an edit that waited on the phone says what the person saw (`before`). A field
    // the server changed since then keeps the server's value and is reported back as a conflict.
    let conflicts = [];
    if (req.body.queued === true && req.body.before && typeof req.body.before === 'object') {
      const r = queuedWrites.resolveQueuedEdit(
        { date: txn.date, description: txn.description, amount: Math.abs(txn.amount), category: txn.category, type: txn.type, note: txn.note },
        { date, description, amount, category, type, note: req.body.note },
        req.body.before,
      );
      conflicts = r.conflicts;
      for (const f of conflicts) { if (f === 'note') delete req.body.note; }
      if (conflicts.includes('date')) date = undefined;
      if (conflicts.includes('description')) description = undefined;
      if (conflicts.includes('amount')) amount = undefined;
      if (conflicts.includes('category')) category = undefined;
      if (conflicts.includes('type')) type = undefined;
    }
    const categoryChanged = category !== undefined && category.trim() !== txn.category;
    // Every correction is logged for learning (personal rules + the weekly report).
    const before = { description: txn.description, category: txn.category, type: txn.type, amount: Math.abs(txn.amount) };
    if (date !== undefined) txn.date = new Date(date);
    if (description !== undefined) txn.description = description.trim();
    if (type !== undefined) txn.type = type;
    if (typeof req.body.note === 'string') txn.note = req.body.note.trim().slice(0, 200);
    if (category !== undefined) { txn.category = category.trim(); if (categoryChanged) { txn.categorySource = 'rule'; txn.categoryGuessed = false; } }
    // "Paid from / Received into": the account, a bank by name, or cash.
    if (req.body.paymentMethod === 'cash') { txn.paymentMethod = 'cash'; txn.bank = ''; txn.bankCode = ''; txn.accountMask = ''; }
    else if (req.body.bank !== undefined) {
      const st = await resolveAccountStamp(req.user._id, String(req.body.bankCode || '').toLowerCase().slice(0, 24), String(req.body.accountMask || '').replace(/\D/g, '').slice(0, 4));
      txn.bank = String(req.body.bank || '').slice(0, 40);
      txn.bankCode = st.bankCode || ''; txn.accountMask = st.accountMask || '';
      if (txn.paymentMethod === 'cash') txn.paymentMethod = '';
    }
    const newType = type !== undefined ? type : txn.type;
    if (amount !== undefined) {
      const a = Math.abs(parseFloat(amount));
      txn.amount = newType === 'expense' ? -a : a;
    } else if (type !== undefined) {
      // Type flipped but amount unchanged - fix the sign.
      const a = Math.abs(txn.amount);
      txn.amount = newType === 'expense' ? -a : a;
    }
    await txn.save();
    if (categoryChanged) logCorrection(req.user._id, 'category', { description: before.description, from: before.category, to: txn.category });
    if (description !== undefined && txn.description !== before.description) logCorrection(req.user._id, 'merchant', { description: before.description, from: before.description, to: txn.description });
    if (type !== undefined && type !== before.type && ['income', 'expense'].includes(type)) logCorrection(req.user._id, 'direction', { description: txn.description, from: before.type, to: type, bankCode: txn.bankCode });
    if (amount !== undefined && Math.abs(Math.abs(parseFloat(amount)) - before.amount) >= 0.01) logCorrection(req.user._id, 'amount', { description: txn.description, from: before.amount, to: Math.abs(parseFloat(amount)), bankCode: txn.bankCode });
    if (categoryChanged) {
      await learnCategories(req.user._id, [{ description: txn.description, category: txn.category }]);
      // "or any other way": a manual recategorise to Subscriptions also surfaces it.
      await maybeLinkSubscription(req.user._id, { description: txn.description, amount: txn.amount, category: txn.category, date: txn.date, bankName: txn.bank });
      rememberCategory(req.user._id, txn.category, txn.type === 'income' ? 'income' : 'expense');
    }
    res.json(conflicts.length ? { ...txn.toObject(), conflicts } : txn);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// "Always put [merchant] in [category]": saves the personal rule for this merchant and
// also moves the user's past matching spending/income rows into that category.
// Returns how many OTHER rows changed (the app shows "Updated N past transactions").
app.post('/api/transactions/:id/apply-rule', auth, async (req, res) => {
  try {
    const txn = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    if (!['income', 'expense'].includes(txn.type)) return res.status(400).json({ message: 'Only income and spending can have a rule.' });
    const category = String((req.body && req.body.category) || txn.category || '').trim();
    if (!category || (categoryCatalogue.categoryById(category) || {}).retired) return res.status(400).json({ message: 'Pick a category first.' });
    const key = deriveCategoryKey(txn.description);
    if (!key) return res.status(400).json({ message: 'This one has no name we can match on.' });
    if (txn.category !== category || txn.categorySource !== 'rule') { txn.category = category; txn.categorySource = 'rule'; await txn.save(); }
    await learnCategories(req.user._id, [{ description: txn.description, category }]);
    const rows = await Transaction.find({ userId: req.user._id, type: txn.type, _id: { $ne: txn._id }, category: { $ne: category } })
      .select('_id description').lean();
    const ids = rows.filter((r) => deriveCategoryKey(r.description) === key).map((r) => r._id);
    if (ids.length) await Transaction.updateMany({ _id: { $in: ids }, userId: req.user._id }, { $set: { category, categorySource: 'rule' } });
    res.json({ updated: ids.length, key, category });
  } catch (e) { console.error('[apply-rule]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// ── Personal rules (You > Categories and rules) ──
// apply-rule above only ever creates a LearnedCategory row; there was no way for
// the user to see or undo one afterward. `key` is a normalised merchant string
// ("kilimanjaro restaurant lekki"), readable as-is once title-cased on the client.
app.get('/api/rules', auth, async (req, res) => {
  const rows = await LearnedCategory.find({ userId: req.user._id }).sort({ updatedAt: -1 }).lean();
  res.json({ rules: rows.map((r) => ({ id: r._id, key: r.key, category: r.category, updatedAt: r.updatedAt })) });
});
app.delete('/api/rules/:id', auth, async (req, res) => {
  const row = await LearnedCategory.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!row) return res.status(404).json({ message: 'Rule not found' });
  res.json({ message: 'Rule deleted' });
});

// Batch delete by id list.
app.post('/api/transactions/batch-delete', auth, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ message: 'No transactions selected' });
    const r = await Transaction.deleteMany({ _id: { $in: ids }, userId: req.user._id });
    res.json({ message: `Deleted ${r.deletedCount} transaction(s)`, count: r.deletedCount });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Delete an entire imported statement (one upload = one importBatch).
app.delete('/api/transactions/batch/:batchId', auth, async (req, res) => {
  try {
    const r = await Transaction.deleteMany({ userId: req.user._id, importBatch: req.params.batchId });
    res.json({ message: `Deleted ${r.deletedCount} transaction(s)`, count: r.deletedCount });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

app.delete('/api/transactions/:id', auth, async (req, res) => {
  const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
  if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
  if (transaction.splitParentId) return res.status(409).json({ message: 'This is part of a split. Undo the split first.' });
  // Deleting the original of a split takes its parts with it, so nothing is left counting.
  if (transaction.type === 'split') await Transaction.deleteMany({ userId: req.user._id, splitParentId: String(transaction._id) });
  await Transaction.findByIdAndDelete(req.params.id);
  res.json({ message: 'Transaction deleted' });
});

// Budgets
app.get('/api/budgets', auth, async (req, res) => {
  // Optional ?month=YYYY-MM filter; defaults to the current month.
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '')
    ? req.query.month
    : new Date().toISOString().slice(0, 7);
  const budgets = await Budget.find({ userId: req.user._id, month });
  res.json(budgets);
});
app.post('/api/budgets', auth, async (req, res) => {
  const { category, amount, month } = req.body;
  if (!category || !amount) return res.status(400).json({ message: 'Category and amount required' });
  const currentMonth = month || new Date().toISOString().slice(0, 7);
  const existing = await Budget.findOne({ userId: req.user._id, category: category.trim(), month: currentMonth });
  if (existing) return res.status(400).json({ message: `Budget for ${category} already exists for ${currentMonth}` });
  const budget = new Budget({ userId: req.user._id, category: category.trim(), amount: Math.abs(amount), month: currentMonth });
  await budget.save();
  rememberCategory(req.user._id, budget.category, 'expense');
  await awardXp(req.user._id, 'budget_set', xp.keys.budget(budget.month, budget.category));
  res.status(201).json(budget);
});
app.delete('/api/budgets/:id', auth, async (req, res) => {
  const budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id });
  if (!budget) return res.status(404).json({ message: 'Budget not found' });
  await Budget.findByIdAndDelete(req.params.id);
  res.json({ message: 'Budget deleted' });
});

// ── Custom categories (round 6, part B item 5) ──
// The user's own additions to the fixed category lists (web/mobile constants),
// so a name typed via "Other" on any screen shows up in every picker afterwards.
app.get('/api/categories', auth, async (req, res) => {
  const rows = await CustomCategory.find({ userId: req.user._id }).sort({ createdAt: 1 }).lean();
  res.json({
    categories: rows.map((r) => ({ id: r._id, name: r.name, type: r.type })),
    expense: rows.filter((r) => r.type === 'expense').map((r) => r.name),
    income: rows.filter((r) => r.type === 'income').map((r) => r.name),
  });
});

// Called the moment a custom name is confirmed (any "+ Other" dialog). Upserts so
// the same screen can call it every time without worrying about duplicates.
app.post('/api/categories', auth, async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 40);
  const type = req.body?.type === 'income' ? 'income' : 'expense';
  if (!name || /^other(\s+income)?$/i.test(name)) return res.status(400).json({ message: 'Give this category a real name.' });
  const nameLower = name.toLowerCase();
  const row = await CustomCategory.findOneAndUpdate(
    { userId: req.user._id, type, nameLower },
    { $setOnInsert: { userId: req.user._id, type, nameLower, name } },
    { upsert: true, new: true },
  );
  res.status(201).json({ id: row._id, name: row.name, type: row.type });
});

// Rename: also carries every transaction and budget already filed under the old
// name forward to the new one, so the picker and the ledger never disagree.
app.patch('/api/categories/:id', auth, async (req, res) => {
  const row = await CustomCategory.findOne({ _id: req.params.id, userId: req.user._id });
  if (!row) return res.status(404).json({ message: 'Category not found' });
  const name = String(req.body?.name || '').trim().slice(0, 40);
  if (!name || /^other(\s+income)?$/i.test(name)) return res.status(400).json({ message: 'Give this category a real name.' });
  const nameLower = name.toLowerCase();
  const dupe = await CustomCategory.findOne({ userId: req.user._id, type: row.type, nameLower, _id: { $ne: row._id } });
  if (dupe) return res.status(400).json({ message: `You already have a category called "${dupe.name}".` });
  const oldName = row.name;
  row.name = name; row.nameLower = nameLower;
  await row.save();
  const [txnResult, budgetResult] = await Promise.all([
    Transaction.updateMany({ userId: req.user._id, category: oldName }, { $set: { category: name } }),
    Budget.updateMany({ userId: req.user._id, category: oldName }, { $set: { category: name } }),
  ]);
  res.json({
    id: row._id, name: row.name, type: row.type,
    updated: (txnResult.modifiedCount || 0) + (budgetResult.modifiedCount || 0),
  });
});

// Delete: asks where its transactions go (default: Other / Other Income).
app.delete('/api/categories/:id', auth, async (req, res) => {
  const row = await CustomCategory.findOne({ _id: req.params.id, userId: req.user._id });
  if (!row) return res.status(404).json({ message: 'Category not found' });
  const reassignTo = String(req.body?.reassignTo || (row.type === 'income' ? 'Other Income' : 'Other')).trim().slice(0, 40) || 'Other';
  const [txnResult] = await Promise.all([
    Transaction.updateMany({ userId: req.user._id, category: row.name }, { $set: { category: reassignTo } }),
    Budget.deleteMany({ userId: req.user._id, category: row.name }), // a budget for a category that no longer exists doesn't make sense to keep
    CustomCategory.deleteOne({ _id: row._id }),
  ]);
  res.json({ message: 'Category deleted', reassignedTo: reassignTo, updated: txnResult.modifiedCount || 0 });
});

// ── Category preferences: rename, hide, merge, delete (round 6, Block 3, 5.1) ──
// Operates on the fixed catalogue (constants/categories.js) - "Food", "Entertainment"
// and so on - which is a different thing from CustomCategory above (a name the user
// typed themselves via "+ Other"). lib/categoryOps.js decides every plan; everything
// here is the Mongo side those plans were written to be tested without.
app.get('/api/category-prefs', auth, async (req, res) => {
  const renames = req.user.categoryRenames || {};
  const hidden = new Set(req.user.hiddenCategoryIds || []);
  const categories = categoryCatalogue.CATEGORIES.map((c) => ({
    id: c.id, name: displayNameFor(c.id, renames), group: c.group, icon: c.icon,
    colorToken: c.colorToken, effect: c.effect, budgetable: c.budgetable,
    hidden: hidden.has(c.id), renamed: !!renames[c.id],
  }));
  res.json({ categories });
});

// 5.1 rule 1: presentation only. The stored category id on every Transaction/Budget/
// rule row is untouched - displayNameFor() is the one place the rename takes effect.
app.patch('/api/category-prefs/:id/rename', auth, async (req, res) => {
  try {
    const renames = categoryOps.renamePatch(req.user.categoryRenames || {}, req.params.id, req.body?.name);
    await User.updateOne({ _id: req.user._id }, { $set: { categoryRenames: renames } });
    res.json({ id: req.params.id, name: renames[req.params.id] });
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// 5.1 rule 2: removes it from pickers; every row that already carries this category
// id keeps it and keeps showing it on Transaction detail, Insights and the budget it
// was filed under - hiding is about what a picker offers next, not what happened.
app.patch('/api/category-prefs/:id/hide', auth, async (req, res) => {
  const hidden = categoryOps.hidePatch(req.user.hiddenCategoryIds || [], req.params.id, !!req.body?.hidden);
  await User.updateOne({ _id: req.user._id }, { $set: { hiddenCategoryIds: hidden } });
  res.json({ id: req.params.id, hidden: hidden.includes(req.params.id) });
});

// Moves every Transaction, Budget and merchant rule (LearnedCategory) row filed
// under `fromId` to `intoId`, and keeps a 24-hour undo record of exactly the rows it
// touched (categoryOps.undoRecord) - nothing added to `intoId` naturally in the
// meantime is swept up by the undo.
async function mergeCategoryRows(userId, plan) {
  const [txns, budgets, rules] = await Promise.all([
    Transaction.find({ userId, category: plan.fromId }, { _id: 1 }).lean(),
    Budget.find({ userId, category: plan.fromId }, { _id: 1 }).lean(),
    LearnedCategory.find({ userId, category: plan.fromId }, { _id: 1 }).lean(),
  ]);
  const transactionIds = txns.map((t) => t._id);
  const budgetIds = budgets.map((b) => b._id);
  const ruleIds = rules.map((r) => r._id);
  await Promise.all([
    transactionIds.length ? Transaction.updateMany({ _id: { $in: transactionIds } }, { $set: { category: plan.intoId } }) : null,
    budgetIds.length ? Budget.updateMany({ _id: { $in: budgetIds } }, { $set: { category: plan.intoId } }) : null,
    ruleIds.length ? LearnedCategory.updateMany({ _id: { $in: ruleIds } }, { $set: { category: plan.intoId } }) : null,
  ]);
  const record = categoryOps.undoRecord(plan, { transactionIds, budgetIds, ruleIds });
  await CategoryMergeUndo.create({ userId, ...record });
  return { transactionIds: transactionIds.length, budgetIds: budgetIds.length, ruleIds: ruleIds.length };
}

app.post('/api/category-prefs/merge', auth, async (req, res) => {
  try {
    const plan = categoryOps.mergePlan(req.body?.fromId, req.body?.intoId);
    const counts = await mergeCategoryRows(req.user._id, plan);
    res.json({ message: 'Merged', fromId: plan.fromId, intoId: plan.intoId, updated: counts, undoWindowMs: categoryOps.UNDO_WINDOW_MS });
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// 5.1 rule 4: delete is a merge into Other/Other Income (fallbackFor), same undo.
app.delete('/api/category-prefs/:id', auth, async (req, res) => {
  try {
    const plan = categoryOps.deletePlan(req.params.id);
    const counts = await mergeCategoryRows(req.user._id, plan);
    res.json({ message: 'Deleted', fromId: plan.fromId, intoId: plan.intoId, updated: counts, undoWindowMs: categoryOps.UNDO_WINDOW_MS });
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// Reverts the single most recent merge/delete, if it is still inside its 24-hour
// window - exactly the rows it moved, nothing added to the target category since.
app.post('/api/category-prefs/undo', auth, async (req, res) => {
  const record = await CategoryMergeUndo.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  if (!record || !categoryOps.canUndo(record)) return res.status(404).json({ message: 'Nothing to undo.' });
  await Promise.all([
    record.transactionIds.length ? Transaction.updateMany({ _id: { $in: record.transactionIds } }, { $set: { category: record.fromId } }) : null,
    record.budgetIds.length ? Budget.updateMany({ _id: { $in: record.budgetIds } }, { $set: { category: record.fromId } }) : null,
    record.ruleIds.length ? LearnedCategory.updateMany({ _id: { $in: record.ruleIds } }, { $set: { category: record.fromId } }) : null,
    CategoryMergeUndo.deleteOne({ _id: record._id }),
  ]);
  res.json({
    message: 'Undone', fromId: record.fromId, intoId: record.intoId,
    reverted: { transactionIds: record.transactionIds.length, budgetIds: record.budgetIds.length, ruleIds: record.ruleIds.length },
  });
});

// ── Merchant name rules (round 6, Block 3, 5.3) ──
// "Users can rename a merchant once for everywhere": one rule per (user, merchantKey),
// read by lib/cleanName.js's "user's own rule" step via loadNameRules()/nameRuleFor()
// above - cardName() and GET /api/transactions both already call through this.
app.patch('/api/merchant-names/:key/rename', auth, async (req, res) => {
  const key = String(req.params.key || '').trim();
  const name = String(req.body?.name || '').trim().slice(0, 60);
  if (!key) return res.status(400).json({ message: 'No merchant to rename.' });
  if (!name) return res.status(400).json({ message: 'Give it a name.' });
  const row = await MerchantNameRule.findOneAndUpdate(
    { userId: req.user._id, merchantKey: key },
    { $set: { userRule: name } },
    { upsert: true, new: true },
  );
  res.json({ merchantKey: key, name: row.userRule });
});

// The close-spelling suggestion cleanName() returns is never auto-applied (5.3's own
// "suggest only"); this is what the user accepting it calls. The same name confirmed
// twice in a row becomes the learned name; a different one resets the count to 1,
// since two different guesses in a row should not quietly average into either.
app.post('/api/merchant-names/:key/confirm', auth, async (req, res) => {
  const key = String(req.params.key || '').trim();
  const name = String(req.body?.name || '').trim().slice(0, 60);
  const logo = String(req.body?.logo || '').trim().slice(0, 80);
  if (!key || !name) return res.status(400).json({ message: 'Nothing to confirm.' });
  const existing = await MerchantNameRule.findOne({ userId: req.user._id, merchantKey: key }).lean();
  const sameName = existing && existing.learnedName === name;
  const confirmations = sameName ? (existing.confirmations || 0) + 1 : 1;
  const row = await MerchantNameRule.findOneAndUpdate(
    { userId: req.user._id, merchantKey: key },
    { $set: { learnedName: name, learnedLogo: logo, confirmations } },
    { upsert: true, new: true },
  );
  res.json({ merchantKey: key, learnedName: row.learnedName, confirmations: row.confirmations, learned: row.confirmations >= 2 });
});

// Corper starter preset: seed a ₦77k NYSC allawee budget for this month plus an
// after-service savings goal. Idempotent: skips any category that already has a
// budget this month and won't duplicate the goal. Powers the /corper funnel so a
// corper is set up in one tap. Amounts total ₦77,000 (needs ₦45k, savings ₦20k,
// fun ₦12k); the user can edit any of them afterwards.
const CORPER_BUDGET = [
  { category: 'Transport', amount: 18000 },
  { category: 'Food', amount: 22000 },
  { category: 'Airtime & Data', amount: 5000 },
  { category: 'Savings', amount: 20000 },
  { category: 'Entertainment', amount: 12000 },
];
app.post('/api/presets/corper', auth, async (req, res) => {
  try {
    const month = new Date().toISOString().slice(0, 7);
    const existing = await Budget.find({ userId: req.user._id, month }, { category: 1 }).lean();
    const have = new Set(existing.map((b) => b.category));
    const toCreate = CORPER_BUDGET.filter((b) => !have.has(b.category));
    if (toCreate.length) {
      await Budget.insertMany(toCreate.map((b) => ({ userId: req.user._id, category: b.category, amount: b.amount, month })));
    }
    let goalCreated = false;
    const goalName = 'After Service Fund';
    const goalExists = await Goal.findOne({ userId: req.user._id, name: goalName });
    if (!goalExists) {
      const deadline = new Date(); deadline.setMonth(deadline.getMonth() + 12);
      await Goal.create({ userId: req.user._id, name: goalName, target: 240000, current: 0, deadline, category: 'Savings' });
      goalCreated = true;
    }
    res.json({ ok: true, budgetsCreated: toCreate.length, budgetsSkipped: CORPER_BUDGET.length - toCreate.length, goalCreated, month });
  } catch (e) { console.error('[presets/corper]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The Automonie WhatsApp channel: one link for every signup (waitlist, corper, beta),
// the app, the website and the emails. Change it with WHATSAPP_CHANNEL_URL on the host
// (default in lib/promo.js). The old community and beta group links are retired.
const WHATSAPP_CHANNEL_URL = promo.channelUrl();
const groupUrlFor = () => WHATSAPP_CHANNEL_URL;

// Public notices for the website and the app (no sign-in): the PIXLCO vote banner.
app.get('/api/public/promo', (req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ pixlco: promo.pixlcoVote(), whatsappChannel: WHATSAPP_CHANNEL_URL });
});

// Waitlist - public signup from the marketing site (rate-limited, deduped).
app.post('/api/waitlist', authLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim().slice(0, 120);
    // WhatsApp number - keep digits and a leading +, cap length. Optional.
    const phone = String(req.body.phone || '').replace(/[^\d+]/g, '').slice(0, 20);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    const result = await Waitlist.updateOne(
      { email },
      { $setOnInsert: { email, name, phone, source: String(req.body.source || 'website').slice(0, 40) } },
      { upsert: true },
    );
    // Backfill the WhatsApp number if they signed up before we collected it.
    if (!result.upsertedCount && phone) await Waitlist.updateOne({ email, $or: [{ phone: '' }, { phone: { $exists: false } }] }, { $set: { phone } });
    sendWelcome('waitlist', email).catch(() => {});
    res.json({ ok: true, message: "You're on the list! We'll email you at launch.", groupUrl: groupUrlFor(req.body.source) });
  } catch (e) { console.error('[waitlist]', e.message); res.status(500).json({ message: 'Could not join the waitlist. Try again.' }); }
});
// ── Welcome emails (lib/welcomeEmails) ─────────────────────────────────────────
// Each is sent at most once per address: the send is claimed by setting its
// timestamp first, so a double signup (or two quick clicks) can't send it twice.
// With BREVO_TEMPLATE_WAITLIST_WELCOME / BREVO_TEMPLATE_NEWSLETTER_WELCOME set, the
// email goes through that Brevo template (copy edited in Brevo, no deploy); without,
// it uses the built-in version. WELCOME_HEADER_URL is the header image (the GIF).
const WELCOME_TEMPLATES = {
  waitlist: () => Number(process.env.BREVO_TEMPLATE_WAITLIST_WELCOME) || 0,
  newsletter: () => Number(process.env.BREVO_TEMPLATE_NEWSLETTER_WELCOME) || 0,
};
const unsubUrlFor = (token) => `${PUBLIC_API_URL}/unsubscribe?token=${token}`;
async function ensureUnsubToken(doc) {
  if (doc.unsubToken) return doc.unsubToken;
  const token = crypto.randomBytes(16).toString('hex');
  await Waitlist.updateOne({ _id: doc._id }, { $set: { unsubToken: token } });
  return token;
}
async function sendWelcome(kind, email) {
  if (!emailConfigured()) return false;
  const field = kind === 'newsletter' ? 'welcomeNewsletterAt' : 'welcomeWaitlistAt';
  const doc = await Waitlist.findOneAndUpdate({ email, [field]: null, unsubscribed: { $ne: true } }, { $set: { [field]: new Date() } }, { new: true });
  if (!doc) return false; // already welcomed, or unsubscribed
  try {
    const params = {
      firstName: (doc.name || '').trim().split(/\s+/)[0] || '',
      whatsappUrl: groupUrlFor(doc.source),
      unsubscribeUrl: unsubUrlFor(await ensureUnsubToken(doc)),
      headerImageUrl: process.env.WELCOME_HEADER_URL || '',
    };
    const templateId = WELCOME_TEMPLATES[kind]();
    if (templateId) {
      await axios.post('https://api.brevo.com/v3/smtp/email', { to: [{ email }], templateId, params }, {
        headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' }, timeout: 15000,
      });
    } else {
      const m = kind === 'newsletter'
        ? welcomeEmails.newsletterWelcome({ name: doc.name, unsubscribeUrl: params.unsubscribeUrl, headerImageUrl: params.headerImageUrl })
        : welcomeEmails.waitlistWelcome({ name: doc.name, whatsappUrl: params.whatsappUrl, headerImageUrl: params.headerImageUrl });
      const send = kind === 'newsletter' ? sendNewsletterEmail : sendEmail;
      await send({ to: email, subject: m.subject, text: m.text, html: m.html });
    }
    return true;
  } catch (e) {
    // Let a later signup try again.
    await Waitlist.updateOne({ _id: doc._id }, { $set: { [field]: null } }).catch(() => {});
    console.error(`[welcome:${kind}]`, e.response?.data?.message || e.message);
    return false;
  }
}

// Newsletter signup (the site's newsletter form). Joins the same list as the waitlist,
// flags it as a newsletter subscriber (re-subscribing after an unsubscribe), and sends
// the newsletter welcome once.
app.post('/api/newsletter/subscribe', authLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim().slice(0, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    await Waitlist.updateOne(
      { email },
      { $setOnInsert: { email, name, source: String(req.body.source || 'newsletter').slice(0, 40) }, $set: { newsletter: true, unsubscribed: false } },
      { upsert: true },
    );
    sendWelcome('newsletter', email).catch(() => {});
    res.json({ ok: true, message: 'You’re subscribed. Check your inbox for a welcome email.' });
  } catch (e) { console.error('[newsletter/subscribe]', e.message); res.status(500).json({ message: 'Could not subscribe. Try again.' }); }
});

app.get('/api/admin/waitlist', auth, superAdminAuth, async (req, res) => {
  try {
    const [items, count] = await Promise.all([
      Waitlist.find().sort({ createdAt: -1 }).limit(2000).lean(),
      Waitlist.countDocuments(),
    ]);
    res.json({ count, items });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// ── Newsletter (to the waitlist) ────────────────────────────────────────────────
const PUBLIC_API_URL = process.env.PUBLIC_API_URL || 'https://api.automonie.com';

// Newsletter image upload (graphics). Stores the image and returns a public URL to drop
// into the email. Images only, 5 MB cap.
const newsletterImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, /^image\//.test(file.mimetype)),
});
app.post('/api/admin/newsletter/image', auth, newsletterAuth, (req, res) => {
  newsletterImageUpload.single('image')(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message || 'Upload failed' });
    if (!req.file) return res.status(400).json({ message: 'Please choose an image (max 5 MB).' });
    try {
      const asset = await NewsletterAsset.create({ data: req.file.buffer, contentType: req.file.mimetype, createdBy: req.user.email });
      res.json({ url: `${PUBLIC_API_URL}/api/newsletter/asset/${asset._id}` });
    } catch (e) { console.error('[newsletter/image]', e.message); res.status(500).json({ message: 'Could not save the image.' }); }
  });
});
// Import a Word (.docx) draft: convert to HTML for the editor to review before sending.
const docxUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
app.post('/api/admin/newsletter/import-docx', auth, newsletterAuth, (req, res) => {
  docxUpload.single('file')(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message || 'Upload failed' });
    if (!req.file) return res.status(400).json({ message: 'Choose a .docx file.' });
    if (!/word|officedocument|\.docx$/i.test(req.file.mimetype + req.file.originalname)) {
      return res.status(400).json({ message: 'That doesn’t look like a .docx Word file.' });
    }
    try {
      const result = await mammoth.convertToHtml({ buffer: req.file.buffer });
      res.json({ html: sanitizeNewsletterBody(result.value || '') });
    } catch (e) { console.error('[import-docx]', e.message); res.status(500).json({ message: 'Could not read that document.' }); }
  });
});

// Public: serve a newsletter image so email clients (and the composer preview) can load it.
app.get('/api/newsletter/asset/:id', async (req, res) => {
  try {
    const a = await NewsletterAsset.findById(req.params.id);
    if (!a) return res.status(404).end();
    res.set('Content-Type', a.contentType);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(a.data);
  } catch { res.status(404).end(); }
});

// Strip anything unsafe/unwanted from the visual editor's HTML before it goes out:
// scripts, styles, iframes, event handlers and javascript: URLs. Keeps ordinary
// formatting tags (b/i/u/h/p/ul/a/img/font/span with inline styles).
function sanitizeNewsletterBody(html) {
  return (html || '')
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')  // onclick=, onerror=, …
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*(\2)/gi, '$1=$2#$3');
}

// Wrap the admin's body in a simple branded shell + a one-click unsubscribe footer.
function newsletterHtml(bodyHtml, unsubUrl) {
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#0b1326">
    <div style="padding:20px 4px;font-weight:800;font-size:20px;color:#0f6e56">automonie</div>
    <div style="background:#fff;border:1px solid #e7ebf1;border-radius:14px;padding:22px 22px 8px;line-height:1.6;font-size:16px">${bodyHtml}</div>
    <p style="color:#8a97a8;font-size:12px;line-height:1.6;padding:16px 6px">
      You're getting this because you joined the Automonie waitlist.
      <a href="${unsubUrl}" style="color:#8a97a8">Unsubscribe</a>.
    </p>
  </div>`;
}
function newsletterText(bodyHtml, unsubUrl) {
  const plain = bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return `${plain}\n\nYou joined the Automonie waitlist. Unsubscribe: ${unsubUrl}`;
}

// How many subscribers a send would reach right now.
app.get('/api/admin/newsletter/audience', auth, newsletterAuth, async (req, res) => {
  try {
    const [active, total, recent] = await Promise.all([
      Waitlist.countDocuments({ unsubscribed: { $ne: true } }),
      Waitlist.countDocuments(),
      Newsletter.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);
    res.json({ active, total, unsubscribed: total - active, history: recent });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Send a test to the admin's own address (no real audience touched).
app.post('/api/admin/newsletter/test', auth, newsletterAuth, async (req, res) => {
  try {
    if (!emailConfigured()) return res.status(503).json({ message: 'Email is not configured (set BREVO_API_KEY).' });
    const subject = (req.body?.subject || '').toString().trim();
    const body = sanitizeNewsletterBody((req.body?.html || '').toString().trim());
    if (!subject || !body) return res.status(400).json({ message: 'Subject and body are required.' });
    const to = req.body?.to || req.user.email;
    const unsubUrl = `${PUBLIC_API_URL}/unsubscribe?token=preview`;
    await sendNewsletterEmail({ to, subject: `[TEST] ${subject}`, html: newsletterHtml(body, unsubUrl), text: newsletterText(body, unsubUrl) });
    res.json({ ok: true, to });
  } catch (e) { console.error('[newsletter/test]', e.response?.data || e.message); res.status(502).json({ message: 'Test send failed. Check the email config.' }); }
});

// Send the newsletter to every non-unsubscribed subscriber. Sequential, per-recipient
// (each gets their own unsubscribe link; no addresses are shared). Records the send.
app.post('/api/admin/newsletter/send', auth, newsletterAuth, async (req, res) => {
  try {
    if (!emailConfigured()) return res.status(503).json({ message: 'Email is not configured (set BREVO_API_KEY).' });
    const subject = (req.body?.subject || '').toString().trim();
    const body = sanitizeNewsletterBody((req.body?.html || '').toString().trim());
    if (!subject || !body) return res.status(400).json({ message: 'Subject and body are required.' });
    // Safety cap per run (Brevo free tier ~300/day). Override with ?limit=.
    const cap = Math.max(1, Math.min(5000, parseInt(req.body?.limit, 10) || 5000));

    const subs = await Waitlist.find({ unsubscribed: { $ne: true } }).select('email unsubToken').limit(cap).lean();
    let sent = 0, failed = 0;
    for (const s of subs) {
      try {
        let token = s.unsubToken;
        if (!token) { token = crypto.randomBytes(16).toString('hex'); await Waitlist.updateOne({ _id: s._id }, { $set: { unsubToken: token } }); }
        const unsubUrl = `${PUBLIC_API_URL}/unsubscribe?token=${token}`;
        await sendNewsletterEmail({ to: s.email, subject, html: newsletterHtml(body, unsubUrl), text: newsletterText(body, unsubUrl) });
        sent += 1;
      } catch (err) { failed += 1; console.error('[newsletter] to', s.email, err.response?.data?.message || err.message); }
      await new Promise((r) => setTimeout(r, 120)); // gentle pacing for the provider
    }
    await Newsletter.create({ subject, html: body, sent, failed, audience: subs.length, sentBy: req.user.email });
    res.json({ sent, failed, audience: subs.length });
  } catch (e) { console.error('[newsletter/send]', e.message); res.status(500).json({ message: 'Send failed.' }); }
});

// Public one-click unsubscribe (from the email footer). No auth; token identifies the
// subscriber. Returns a tiny confirmation page.
app.get('/unsubscribe', async (req, res) => {
  const token = (req.query.token || '').toString();
  const page = (msg) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Automonie</title><body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f6f8fa;margin:0"><div style="max-width:440px;margin:12vh auto;background:#fff;border:1px solid #e7ebf1;border-radius:16px;padding:28px;text-align:center"><div style="font-weight:800;font-size:20px;color:#0f6e56;margin-bottom:12px">automonie</div><p style="color:#0b1326;line-height:1.6;font-size:16px">${msg}</p></div></body>`;
  try {
    if (token && token !== 'preview') {
      const r = await Waitlist.updateOne({ unsubToken: token }, { $set: { unsubscribed: true } });
      if (r.matchedCount) return res.send(page("You're unsubscribed. You won't get any more Automonie emails. Change your mind? Just rejoin the waitlist."));
      // An app user's one-click unsubscribe from product emails (announcements). Service
      // messages about the app or the account are not product emails and still arrive.
      const au = await User.updateOne({ announcementUnsubToken: token }, { $set: { productEmails: false } });
      if (au.matchedCount) return res.send(page("You're unsubscribed from product emails. We will still email you about your account or if the app has a problem."));
    }
    res.send(page('This unsubscribe link is invalid or has already been used.'));
  } catch (e) { res.status(500).send(page('Something went wrong. Please try again later.')); }
});

// Correction rate by bank, source and parser version. Tells us which parsers are
// weakest, useful from day one (before any ML exists).
app.get('/api/admin/parse-corrections/stats', auth, superAdminAuth, async (req, res) => {
  try {
    const groupBy = (field) => ParseCorrection.aggregate([
      { $group: { _id: `$${field}`, total: { $sum: 1 }, corrected: { $sum: { $cond: ['$wasCorrected', 1, 0] } } } },
      { $project: { _id: 0, key: '$_id', total: 1, corrected: 1,
        correctionRate: { $round: [{ $multiply: [{ $cond: [{ $gt: ['$total', 0] }, { $divide: ['$corrected', '$total'] }, 0] }, 100] }, 1] } } },
      { $sort: { total: -1 } },
    ]);
    const [byBank, bySource, byParser, byField, totals] = await Promise.all([
      groupBy('bankCode'), groupBy('source'), groupBy('parserVersion'),
      ParseCorrection.aggregate([
        { $unwind: '$correctedFields' },
        { $group: { _id: '$correctedFields', count: { $sum: 1 } } },
        { $project: { _id: 0, field: '$_id', count: 1 } }, { $sort: { count: -1 } },
      ]),
      ParseCorrection.aggregate([{ $group: { _id: null, total: { $sum: 1 }, corrected: { $sum: { $cond: ['$wasCorrected', 1, 0] } } } }]),
    ]);
    const t = totals[0] || { total: 0, corrected: 0 };
    res.json({
      total: t.total, corrected: t.corrected,
      overallCorrectionRate: t.total ? Math.round((t.corrected / t.total) * 1000) / 10 : 0,
      byBank, bySource, byParser, mostCorrectedFields: byField,
    });
  } catch (e) { console.error('[pc-stats]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The ingestion accuracy dashboard (spec A7). Combines the correction log (how often
// users fix a parsed field, per bank/source/field: amount + direction fixes are the
// emergencies) with the reconciliation log (what % of statement imports balance, per
// bank). One glance answers: which bank is failing my users right now?
app.get('/api/admin/ingestion/accuracy', auth, superAdminAuth, async (req, res) => {
  try {
    const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
    // Per-bank correction breakdown incl. the critical amount/direction fixes.
    const corrByBank = await ParseCorrection.aggregate([
      { $group: {
        _id: '$bankCode',
        total: { $sum: 1 },
        corrected: { $sum: { $cond: ['$wasCorrected', 1, 0] } },
        amountFix: { $sum: { $cond: [{ $in: ['amount', { $ifNull: ['$correctedFields', []] }] }, 1, 0] } },
        directionFix: { $sum: { $cond: [{ $in: ['direction', { $ifNull: ['$correctedFields', []] }] }, 1, 0] } },
      } },
      { $sort: { total: -1 } },
    ]);
    const bySource = await ParseCorrection.aggregate([
      { $group: { _id: '$source', total: { $sum: 1 }, corrected: { $sum: { $cond: ['$wasCorrected', 1, 0] } } } },
      { $sort: { total: -1 } },
    ]);
    const byField = await ParseCorrection.aggregate([
      { $unwind: '$correctedFields' },
      { $group: { _id: '$correctedFields', count: { $sum: 1 } } }, { $sort: { count: -1 } },
    ]);
    const byPath = await ParseCorrection.aggregate([
      { $group: { _id: '$parserPath', count: { $sum: 1 } } }, { $sort: { count: -1 } },
    ]);
    const totalsA = await ParseCorrection.aggregate([
      { $group: { _id: null, total: { $sum: 1 }, corrected: { $sum: { $cond: ['$wasCorrected', 1, 0] } },
        amountFix: { $sum: { $cond: [{ $in: ['amount', { $ifNull: ['$correctedFields', []] }] }, 1, 0] } } } },
    ]);
    // Reconciliation health per bank + overall (statements only).
    const reconByBank = await ReconLog.aggregate([
      { $group: { _id: '$bank', imports: { $sum: 1 },
        checked: { $sum: { $cond: ['$checked', 1, 0] } },
        balanced: { $sum: { $cond: [{ $eq: ['$ok', true] }, 1, 0] } } } },
      { $sort: { imports: -1 } },
    ]);
    const reconTotals = await ReconLog.aggregate([
      { $group: { _id: null, imports: { $sum: 1 }, checked: { $sum: { $cond: ['$checked', 1, 0] } },
        balanced: { $sum: { $cond: [{ $eq: ['$ok', true] }, 1, 0] } } } },
    ]);

    const ct = totalsA[0] || { total: 0, corrected: 0, amountFix: 0 };
    const rt = reconTotals[0] || { imports: 0, checked: 0, balanced: 0 };
    const reconMap = new Map(reconByBank.map((r) => [r._id || '', r]));

    // Merge correction + reconcile per bank, and rank "worst" first (high correction
    // rate + amount fixes + low reconcile) so the failing banks surface at the top.
    const banks = corrByBank.map((b) => {
      const key = b._id || '(unknown)';
      const rec = reconMap.get((b._id || '')) || { imports: 0, checked: 0, balanced: 0 };
      const correctionRate = pct(b.corrected, b.total);
      const amountFixRate = pct(b.amountFix, b.total);
      const reconcileRate = pct(rec.balanced, rec.checked);
      return {
        bank: key, samples: b.total, correctionRate, amountFix: b.amountFix, amountFixRate, directionFix: b.directionFix,
        imports: rec.imports, reconcileChecked: rec.checked, reconcileRate,
        health: Math.round((amountFixRate * 2 + correctionRate + (rec.checked ? (100 - reconcileRate) : 0))),
      };
    });
    // Include banks that have imports but no corrections yet.
    for (const r of reconByBank) {
      const key = r._id || '';
      if (!corrByBank.some((b) => (b._id || '') === key)) {
        banks.push({ bank: key || '(unknown)', samples: 0, correctionRate: 0, amountFix: 0, amountFixRate: 0, directionFix: 0,
          imports: r.imports, reconcileChecked: r.checked, reconcileRate: pct(r.balanced, r.checked), health: r.checked ? (100 - pct(r.balanced, r.checked)) : 0 });
      }
    }
    banks.sort((a, b) => b.health - a.health);

    // Round 10, A6: per-category accuracy (of the rows we filed under a category, how many
    // the person left alone) and the share of all rows each source decided.
    const catAgg = await ParseCorrection.aggregate([
      { $match: { parsedCategory: { $ne: null } } },
      { $group: { _id: '$parsedCategory', total: { $sum: 1 },
        fixed: { $sum: { $cond: [{ $in: ['category', { $ifNull: ['$correctedFields', []] }] }, 1, 0] } } } },
      { $sort: { total: -1 } },
    ]);
    const srcAgg = await Transaction.aggregate([
      { $group: { _id: { $ifNull: ['$categorySource', ''] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    const srcTotal = srcAgg.reduce((n, r) => n + r.count, 0);

    res.json({
      categories: {
        byCategory: catAgg.map((c) => ({ category: c._id, samples: c.total, corrected: c.fixed, accuracy: pct(c.total - c.fixed, c.total) })),
        bySource: srcAgg.map((r) => ({ source: r._id || '(before round 10)', rows: r.count, share: pct(r.count, srcTotal) })),
      },
      corrections: {
        total: ct.total, corrected: ct.corrected, overallRate: pct(ct.corrected, ct.total),
        amountFix: ct.amountFix, amountFixRate: pct(ct.amountFix, ct.total),
        bySource: bySource.map((s) => ({ key: s._id || '(none)', total: s.total, corrected: s.corrected, rate: pct(s.corrected, s.total) })),
        byField: byField.map((f) => ({ field: f._id, count: f.count })),
        byParserPath: byPath.map((p) => ({ path: p._id || 'none', count: p.count })),
      },
      reconciliation: {
        imports: rt.imports, checked: rt.checked, balanced: rt.balanced,
        reconcileRate: pct(rt.balanced, rt.checked), checkedRate: pct(rt.checked, rt.imports),
      },
      banks,
    });
  } catch (e) { console.error('[ingestion-accuracy]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Round 10 Part B: a READ-ONLY breakdown of one account's Quick look queue, so the
// real queue can be measured on the deployed server. Part B had to fall back to a
// synthetic fixture because the local database holds no real account, which left the
// "5 or fewer cards" target unverified on real data.
//
// It rebuilds the queue exactly as /api/action-cards does, but deliberately does NOT
// call actionCardQueue(): that helper runs applyGuesses(), which WRITES categories.
// Measuring must not change what it measures, so the input and build are called
// directly here. Nothing in this handler writes.
app.get('/api/admin/queue-breakdown', auth, superAdminAuth, async (req, res) => {
  try {
    const email = String(req.query.email || '').trim().toLowerCase();
    const user = email ? await User.findOne({ email }) : req.user;
    if (!user) return res.status(404).json({ message: 'No such user' });
    const [input, skipRows] = await Promise.all([
      actionCardInput(user),
      ActionSkip.find({ userId: user._id }, { cardKey: 1, at: 1 }).lean(),
    ]);
    const skips = Object.fromEntries(skipRows.map((r) => [r.cardKey, r.at]));
    const built = actionCards.build(input, { skips });
    const tally = (rows, keyOf) => {
      const m = new Map();
      for (const r of rows) { const k = keyOf(r); m.set(k, (m.get(k) || 0) + 1); }
      return [...m].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, count }));
    };
    res.json({
      account: user.email,
      transactions: await Transaction.countDocuments({ userId: user._id }),
      total: built.cards.length,
      target: 5,
      byPriority: tally(built.cards, (c) => `p${c.priority}`),
      byKind: tally(built.cards, (c) => c.kind).map((r) => ({
        kind: r.key, priority: actionCards.PRIORITY[r.key] ?? null, cards: r.count,
      })),
      // What the rules kept OFF the queue, and why (below the floor, skipped past its
      // expiry, over the cap). A large queue_overflow count means the queue is merely
      // capped rather than genuinely short, which is the dishonest version of done.
      autoResolve: tally(built.autoResolve, (r) => `${r.kind}:${r.reason}`),
      limits: {
        askFloor: actionCards.ASK_FLOOR,
        maxQueue: actionCards.MAX_QUEUE,
        skipDays: actionCards.SKIP_DAYS,
        exemptFromFloorAndCap: [1, 2],
      },
    });
  } catch (e) { console.error('[queue-breakdown]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Let a user opt out of contributing anonymised parse corrections to training.
app.post('/api/me/training-optout', auth, async (req, res) => {
  try {
    req.user.trainingOptOut = !!req.body.optOut;
    await req.user.save();
    recordConsent(req.user._id, 'training', req.user.trainingOptOut ? 'revoked' : 'granted', { source: clientOf(req) || 'web' });
    res.json({ trainingOptOut: req.user.trainingOptOut });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});


// ── Insights front and centre (Round 5, 10) ──
// Numbers come from lib/insightFeed (plain arithmetic over the user's own rows).
const insightRows = (userId, days = 65) => Transaction.find(
  { userId, date: { $gte: new Date(Date.now() - days * 86400000) }, type: { $in: ['income', 'expense'] } },
  { date: 1, amount: 1, type: 1, category: 1, description: 1 },
).lean();
app.get('/api/insights/feed', auth, async (req, res) => {
  try {
    const insights = insightFeed.buildFeed(await insightRows(req.user._id), new Date(), {
      otherReadCardLastShownMonth: req.user.otherReadCardLastShownMonth || null,
    }).filter((i) => !insightCalendar.isHidden(req.user.insightFeedback, i.kind));
    // Round 13 Part H: one line, a percentage only. Rules work it out from the user's own rows.
    try {
      if (await flagOn('r13_savings_apps', req.user._id) && !insightCalendar.isHidden(req.user.insightFeedback, 'savings')) {
        const line = savingsInsight(await loadSavingsFigures(req.user));
        if (line) insights.push({ id: 'savings-share', kind: 'savings', route: '/plan', text: `${line}.` });
      }
    } catch (e) { /* the feed still works without it */ }
    // 5.1 rule 6: mark it shown only once it is actually about to reach the user,
    // same "decide, then persist" split the pure builder's own comment describes.
    const shownThisMonth = insights.find((i) => i.kind === 'other');
    if (shownThisMonth) {
      const monthKey = new Date().toISOString().slice(0, 7);
      if (req.user.otherReadCardLastShownMonth !== monthKey) {
        User.updateOne({ _id: req.user._id }, { $set: { otherReadCardLastShownMonth: monthKey } }).catch(() => {});
      }
    }
    res.json({ insights });
  } catch (e) { console.error('[insights/feed]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/insights/lines', auth, async (req, res) => {
  try {
    const rows = await insightRows(req.user._id);
    res.json({ money: insightFeed.moneyLine(rows), forecast: insightFeed.forecastLine(rows) });
  } catch (e) { console.error('[insights/lines]', e.message); res.status(500).json({ message: 'Server error' }); }
});
// ── Insights on a schedule (Round 13 Part C) ──
// The calendar is decided ON DEMAND from the clock and the person's own rows, so it never depends on
// a job having run. The hourly job (runInsightCalendarPush) only adds the push, inside each item's window.
async function calendarContext(u, now) {
  const [txns, bills, subs] = await Promise.all([
    Transaction.find({ userId: u._id, date: { $gte: new Date(now.getTime() - 130 * 86400000) }, type: { $in: ['income', 'expense'] } }, { date: 1, amount: 1, type: 1, category: 1, description: 1 }).lean(),
    RecurringBill.find({ userId: u._id, status: 'active' }, { amount: 1, nextDue: 1, status: 1 }).lean(),
    Subscription.find({ userId: u._id, status: 'active' }, { cost: 1, nextPayment: 1, status: 1 }).lean(),
  ]);
  return { now, txns, bills, subs, user: { monthlyIncome: u.monthlyIncome || 0, incomeProfile: u.incomeProfile || '' } };
}
const calendarItemOut = (i) => ({ id: i.id, type: i.type, kind: i.kind, periodKey: i.periodKey, title: i.title, text: i.body, body: i.body, route: i.route, tone: i.tone, nextStep: i.nextStep, data: i.data });
// --------------------------
// Money Wrapped (Round 17 Part E): a signed-in person's year, computed from their own rows.
// Every figure comes from lib/yearWrapped, the same module the website flow uses, so the app and the
// site can never describe the same year differently. Nothing is stored and nothing is sent anywhere:
// this reads rows and returns numbers. The client decides percentages or amounts, and gentle or
// roast wording, from the two lines each card already carries.
// --------------------------
// --------------------------
// The no sign-in Wrapped (Round 17 Part D). A visitor consents, adds statements, answers a few
// questions and gets the same cards a signed-in person gets, because the same rules module computes
// them. The session is a random key, it holds nothing that identifies anybody, and it deletes itself
// within 24 hours. Signing up is offered at the end and is never required to see the Wrapped.
// --------------------------
const wrappedAnonLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false });
const anonKey = () => crypto.randomBytes(16).toString('hex');
const findAnon = async (req) => {
  const key = String(req.params.key || '').trim();
  if (!/^[0-9a-f]{32}$/.test(key)) return null;
  return WrappedSession.findOne({ key });
};

app.post('/api/wrapped/anon', wrappedAnonLimiter, async (req, res) => {
  try {
    const age18 = req.body.age18 === true;
    const processing = req.body.consent === true;
    // Both ticks are the lawful basis for touching a statement at all, so neither is assumed.
    if (!age18 || !processing) return res.status(400).json({ message: 'Both boxes have to be ticked before we can read a statement.' });
    const year = Number(req.body.year) || birthday.lagosParts(new Date()).year;
    const session = await WrappedSession.create({
      key: anonKey(), year, roast: req.body.roast === true,
      consent: { age18: true, processing: true, at: new Date() },
    });
    console.log('[wrapped-anon] session created');
    res.json({ key: session.key, year, deletesAt: new Date(session.createdAt.getTime() + 24 * 3600 * 1000).toISOString() });
  } catch (e) {
    console.error('wrapped-anon create', e.message);
    res.status(500).json({ message: 'Could not start your Wrapped. Try again in a moment.' });
  }
});

// A statement, as a file or as pasted text. The same parser the app uses, so the rows are as good as
// an import, and the file itself is deleted from disk as soon as it is read.
app.post('/api/wrapped/anon/:key/statement', wrappedAnonLimiter, uploadSingle, async (req, res) => {
  const session = await findAnon(req);
  if (!session) { if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path); return res.status(404).json({ message: 'That Wrapped has expired. Start again.' }); }
  try {
    let rows = [];
    if (req.file) {
      const ext = (req.file.originalname.split('.').pop() || '').toLowerCase();
      const pdfPassword = (req.body.pdfPassword || '').trim();
      try {
        if (ext === 'csv' || req.file.mimetype === 'text/csv') rows = await parseCSV(req.file.path);
        else if (ext === 'xlsx' || ext === 'xls') rows = parseExcel(req.file.path);
        else if (ext === 'pdf') rows = await parsePDF(req.file.path, pdfPassword);
        else return res.status(400).json({ message: 'Upload a CSV, Excel or PDF statement, or paste the text.' });
      } catch (err) {
        if (isPdfPasswordError(err)) return res.status(401).json({ passwordRequired: !pdfPassword, wrongPassword: !!pdfPassword, message: pdfPassword ? 'That password did not open the file.' : 'This PDF is locked. Enter its password.' });
        return res.status(422).json({ message: 'We could not read that statement. A digital PDF or CSV from your bank app works best.' });
      } finally {
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      }
    } else if (typeof req.body.text === 'string' && req.body.text.trim()) {
      // Pasted text goes through the same deterministic parser the PDF path uses once the text is
      // out of the file, so a paste is read exactly as an upload of the same statement would be.
      const text = req.body.text.slice(0, 500000);
      rows = parseStatementByBalance(text);
      if (!rows.length) rows = await llmParseStatement(text).catch(() => []);
    } else {
      return res.status(400).json({ message: 'Add a statement file or paste the text.' });
    }
    const kept = (rows || []).filter((t) => t && t.date && t.amount);
    session.rows = [...session.rows, ...kept.map((t) => {
      const type = t.type || (Number(t.amount) < 0 ? 'expense' : 'income');
      const description = String(t.description || '').slice(0, 160);
      // The same categoriser the app's own import runs, so a visitor's Wrapped does not come back
      // saying their biggest category was "Other". No user rules exist here, only the keyword and
      // merchant layers, which is all an anonymous visitor has.
      const c = categorise({ txn: { description, type, amount: t.amount } });
      const kind = classifyKind({ type, description, category: c.category });
      return {
        date: t.date, amount: t.amount, type: kind || type,
        category: t.category && t.category !== 'Other' ? t.category : (c.category || 'Other'),
        description, account: String(req.body.account || '').slice(0, 40),
      };
    })];
    // A visitor has no account behind them, so both legs of one movement and money they sent
    // themselves would read as real money. Mark them before anything counts them.
    const cleaned = markOwnMoves(session.rows, {});
    session.rows = cleaned.rows;
    console.log(`[wrapped-anon] own moves: ${cleaned.paired} paired legs, ${cleaned.selfMoves} to or from the holder`);
    session.counts.statements += 1;
    session.counts.rows = session.rows.length;
    await session.save();
    console.log(`[wrapped-anon] statement read: ${kept.length} rows, ${session.counts.statements} so far`);
    res.json({ added: kept.length, rows: session.counts.rows, statements: session.counts.statements });
  } catch (e) {
    console.error('wrapped-anon statement', e.message);
    res.status(500).json({ message: 'Could not read that statement. Try another one.' });
  }
});

// The few questions, every one skippable, so an empty answer is a valid answer.
app.post('/api/wrapped/anon/:key/answers', wrappedAnonLimiter, async (req, res) => {
  const session = await findAnon(req);
  if (!session) return res.status(404).json({ message: 'That Wrapped has expired. Start again.' });
  const answers = req.body && typeof req.body.answers === 'object' ? req.body.answers : {};
  session.answers = { ...session.answers, ...answers };
  // The name on the account is the one answer that changes the figures: without it, money the
  // person sent themselves reads as income. With it, those rows become own moves and stop counting.
  if (typeof answers.holder === 'string' && answers.holder.trim().length >= 3) {
    const cleaned = markOwnMoves(session.rows, { holder: answers.holder.trim() });
    session.rows = cleaned.rows;
    console.log(`[wrapped-anon] holder given: ${cleaned.selfMoves} rows were money to or from themselves`);
  }
  if (typeof req.body.roast === 'boolean') session.roast = req.body.roast;
  await session.save();
  res.json({ ok: true });
});

app.get('/api/wrapped/anon/:key', wrappedAnonLimiter, async (req, res) => {
  const session = await findAnon(req);
  if (!session) return res.status(404).json({ message: 'That Wrapped has expired. Start again.' });
  // When most of what came into an account was moved in from another account of the same person,
  // one statement cannot tell them their year: their salary is in the other account. Say so, with
  // the figures that make it true, rather than letting them read a wallet's year as their own.
  const ownIn = session.rows.filter((r) => r.type === 'internal_transfer' && Number(r.amount) > 0)
    .reduce((s, r) => s + Math.abs(Number(r.amount) || 0), 0);
  const realIn = session.rows.filter((r) => r.type === 'income').reduce((s, r) => s + Math.abs(Number(r.amount) || 0), 0);
  const addMore = ownIn > realIn && ownIn > 0
    ? 'Most of the money coming into this account was moved in from another account of yours, so your income is in that one. Add its statement for your real year.'
    : null;
  const out = yearWrapped(session.rows, { year: session.year });
  // The next-year figure is the one thing held back for signing up. It is computed from this
  // person's own statements either way, so the teaser promises nothing that is not already true;
  // it simply does not travel to a page that has no account behind it.
  const cards = out.cards.map((c) => (c.id === 'next-year'
    ? {
      id: 'next-year-teaser', kind: 'teaser',
      data: { categories: (c.data.cuts || []).map((x) => x.category), teaser: `We worked out what a tenth off ${(c.data.cuts || []).length} of your categories would save you next year. Save your Wrapped to see the number.` },
      lines: c.lines,
    }
    : c));
  res.json({ ...out, cards, roast: session.roast, addMore, counts: { ...out.counts, statements: session.counts.statements, ownIn: Math.round(ownIn) }, deletesAt: new Date(session.createdAt.getTime() + 24 * 3600 * 1000).toISOString() });
});

// "Delete my data now", which every screen of the flow carries.
app.delete('/api/wrapped/anon/:key', wrappedAnonLimiter, async (req, res) => {
  const session = await findAnon(req);
  if (session) { await session.deleteOne(); console.log('[wrapped-anon] session deleted by the visitor'); }
  res.json({ deleted: true });
});

app.get('/api/wrapped', auth, async (req, res) => {
  try {
    const lagos = birthday.lagosParts(new Date());
    const year = Number(req.query.year) || lagos.year;
    if (!(year >= 2015 && year <= lagos.year)) return res.status(400).json({ message: 'That year is not one we can wrap.' });
    // A Lagos year, so a transaction at half past midnight on 1 January falls in the right one.
    const from = new Date(Date.UTC(year, 0, 1) - 3600000);
    const to = new Date(Date.UTC(year + 1, 0, 1) - 3600000);
    const rows = await Transaction.find({ userId: req.user._id, date: { $gte: from, $lt: to } })
      .select('amount type category description date').lean();
    // The person card needs who money went to. The row does not carry it, so it is derived the same
    // way the People ledger derives it, and only for rows that are money sent to a person.
    const enriched = rows.map((t) => (t.category === 'Sent to people'
      ? { ...t, counterparty: extractCounterparty(t.description) || t.description }
      : t));
    res.json(yearWrapped(enriched, { year }));
  } catch (e) {
    console.error('wrapped', e);
    res.status(500).json({ message: 'Could not build your Wrapped. Try again in a moment.' });
  }
});

app.get('/api/insights/calendar', auth, async (req, res) => {
  try {
    const now = new Date();
    const u = req.user;
    const items = insightCalendar.openItems(await calendarContext(u, now), { dailyOptIn: u.insightDaily === true, feedback: u.insightFeedback });
    const seen = u.insightSeen || {};
    // The dot: a weekly or monthly insight that is open and that this person has not opened yet.
    const dot = items.some((i) => (i.type === 'weekly' || i.type === 'monthly') && seen[i.type] !== i.periodKey);
    res.json({ items: items.map(calendarItemOut), dot, hidden: insightCalendar.hiddenTypes(u.insightFeedback), dailyOptIn: u.insightDaily === true });
  } catch (e) { console.error('[insights/calendar]', e.message); res.json({ items: [], dot: false, hidden: [], dailyOptIn: false }); }
});
// Opening the Insights tab clears the dot: remember the weekly and monthly period that is open now.
app.post('/api/insights/seen', auth, async (req, res) => {
  try {
    const items = insightCalendar.openItems(await calendarContext(req.user, new Date()), { dailyOptIn: req.user.insightDaily === true, feedback: req.user.insightFeedback });
    const set = {};
    for (const i of items) if (i.type === 'weekly' || i.type === 'monthly') set[`insightSeen.${i.type}`] = i.periodKey;
    if (Object.keys(set).length) await User.updateOne({ _id: req.user._id }, { $set: set });
    // The bell goes with the tab: the entries for what is open now are read once Insights has been opened.
    const keys = items.filter((i) => i.type === 'weekly' || i.type === 'monthly').map((i) => centre.insightKey(i));
    if (keys.length) await Notification.updateMany({ userId: req.user._id, dedupeKey: { $in: keys }, read: false }, { read: true });
    res.json({ ok: true });
  } catch (e) { console.error('[insights/seen]', e.message); res.status(500).json({ message: 'Server error' }); }
});
// "Useful" and "Not for me" on an insight card. Two "Not for me" on one type hides that type everywhere
// (card, feed and push). Showing it again is the DELETE below.
app.post('/api/insights/feedback', auth, async (req, res) => {
  try {
    const type = String((req.body || {}).type || ''), verdict = String((req.body || {}).verdict || '');
    if (!insightCalendar.applyFeedback({}, type, verdict)) return res.status(400).json({ message: 'Bad request' });
    const field = verdict === 'useful' ? 'useful' : 'notForMe';
    const u = await User.findByIdAndUpdate(req.user._id, { $inc: { [`insightFeedback.${type}.${field}`]: 1 } }, { new: true }).select('insightFeedback').lean();
    res.json({ hidden: insightCalendar.hiddenTypes(u && u.insightFeedback) });
  } catch (e) { console.error('[insights/feedback]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/insights/feedback/:type', auth, async (req, res) => {
  try {
    if (!insightCalendar.FEEDBACK_TYPES.includes(req.params.type)) return res.status(400).json({ message: 'Bad request' });
    const u = await User.findByIdAndUpdate(req.user._id, { $unset: { [`insightFeedback.${req.params.type}`]: '' } }, { new: true }).select('insightFeedback').lean();
    res.json({ hidden: insightCalendar.hiddenTypes(u && u.insightFeedback) });
  } catch (e) { console.error('[insights/feedback/delete]', e.message); res.status(500).json({ message: 'Server error' }); }
});
// Comparisons with the person's own history only: this period vs last, vs their 3-month average, weekday vs weekend.
app.get('/api/insights/compare', auth, async (req, res) => {
  try {
    if (insightCalendar.isHidden(req.user.insightFeedback, 'compare')) return res.json({ comparisons: [] });
    const window = req.query.window === 'week' ? 'week' : 'month';
    res.json({ comparisons: insightCompare.allComparisons(await insightRows(req.user._id, 130), new Date(), window) });
  } catch (e) { console.error('[insights/compare]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/transactions/:id/context', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    const txn = await Transaction.findOne({ _id: req.params.id, userId: req.user._id }).select('date amount type category description').lean();
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    const d = new Date(txn.date);
    const from = new Date(d.getTime() - 35 * 86400000), to = new Date(d.getTime() + 35 * 86400000);
    const rows = await Transaction.find({ userId: req.user._id, type: 'expense', date: { $gte: from, $lte: to } }).select('date amount type category description').lean();
    res.json({ line: insightFeed.contextLine(txn, rows) });
  } catch (e) { console.error('[transactions/context]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Product events for the insight loop. Names are a fixed list; props are small and
// carry no amounts or transaction text.
const EVENT_NAMES = new Set([
  'insight_viewed', 'insight_tapped', 'recap_shared', 'onboarding_step_viewed', 'onboarding_step_completed', 'onboarding_step_skipped',
  // Round 9 Part C: interactive tutorials (coach-mark tour, quests, JIT tips, practice mode, help videos)
  'tour_started', 'tour_step', 'tour_skipped', 'tour_completed',
  'quest_completed', 'quests_all_done', 'quest_shared',
  'tip_shown',
  'practice_tried', 'sample_month_viewed',
  'video_start', 'video_complete', 'video_skip',
]);
const productEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  name: { type: String, required: true, index: true },
  props: { type: Object, default: {} },
  at: { type: Date, default: Date.now },
});
const ProductEvent = mongoose.model('ProductEvent', productEventSchema);
app.post('/api/events', auth, async (req, res) => {
  try {
    const name = String(req.body?.name || '');
    if (!EVENT_NAMES.has(name)) return res.status(400).json({ message: 'Unknown event' });
    const raw = req.body?.props && typeof req.body.props === 'object' ? req.body.props : {};
    const props = {};
    for (const k of Object.keys(raw).slice(0, 6)) { const v = raw[k]; if (['string', 'number', 'boolean'].includes(typeof v)) props[k.slice(0, 24)] = typeof v === 'string' ? v.slice(0, 40) : v; }
    await ProductEvent.create({ userId: req.user._id, name, props });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// The scheduled insight PUSH (Round 13 Part C). The cards need no job (see /api/insights/calendar); this
// only adds the push, from the hourly run, inside each item's one window (slot hour to 10 pm that day,
// a salary credit's first 24 h). No run in the window means no push, and the card is still there.
// It claims the app-wide PushDay ledger like every other engagement push (one a day, quiet hours reused
// from the journey) and carries no amounts, so Hide amounts holds on the lock screen.
async function runInsightCalendarPush(now = new Date()) {
  const want = insightCalendar.wantsAnyone(now);
  if (!want.clock.length && !want.events) return { skipped: 'nothing due this hour' };
  if (journey.inQuiet(nudges.lagos(now).hour, null)) return { skipped: 'quiet hours' };
  const base = { 'pushTokens.0': { $exists: true }, 'nudgePrefs.recap': { $ne: false } };
  // Weekly, monthly and mid-month windows apply to everyone with the switch on. Otherwise only people with a
  // credit in the last 24 h (payday, good day) or who opted in to the daily line are worth reading rows for.
  const timed = want.clock.some((t) => t !== 'daily');
  let filter = base;
  if (!timed) {
    const recent = await Transaction.distinct('userId', { type: 'income', date: { $gte: new Date(now.getTime() - 24 * 3600000) } });
    const or = [];
    if (recent.length) or.push({ _id: { $in: recent } });
    if (want.clock.includes('daily')) or.push({ insightDaily: true });
    if (!or.length) return { skipped: 'no one to check' };
    filter = { ...base, $or: or };
  }
  const users = await User.find(filter).select('_id email pushTokens notifQuietFrom notifQuietTo monthlyIncome incomeProfile insightDaily insightFeedback insightPushed').lean();
  let sent = 0;
  for (const u of users) {
    if (txnNotify.isTestAccount(u)) continue;
    try {
      if (!(await flagOn('r13_insights_schedule', u._id))) continue;
      if (await pushedToday(u._id, now)) continue;
      const items = insightCalendar.openItems(await calendarContext(u, now), { dailyOptIn: u.insightDaily === true, feedback: u.insightFeedback });
      const it = insightCalendar.pickPush(items, { now, quiet: txnNotify.quietOf(u), pushed: u.insightPushed || {} });
      if (!it) continue;
      if (!(await claimPush(u._id, now, `insight:${it.type}`))) continue;
      await User.updateOne({ _id: u._id }, { $set: { [`insightPushed.${it.type}`]: it.periodKey } });
      await sendExpoPush(u.pushTokens, { title: it.title, body: it.body, data: { type: `insight_${it.type}`, nav: it.route } });
      await upsertNotification(u._id, { type: 'info', title: it.title, message: it.body, link: it.route, dedupeKey: centre.insightKey(it), section: 'insights' });
      sent += 1;
    } catch (e) { console.error('[insight-calendar]', String(u._id), e.message); }
  }
  return { users: users.length, sent };
}

// Recap release config - clients read this to know which recaps are "dropped".
app.get('/api/recaps/config', auth, async (req, res) => {
  try { const r = await getRecapRelease(); res.json({ day: r.day, week: r.week, month: r.month, year: r.year }); }
  catch { res.json({ day: 'auto', week: 'auto', month: 'auto', year: 'auto' }); }
});
app.patch('/api/admin/recaps', auth, superAdminAuth, async (req, res) => {
  try {
    const r = await getRecapRelease();
    for (const k of ['day', 'week', 'month', 'year']) if (['auto', 'on', 'off'].includes(req.body[k])) r[k] = req.body[k];
    await r.save();
    res.json({ day: r.day, week: r.week, month: r.month, year: r.year });
  } catch (e) { console.error('[admin/recaps]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Activity / history - milestone actions in the app (distinct from transactions).
app.get('/api/activity', auth, async (req, res) => {
  try {
    const items = await Activity.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(200).lean();
    res.json(items);
  } catch (e) { console.error('[activity]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Goals
app.get('/api/goals', auth, async (req, res) => {
  const goals = await Goal.find({ userId: req.user._id }).sort({ deadline: 1 });
  res.json(goals);
});
app.post('/api/goals', auth, async (req, res) => {
  const { name, target, current, deadline, category } = req.body;
  const goal = new Goal({ userId: req.user._id, name, target, current: current || 0, deadline, category: category || 'General' });
  await goal.save();
  await logActivity(req.user._id, { type: 'goal_created', title: 'Goal created', message: goal.name, amount: goal.target });
  res.status(201).json(goal);
});
app.put('/api/goals/:id', auth, async (req, res) => {
  const { current, name, target, deadline, category } = req.body;
  const goal = await Goal.findOne({ _id: req.params.id, userId: req.user._id });
  if (!goal) return res.status(404).json({ message: 'Goal not found' });
  const wasHit = goal.target > 0 && goal.current >= goal.target;
  if (current !== undefined) goal.current = Math.min(current, goal.target);
  if (name) goal.name = name;
  if (target) goal.target = target;
  if (deadline) goal.deadline = deadline;
  if (category) goal.category = category;
  await goal.save();
  if (!wasHit && goal.target > 0 && goal.current >= goal.target) await awardXp(req.user._id, 'goal_hit', xp.keys.goal(goal._id));
  res.json(goal);
});
app.delete('/api/goals/:id', auth, async (req, res) => {
  await Goal.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  res.json({ message: 'Goal deleted' });
});
// Goals track money the user sets aside themselves. Adding to or taking from a goal
// only updates its progress; no money moves.
app.post('/api/goals/:id/contribute', auth, async (req, res) => {
  try {
    const amount = Math.abs(Number(req.body.amount) || 0);
    if (!amount) return res.status(400).json({ message: 'Enter an amount greater than 0' });
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) return res.status(404).json({ message: 'Goal not found' });
    if (goal.current >= goal.target) return res.status(400).json({ message: 'Goal already achieved' });
    const justReached = goal.current + amount >= goal.target;
    goal.current = Math.min(goal.current + amount, goal.target);
    await goal.save();
    if (justReached) {
      await logActivity(req.user._id, { type: 'goal_reached', title: 'Goal reached', message: `${goal.name} completed`, amount: goal.target });
      await awardXp(req.user._id, 'goal_hit', xp.keys.goal(goal._id));
    }
    res.json({ goal });
  } catch (e) { console.error('[goals/contribute]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Record money taken out of a goal. Without an amount, the whole balance is taken.
app.post('/api/goals/:id/withdraw', auth, async (req, res) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) return res.status(404).json({ message: 'Goal not found' });
    if (goal.current <= 0) return res.status(400).json({ message: 'This goal has nothing saved yet.' });
    const asked = Math.abs(Number(req.body.amount) || 0);
    const amount = asked ? Math.min(asked, goal.current) : goal.current;
    goal.current = Math.round((goal.current - amount) * 100) / 100;
    await goal.save();
    await logActivity(req.user._id, { type: 'goal_withdrawn', title: 'Taken from goal', message: goal.name, amount });
    res.json({ goal, withdrawn: amount });
  } catch (e) { console.error('[goals/withdraw]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Recurring bills. Reminders only: nothing is ever paid automatically.
app.get('/api/bills', auth, async (req, res) => {
  try {
    const bills = await RecurringBill.find({ userId: req.user._id }).sort({ nextDue: 1 });
    // Round 13 Part D: the key a bill's "up 500 from last time" line matches payments on.
    res.json(bills.map((b) => ({ ...b.toObject(), merchantKey: merchantGroupKey(b.name) })));
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/bills', auth, async (req, res) => {
  try {
    const { name, amount, dueDate, frequency, category } = req.body;
    const now = new Date();
    let nextDue = new Date(now.getFullYear(), now.getMonth(), dueDate);
    if (nextDue < now) nextDue = new Date(now.getFullYear(), now.getMonth() + 1, dueDate);
    const bill = new RecurringBill({ userId: req.user._id, name, amount, dueDate, frequency, category, nextDue, status: 'active' });
    await bill.save();
    res.status(201).json(bill);
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
app.put('/api/bills/:id', auth, async (req, res) => {
  try {
    const { name, amount, dueDate, frequency, category, status } = req.body;
    const bill = await RecurringBill.findOne({ _id: req.params.id, userId: req.user._id });
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    if (name !== undefined) bill.name = name;
    if (amount !== undefined) bill.amount = amount;
    if (dueDate !== undefined) bill.dueDate = dueDate;
    if (frequency !== undefined) bill.frequency = frequency;
    if (category !== undefined) bill.category = category;
    if (status !== undefined) bill.status = status;
    const now = new Date();
    let nextDue = new Date(now.getFullYear(), now.getMonth(), bill.dueDate);
    if (nextDue < now) nextDue = new Date(now.getFullYear(), now.getMonth() + 1, bill.dueDate);
    bill.nextDue = nextDue;
    await bill.save();
    res.json(bill);
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/bills/:id', auth, async (req, res) => {
  try {
    await RecurringBill.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Bill deleted' });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
// Advance a bill's nextDue to the next occurrence strictly after `from`. Loops so
// several missed periods don't leave it stuck in the past (but never double-reminds,
// because a bill is only processed once per sweep).
// Pure: the nextDue strictly after `from`, without mutating the bill.
function nextDueAfter(bill, from = new Date()) {
  let next = new Date(bill.nextDue);
  do {
    next = bill.frequency === 'yearly'
      ? new Date(next.getFullYear() + 1, next.getMonth(), bill.dueDate)
      : new Date(next.getFullYear(), next.getMonth() + 1, bill.dueDate);
  } while (next <= from);
  return next;
}
function advanceBillDue(bill, from = new Date()) {
  bill.nextDue = nextDueAfter(bill, from);
}

// Process a single due bill: leave a reminder and move it to its next cycle.
async function processDueBill(bill) {
  const userId = bill.userId;
  const claimedNext = nextDueAfter(bill);
  // Atomically claim this due-cycle: advance nextDue only while it still equals
  // the value we read. Overlapping sweeps (cron + in-process interval +
  // app-launch trigger) race here - exactly one wins; the losers get null and
  // skip, so a bill is never reminded twice for the same cycle.
  const claim = async () => RecurringBill.findOneAndUpdate(
    { _id: bill._id, status: 'active', nextDue: bill.nextDue },
    { $set: { nextDue: claimedNext } },
  );

  // Claim atomically so overlapping sweeps don't double-remind.
  if (!(await claim())) return { bill: bill.name, status: 'skipped', amount: bill.amount };
  const link = `bill_due_${bill._id}_${new Date().toISOString().slice(0, 10)}`;
  if (!(await Notification.findOne({ userId, link }))) {
    await createNotification(userId, { type: 'info', title: 'Bill due', message: `${bill.name} (₦${bill.amount.toLocaleString()}) is due.`, link, section: 'todo' });
  }
  return { bill: bill.name, status: 'reminder', amount: bill.amount };
}

// Manual trigger for one user (called on app launch). Matches everything due or
// overdue (nextDue <= end of today), not just bills due exactly today.
app.post('/api/bills/process', auth, async (req, res) => {
  try {
    const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
    const dueBills = await RecurringBill.find({ userId: req.user._id, status: 'active', nextDue: { $lte: endOfDay } });
    const results = [];
    for (const bill of dueBills) results.push(await processDueBill(bill));
    res.json({ processed: dueBills.length, results });
  } catch (error) { console.error('[bills/process]', error.message); res.status(500).json({ message: 'Server error' }); }
});

// Server-side daily sweep across ALL users so reminders go out even if nobody opens
// the app. Dependency-free: interval + a short post-boot kick.
async function sweepAllDueBills() {
  try {
    const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
    const dueBills = await RecurringBill.find({ status: 'active', nextDue: { $lte: endOfDay } });
    for (const bill of dueBills) {
      try { await processDueBill(bill); } catch (e) { console.error('[bill sweep] bill', String(bill._id), e.message); }
    }
    if (dueBills.length) console.log(`[bill sweep] processed ${dueBills.length} due bill(s)`);
  } catch (e) { console.error('[bill sweep]', e.message); }
}
setInterval(sweepAllDueBills, 24 * 60 * 60 * 1000);
setTimeout(sweepAllDueBills, 30 * 1000);

// Reliable external trigger for the bill reminder sweep. Render's free tier sleeps when
// idle, so the in-process interval above can miss days; point an external
// scheduler (cron-job.org / Render cron) at this daily, guarded by CRON_SECRET.
app.post('/api/cron/process-bills', async (req, res) => {
  if (!cronAuthorized(req)) return res.status(401).json({ message: 'Unauthorized' });
  try {
    const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
    const dueBills = await RecurringBill.find({ status: 'active', nextDue: { $lte: endOfDay } });
    let reminders = 0, failed = 0;
    for (const bill of dueBills) {
      try {
        const r = await processDueBill(bill);
        if (r.status === 'reminder') reminders += 1;
      } catch (e) { failed += 1; console.error('[cron/process-bills] bill', String(bill._id), e.message); }
    }
    res.json({ due: dueBills.length, reminders, failed });
  } catch (e) {
    console.error('[cron/process-bills]', e.message);
    res.status(500).json({ message: 'Sweep failed' });
  }
});

// ── Subscription renewal reminders ─────────────────────────────────────────────
// The next date a subscription bills, computed (never charged) from its renewalDay
// (or the day implied by lastCharge/nextPayment) advanced to the next future date.
function computeNextRenewal(sub, from = new Date()) {
  const start = new Date(from); start.setHours(0, 0, 0, 0);
  const day = sub.renewalDay
    || (sub.nextPayment ? new Date(sub.nextPayment).getDate() : null)
    || (sub.lastCharge ? new Date(sub.lastCharge).getDate() : null);
  if (!day) return sub.nextPayment ? new Date(sub.nextPayment) : null;
  if (sub.frequency === 'yearly') {
    const anchor = sub.lastCharge ? new Date(sub.lastCharge) : (sub.nextPayment ? new Date(sub.nextPayment) : start);
    let next = new Date(start.getFullYear(), anchor.getMonth(), day);
    while (next < start) next = new Date(next.getFullYear() + 1, anchor.getMonth(), day);
    return next;
  }
  let next = new Date(start.getFullYear(), start.getMonth(), day);
  while (next < start) next = new Date(next.getFullYear(), next.getMonth() + 1, day);
  return next;
}

// Notify a user before each active subscription renews. Idempotent per renewal date
// via the notification `link`, so overlapping sweeps (cron + interval) can't double-
// remind. Also keeps sub.nextPayment current. Never moves money.
async function sweepSubscriptionReminders() {
  try {
    const subs = await Subscription.find({ status: 'active' });
    const now = new Date();
    for (const sub of subs) {
      try {
        const next = computeNextRenewal(sub, now);
        if (!next) continue;
        // Keep the stored renewal date fresh for the UI.
        if (!sub.nextPayment || new Date(sub.nextPayment).getTime() !== next.getTime()) {
          sub.nextPayment = next; await sub.save();
        }
        const days = Math.ceil((next.getTime() - now.getTime()) / 86400000);
        const window = sub.remindDaysBefore ?? 3;
        if (days < 0 || days > window) continue;
        const day = next.toISOString().slice(0, 10);
        const dedupeKey = `sub_renewal:${sub._id}:${day}`;
        // The old key lived in `link`; checking it too means nobody is reminded twice across the change.
        if (await Notification.findOne({ userId: sub.userId, $or: [{ dedupeKey }, { link: `sub_renewal_${sub._id}_${day}` }] })) continue;
        const when = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
        await createNotification(sub.userId, {
          type: 'info', title: 'Subscription renews soon',
          message: `${sub.name} renews ${when}${sub.cost ? ` (about ₦${Math.round(sub.cost).toLocaleString()})` : ''}. Cancel it now if you don't want to be charged.`,
          dedupeKey, section: 'todo', actionLabel: 'Keep or cancel', ref: String(sub._id),
        });
      } catch (e) { console.error('[sub reminders] sub', String(sub._id), e.message); }
    }
  } catch (e) { console.error('[sub reminders]', e.message); }
}
setInterval(sweepSubscriptionReminders, 24 * 60 * 60 * 1000);

// History is 90 days (Round 14 Part D). Each person's own list opening already trims their rows; this daily
// pass, while the server is awake, catches people who stopped opening it. "Only once" rows are never deleted.
async function trimNotificationHistory() {
  try {
    const r = await Notification.deleteMany({ createdAt: { $lt: centre.cutoff(new Date()) }, dedupeKey: { $not: /^bank-suggest:|-once(:|$)/ } });
    if (r.deletedCount) console.log('[notifications/trim]', r.deletedCount);
  } catch (e) { console.error('[notifications/trim]', e.message); }
}
setInterval(trimNotificationHistory, 24 * 60 * 60 * 1000);
setTimeout(trimNotificationHistory, 90 * 1000);
setTimeout(sweepSubscriptionReminders, 45 * 1000);

// External scheduler trigger (Render free tier sleeps; the interval alone can miss a
// day). Guarded by CRON_SECRET like the other crons.
app.post('/api/cron/subscription-reminders', async (req, res) => {
  if (!cronAuthorized(req)) return res.status(401).json({ message: 'Unauthorized' });
  try { await sweepSubscriptionReminders(); res.json({ ok: true }); }
  catch (e) { console.error('[cron/subscription-reminders]', e.message); res.status(500).json({ message: 'Sweep failed' }); }
});

// ONE daily maintenance ping to schedule instead of many: runs the due-bill sweep and
// the subscription renewal reminders back-to-back. Each job is isolated so one failing
// never blocks the other. Guarded by CRON_SECRET. The per-job endpoints above still
// exist if you'd rather schedule them separately.
app.post('/api/cron/daily', (req, res) => {
  if (!cronAuthorized(req)) return res.status(401).json({ message: 'Unauthorized' });
  // Respond immediately (202) so the scheduler never waits on the sweep: it can grow
  // past a 30s HTTP timeout as the user base grows, and a timed-out request would look
  // like a failure. The jobs run in the background, each isolated so one can't block
  // the other. Errors surface in the server logs, not the HTTP response.
  res.status(202).json({ ok: true, started: ['bills', 'subscription-reminders', 'students-trials'] });
  (async () => {
    try { await sweepAllDueBills(); } catch (e) { console.error('[cron/daily] bills', e.message); }
    try { await sweepSubscriptionReminders(); } catch (e) { console.error('[cron/daily] subs', e.message); }
    try { console.log('[cron/daily] students', await sweepStudentsAndTrials()); } catch (e) { console.error('[cron/daily] students', e.message); }
  })();
});

// Alerts
app.get('/api/alerts', auth, async (req, res) => {
  try {
    const alerts = [];
    const userId = req.user._id;
    // Only alert on the current month's budgets, scoped to that exact month.
    const thisMonth = new Date().toISOString().slice(0, 7);
    const budgets = await Budget.find({ userId, month: thisMonth });
    const transactions = await Transaction.find({ userId, type: 'expense' });
    const txMonth = (t) => new Date(t.date).toISOString().slice(0, 7);
    for (const budget of budgets) {
      const spent = transactions.filter(t => t.category === budget.category && txMonth(t) === budget.month).reduce((sum, t) => sum + Math.abs(t.amount), 0);
      const percentage = (spent / budget.amount) * 100;
      if (percentage >= 100) alerts.push({ id: `budget_over_${budget._id}`, type: 'danger', message: `Budget overrun: ${budget.category} exceeded by ₦${(spent - budget.amount).toFixed(2)}`, category: budget.category, amount: spent, timestamp: new Date() });
      else if (percentage >= 80) alerts.push({ id: `budget_warning_${budget._id}`, type: 'warning', message: `Budget warning: ${budget.category} is at ${percentage.toFixed(0)}%`, category: budget.category, amount: spent, timestamp: new Date() });
    }
    const bills = await RecurringBill.find({ userId, status: 'active' });
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    for (const bill of bills) {
      if (bill.nextDue <= nextWeek && bill.nextDue >= today) alerts.push({ id: `bill_${bill._id}`, type: 'warning', message: `Upcoming bill: ${bill.name} (₦${bill.amount}) due on ${bill.nextDue.toLocaleDateString()}`, category: bill.category, amount: bill.amount, timestamp: bill.nextDue });
    }
    const goals = await Goal.find({ userId });
    for (const goal of goals) {
      const progress = (goal.current / goal.target) * 100;
      if (progress >= 25 && progress < 30)   alerts.push({ id: `goal_25_${goal._id}`,       type: 'success', message: `🎉 Goal progress: ${goal.name} is 25% complete!`,      category: goal.name, amount: goal.current, timestamp: new Date() });
      else if (progress >= 50 && progress < 55) alerts.push({ id: `goal_50_${goal._id}`,    type: 'success', message: `🎉 Halfway there! ${goal.name} is 50% complete.`,        category: goal.name, amount: goal.current, timestamp: new Date() });
      else if (progress >= 75 && progress < 80) alerts.push({ id: `goal_75_${goal._id}`,    type: 'success', message: `🎉 Almost done! ${goal.name} is 75% complete.`,          category: goal.name, amount: goal.current, timestamp: new Date() });
      else if (progress >= 100 && progress < 105) alerts.push({ id: `goal_complete_${goal._id}`, type: 'success', message: `🏆 Congratulations! You achieved ${goal.name}!`, category: goal.name, amount: goal.current, timestamp: new Date() });
    }
    res.json(alerts);
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});

// Bank statement upload
app.post('/api/upload-statement', auth, uploadSingle, async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  const filePath = req.file.path;
  const ext = req.file.originalname.split('.').pop().toLowerCase();
  const pdfPassword = (req.body.pdfPassword || '').trim();
  let transactions = [];

  try {
    if (ext === 'csv' || req.file.mimetype === 'text/csv') {
      transactions = await parseCSV(filePath);
    } else if (ext === 'xlsx' || ext === 'xls') {
      transactions = parseExcel(filePath);
    // Inside POST /api/upload-statement, in the PDF branch:
} else if (ext === 'pdf') {
  try {
    console.log(`[upload-statement] Processing PDF: ${filePath}, password provided: ${!!pdfPassword}`);
    transactions = await parsePDF(filePath, pdfPassword);
  } catch (pdfErr) {
    console.error('[PDF error]', pdfErr.message);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    
    if (isPdfPasswordError(pdfErr)) {
      if (pdfPassword) {
        return res.status(401).json({ 
          wrongPassword: true, 
          message: 'Incorrect password. Please check and try again.' 
        });
      }
      return res.status(401).json({ 
        passwordRequired: true, 
        message: 'This PDF is password protected. Please enter the password to continue.' 
      });
    }
    
    return res.status(422).json({ 
      message: 'Could not read this PDF. It may be a scanned image or an unsupported format. Try downloading a digital statement from your bank app.',
      error: pdfErr.message 
    });
  }
} else {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return res.status(400).json({ message: 'Unsupported file type. Please upload CSV, Excel, or PDF.' });
    }

    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    if (transactions.length === 0) {
      return res.status(422).json({ message: 'No transactions found in this file. For PDFs, make sure the text is selectable (not a scanned image).', transactions: [] });
    }

    // Bank detected from the statement text (attached by the parser); user confirms it.
    const detectedBank = (transactions && transactions.bank) || '';
    // Reconciliation result (A5), captured before the array is rebuilt by the
    // category passes below. Health metric: log every import's balance outcome.
    const reconciliation = (transactions && transactions.reconciliation) || { checked: false, ok: null };
    console.log(`[reconcile] user=${req.user._id} bank=${detectedBank || '?'} checked=${reconciliation.checked} ok=${reconciliation.ok} rows=${transactions.length} diff=${reconciliation.difference}`);
    // Persist the outcome for the accuracy dashboard (A7). Fire-and-forget.
    ReconLog.create({
      userId: req.user._id, bank: (detectedBank || '').toLowerCase(),
      source: ext === 'pdf' ? 'statement_pdf' : (ext === 'csv' ? 'statement_csv' : 'statement'),
      checked: !!reconciliation.checked, ok: reconciliation.ok,
      difference: reconciliation.difference ?? null, rows: transactions.length,
      uncertain: transactions.filter(t => t.confidenceLevel === 'low' || t.confidenceLevel === 'medium').length,
    }).catch((e) => console.error('[reconlog]', e.message));

    // Apply categories the user has taught the app from previous corrections.
    transactions = await applyCategorise(req.user, transactions);

    const existing = await Transaction.find({ userId: req.user._id }, { date: 1, amount: 1, description: 1 }).lean();
    const existingKeys = new Set(existing.map(t => `${new Date(t.date).toISOString().split('T')[0]}|${Math.abs(t.amount)}|${t.description}`));
    const tagged = transactions.map(t => ({ ...t, duplicate: existingKeys.has(`${t.date}|${t.amount}|${t.description}`) }));
    const dupCount = tagged.filter(t => t.duplicate).length;
    // How many rows we're not fully sure about (A6): drives a "give these a look" hint.
    const uncertainCount = tagged.filter(t => t.confidenceLevel === 'medium' || t.confidenceLevel === 'low').length;
    const warnings = dupCount > 0 ? [`${dupCount} transaction(s) already exist and are pre‑marked.`] : [];
    if (reconciliation.checked && reconciliation.ok === false) {
      warnings.unshift(`This statement doesn't balance: ${reconciliation.reason}. Review carefully before saving.`);
    }
    return res.json({
      transactions: tagged,
      meta: { totalFound: tagged.length, duplicateCount: dupCount, uncertainCount, detectedBank, reconciliation, warnings },
    });
  } catch (error) {
    console.error('[upload-statement]', error.message);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return res.status(500).json({ message: "We couldn't read that file. Check it's a bank statement (PDF, CSV or Excel) and try again." });
  }
});

// Best-effort SMS/alert parser for the WEB paste box. This is deliberately a
// review-gate DRAFT: the canonical, corpus-tested parser lives in the mobile app;
// here we reuse the server's amount/date/type/category helpers to seed the review
// table. What matters for accuracy is that the RAW text + the values the user
// finalises are logged (source 'sms'), so they grow the golden corpus.
// One alert -> one row (lib/alertParser: classify first, then the bank's patterns,
// then the shared ones; the amount is never the balance). null = not a transaction.
// `userName` lets the own-account rule fire: a receipt whose sender and beneficiary
// are both the user is their own money moving, not spending (round 6, B6).
const parseOneAlert = (msg, source = 'sms', sender = '', userName = '') => parseAlert(msg, { source, sender, userName });

// Tier-2 rescue for an alert the rules couldn't read (personal data: paid Gemini only).
// The model only points at the amount by quoting it; lib/llmExtract checks the quote
// is in the alert and not the balance, parses it in code, and takes the direction from
// the rules. A rescued row ALWAYS goes to review; it is never saved on its own.
// Returns a parsed row or null (never throws).
async function llmRescueRow(rawText, source = 'sms', sender = '') {
  try {
    const ex = await extractAlertLLM(rawText, (req) => aiProviders.runPersonal(req));
    const v = validateExtract(ex, rawText);
    if (!v) return null;
    const { bankCode, bankName, accountMask, senderKey } = fingerprintAccount(rawText, sender);
    const description = v.merchant || 'Bank alert';
    const cat = categorise({ txn: { description, type: v.type } });
    const category = cat.category;
    return {
      date: v.date || new Date().toISOString().slice(0, 10),
      description, amount: +Number(v.amount).toFixed(2), type: v.type, category, categorySource: cat.source,
      bank: bankName || detectBank(rawText), bankCode, accountMask, senderKey,
      reference: null, raw: rawText, needsReview: true, directionKnown: v.directionKnown, confidence: 'medium',
      _parse: {
        rawText, source, bank: bankName, parserVersion: 'llm-extract-v2', parserPath: 'llm',
        amount: +Number(v.amount).toFixed(2), direction: v.type === 'income' ? 'credit' : 'debit',
        date: v.date || null, counterparty: description, category, confidence: 'medium',
      },
    };
  } catch (e) { console.error('[llm-rescue]', e.message); return null; }
}

// LLM statement fallback (hybrid architecture): extract a WHOLE statement's rows when
// no deterministic strategy recognised its layout. Validated by the reconciliation
// oracle: if the statement gave a real opening AND closing balance and the LLM's
// ledger doesn't balance, we reject it (return null) rather than import a wrong
// ledger. Returns a parser-shaped array (or null), never throws.
async function llmParseStatement(rawText) {
  try {
    const cfg = llmConfig();
    if (!cfg) return null;
    const rows = await llmExtractStatement(rawText, cfg);
    if (!rows || !rows.length) return null;

    const { openingBalance, closingBalance } = extractBalances(rawText);
    const recon = reconcile({ transactions: rows, openingBalance, closingBalance });
    // An AI-read statement is accepted ONLY when it balances to the kobo: opening +
    // credits − debits = closing. No opening/closing balance to check against, or any
    // difference at all, and the import is refused.
    if (!recon.checked || recon.ok !== true) {
      console.warn(`[llmParseStatement] rejected: ${recon.checked ? `off by ${recon.difference}` : 'no opening and closing balance to check'}.`);
      return null;
    }
    const out = rows.map((r) => ({
      date: r.date,
      description: r.description,
      amount: +Number(r.amount).toFixed(2),
      type: r.type,
      ...catFields(r.description, r.type),
      reference: null,
      confidenceLevel: 'high', // it balanced exactly
    }));
    out.bank = detectBank(rawText);
    out.openingBalance = openingBalance;
    out.closingBalance = closingBalance;
    out.reconciliation = recon;
    return out;
  } catch (e) { console.error('[llmParseStatement]', e.message); return null; }
}

// ─── People & Family ledger helpers ──────────────────────────────────────────
// Fold a list of transactions into per-counterparty aggregates (sent/received totals
// + first/last seen), keeping the fullest name and best bank/account seen.
function aggregateCounterparties(txns, holderName) {
  const agg = new Map();
  for (const t of txns) {
    if (t.type === 'ignored') continue; // "Not mine": not part of anyone's ledger
    if (t.type === 'friend_share' || t.splitParentId) continue; // a split's parts: the original (type 'split') stands for the payment
    const cp = extractCounterparty(t.description);
    if (!cp) continue;
    // A transfer to/from the user's own account is internal, not a contact.
    if (holderName && isSelf(holderName, cp.name)) continue;
    const key = contactKey(cp);
    if (!key) continue;
    const amt = Math.abs(Number(t.amount) || 0);
    if (!amt) continue;
    const when = new Date(t.date);
    let g = agg.get(key);
    if (!g) { g = { key, name: cp.name, bank: cp.bank, account: cp.account, sent: 0, sentCount: 0, recv: 0, recvCount: 0, first: when, last: when }; agg.set(key, g); }
    // Direction: prefer the narration's to/from; fall back to the ledger sign.
    const isOut = cp.direction === 'to' || (cp.direction !== 'from' && t.type === 'expense');
    if (isOut) { g.sent += amt; g.sentCount++; } else { g.recv += amt; g.recvCount++; }
    if (when < g.first) g.first = when;
    if (when > g.last) g.last = when;
    if (cp.account && !g.account) g.account = cp.account;
    if (cp.bank && !g.bank) g.bank = cp.bank;
    if ((cp.name || '').length > (g.name || '').length) g.name = cp.name;
  }
  return agg;
}

// Incremental fold after an import (fresh rows only): adds to existing totals and
// never touches the user's own relationship/label/category.
async function foldContactsIncremental(userId, txns, holderName) {
  const agg = aggregateCounterparties(txns, holderName);
  const ops = [];
  for (const g of agg.values()) {
    ops.push({ updateOne: {
      filter: { userId, key: g.key },
      update: {
        $setOnInsert: { userId, key: g.key, relationship: 'unknown', label: '', category: '' },
        $set: { name: g.name, bank: g.bank, account: g.account, familySuggested: familySignal(holderName, g.name), lastSeen: g.last },
        $inc: { sentTotal: g.sent, sentCount: g.sentCount, receivedTotal: g.recv, receivedCount: g.recvCount },
        $min: { firstSeen: g.first },
      },
      upsert: true,
    } });
  }
  if (ops.length) await Contact.bulkWrite(ops, { ordered: false });
  return ops.length;
}

// Full rebuild from ALL of the user's transactions: resets the stats but preserves
// the user's own labels/relationship/category across the rebuild.
async function rebuildContacts(userId, holderName) {
  const txns = await Transaction.find({ userId }, { description: 1, amount: 1, type: 1, date: 1 }).lean();
  const agg = aggregateCounterparties(txns, holderName);
  const existing = await Contact.find({ userId }, { key: 1, relationship: 1, label: 1, category: 1 }).lean();
  const userFields = new Map(existing.map((c) => [c.key, { relationship: c.relationship, label: c.label, category: c.category }]));
  await Contact.deleteMany({ userId });
  const docs = [];
  for (const g of agg.values()) {
    const uf = userFields.get(g.key) || {};
    docs.push({
      userId, key: g.key, name: g.name, bank: g.bank, account: g.account,
      sentTotal: g.sent, sentCount: g.sentCount, receivedTotal: g.recv, receivedCount: g.recvCount,
      firstSeen: g.first, lastSeen: g.last, familySuggested: familySignal(holderName, g.name),
      relationship: uf.relationship || 'unknown', label: uf.label || '', category: uf.category || '',
    });
  }
  if (docs.length) await Contact.insertMany(docs, { ordered: false });
  return docs.length;
}

// The category a labelled contact should stamp on their transfers: an explicit
// category the user chose, else 'Family & Friends' when tagged family/friend.
function contactCategory(c) {
  if (c && c.category) return c.category;
  if (c && (c.relationship === 'family' || c.relationship === 'friend')) return 'Family & Friends';
  return '';
}

// Recategorise the user's existing transfers to one contact (used when they label it).
async function applyContactToPast(userId, contact) {
  const cat = contactCategory(contact);
  if (!cat) return 0;
  const txns = await Transaction.find({ userId, type: { $in: ['income', 'expense'] } }, { description: 1 }).lean();
  const ids = [];
  for (const t of txns) {
    const cp = extractCounterparty(t.description);
    if (cp && contactKey(cp) === contact.key) ids.push(t._id);
  }
  if (!ids.length) return 0;
  await Transaction.updateMany({ _id: { $in: ids }, userId }, { $set: { category: cat } });
  return ids.length;
}

// Deterministic parse, with an optional AI rescue for the needs-review tail (unknown
// banks / odd wording) when the paid provider is configured. Rescue only runs where a
// person reviews the rows before anything is saved (the import screen); automatic
// paths pass rescue:false, so an AI-read alert never lands in the ledger on its own.
// Capped per call so a paste of many unreadable lines can't fan out into many calls.
const LLM_RESCUE_MAX = 8;
async function parseAlertsWithRescue(rawList, source = 'sms', sender = '', { rescue = true, userName = '' } = {}) {
  const rows = rawList.map((b) => ({ raw: b, row: parseOneAlert(b, source, sender, userName) }));
  if (rescue && llmActive()) {
    let used = 0;
    for (const item of rows) {
      if (used >= LLM_RESCUE_MAX) break;
      if (item.row && item.row.amount <= 0 && item.row.needsReview) {
        const rescued = await llmRescueRow(item.raw, source, sender);
        if (rescued) { item.row = rescued; used += 1; }
      }
    }
  }
  return rows.map((r) => r.row);
}

app.post('/api/parse-sms', auth, async (req, res) => {
  try {
    const text = (req.body?.text || '').toString();
    if (!text.trim()) return res.status(400).json({ message: 'Paste one or more bank alerts first.' });
    // Split into individual alerts on blank lines; fall back to the whole block.
    const blocks = text.split(/\n\s*\n+/).map((b) => b.trim()).filter(Boolean);
    const source = blocks.length ? blocks : [text];
    // Deterministic parse + an optional LLM rescue for the needs-review tail (unknown
    // banks / odd wording) when a Tier-2 provider is configured.
    let rows = (await parseAlertsWithRescue(source, 'sms', '', { userName: req.user.name || '' })).filter((r) => r && (r.amount > 0 || r.needsReview));
    if (!rows.length) return res.status(422).json({ message: "Couldn't read a transaction from that. Check you pasted the full alert.", transactions: [] });
    // Apply the user's learned categories, then the shared consensus.
    rows = await applyCategorise(req.user, rows);
    const detectedBank = rows.find((r) => r.bank)?.bank || '';
    return res.json({ transactions: rows, meta: { totalFound: rows.length, detectedBank, source: 'sms' } });
  } catch (e) {
    console.error('[parse-sms]', e.message);
    return res.status(500).json({ message: 'Could not parse those alerts.' });
  }
});

// ── Email forwarding (spec B1) ─────────────────────────────────────────────────
// The user forwards bank-alert emails to <token>@in.automonie.com; the inbound
// provider POSTs them to the webhook below, and we parse them like SMS. Activated
// once INBOUND_EMAIL_SECRET (+ DNS/MX for the inbound domain) are configured.
const INBOUND_DOMAIN = process.env.INBOUND_EMAIL_DOMAIN || 'automonie.app';
// Every domain we accept forwarded mail on: the current one (shown to users) plus any
// older ones still receiving mail during a move (INBOUND_EMAIL_LEGACY_DOMAINS, comma-separated).
const INBOUND_DOMAINS = [INBOUND_DOMAIN, ...(process.env.INBOUND_EMAIL_LEGACY_DOMAINS || 'in.automonie.com').split(',').map((s) => s.trim()).filter(Boolean)];
// Most forwarded mail is not from a bank: nearly always a Gmail "forward all mail" setting.
const nonBankNudge = (u) => (u.inboundOtherMails || 0) >= 5 && (u.inboundOtherMails || 0) > (u.inboundBankMails || 0);
// round 9 part A4: the 3-state status line on Automatic tracking's email row.
// 'waiting' -> never received one; 'stale' -> had one, nothing in 7 days; else 'connected'.
const STALE_AFTER_MS = 7 * 86400000;
function inboundStatus(u) {
  if (!u.inboundEmailLastAt) return 'waiting';
  return (Date.now() - new Date(u.inboundEmailLastAt).getTime() > STALE_AFTER_MS) ? 'stale' : 'connected';
}
const inboundExtraDomains = (process.env.INBOUND_EMAIL_EXTRA_DOMAINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const inboundActive = () => !!process.env.INBOUND_EMAIL_SECRET;

// The user's unique inbound address (creates the token on first request) + whether
// we've started receiving mail for them.
app.get('/api/inbound-email/address', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('inboundEmailToken inboundEmailLastAt inboundEmailCount inboundBankMails inboundOtherMails gmailVerifyCode gmailVerifyLink gmailVerifyAt outlookForwardNoticeAt');
    if (!user.inboundEmailToken) {
      // Generate a unique token (retry on the rare index collision).
      for (let i = 0; i < 5; i++) {
        const tok = inboundEmail.genToken();
        if (!(await User.exists({ inboundEmailToken: tok }))) { user.inboundEmailToken = tok; break; }
      }
      await user.save();
      recordConsent(user._id, 'email_forwarding', 'granted', { source: clientOf(req) || 'web' });
    }
    res.json({
      address: `${user.inboundEmailToken}@${INBOUND_DOMAIN}`,
      domain: INBOUND_DOMAIN,
      active: inboundActive(),                       // false until keys/DNS are set
      receiving: !!user.inboundEmailLastAt,
      lastAt: user.inboundEmailLastAt || null,
      count: user.inboundEmailCount || 0,
      nonBankNudge: nonBankNudge(user),
      gmailVerification: gmailVerificationPayload(user),
      outlookNotice: outlookNoticePayload(user),
      status: inboundStatus(user),
    });
  } catch (e) { console.error('[inbound-email/address]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The pending Gmail forwarding confirmation (spec 3.4), or null. Surfaced so the
// onboarding screen shows the code + verify link the moment Google's mail lands.
function gmailVerificationPayload(u) {
  if (!u || (!u.gmailVerifyCode && !u.gmailVerifyLink)) return null;
  return { code: u.gmailVerifyCode || '', link: u.gmailVerifyLink || '', at: u.gmailVerifyAt || null };
}
// Outlook has no code to paste (round 9 A3) - just a timestamp so the screen can
// say "Outlook sent a forwarding notice" once, until dismissed.
function outlookNoticePayload(u) {
  if (!u || !u.outlookForwardNoticeAt) return null;
  return { at: u.outlookForwardNoticeAt };
}

// Poll for the "we're receiving your alerts ✓" state (drives the test-email step),
// and for a freshly-arrived Gmail confirmation.
app.get('/api/inbound-email/status', auth, async (req, res) => {
  try {
    const u = await User.findById(req.user._id).select('inboundEmailLastAt inboundEmailCount inboundBankMails inboundOtherMails gmailVerifyCode gmailVerifyLink gmailVerifyAt outlookForwardNoticeAt');
    res.json({ active: inboundActive(), receiving: !!u.inboundEmailLastAt, lastAt: u.inboundEmailLastAt || null, count: u.inboundEmailCount || 0, nonBankNudge: nonBankNudge(u), gmailVerification: gmailVerificationPayload(u), outlookNotice: outlookNoticePayload(u), status: inboundStatus(u) });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Dismiss the captured Gmail confirmation once the user has clicked through / no
// longer needs it shown.
app.post('/api/inbound-email/gmail-verification/clear', auth, async (req, res) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $set: { gmailVerifyCode: '', gmailVerifyLink: '', gmailVerifyAt: null, gmailConfirmedAt: new Date() } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
// Same, for the Outlook notice (round 9 A3).
app.post('/api/inbound-email/outlook-notice/clear', auth, async (req, res) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $set: { outlookForwardNoticeAt: null } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Ingest one parsed email alert: dedupe (±1 day, any source), resolve/learn the bank
// (Addendum A slice 3), and save. Returns 1 if a transaction was created, else 0.
// Called once per alert: a digest email (spec 3.6) drives this several times; each
// call re-queries so rows created earlier in the same digest also dedupe.
// Save one parsed alert for a user unless it duplicates a row within a day (any
// source). Returns 1 when saved, 0 for a duplicate. Shared by email, background
// capture and the quiet share target.
// ── Review stack, corrections and fees (Round 3, 3.1 and 3.3) ──
// An alert the rules weren't sure about waits here (shown in the Action Center) until
// the user confirms it or says it isn't a transaction. Kept 60 days at most.
const pendingAlertSchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  source:  { type: String, default: 'sms' },
  raw:     { type: String, default: '' },   // shown to the user so they can judge it
  parsed:  { type: mongoose.Schema.Types.Mixed, default: {} },
  reason:  { type: String, default: 'unclear' },
  createdAt: { type: Date, default: Date.now, expires: 60 * 86400 },
});
const PendingAlert = mongoose.model('PendingAlert', pendingAlertSchema);

// Every correction a user makes (category, merchant, direction, amount, "not a
// transaction"), for personal rules and the weekly learning report. Only the
// anonymised merchant key and the values, never the alert text.
const correctionEventSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  // Round 6, Block 2b adds the link and merge undos (brief 3.6): every undo is a
  // correction, so the categoriser and the global consensus layer learn from a
  // wrong link the same way they learn from a wrong category.
  kind: {
    type: String,
    enum: ['category', 'merchant', 'direction', 'amount', 'not_transaction', 'confirmed',
      'own_move', 'reversal', 'refund', 'fee', 'cash', 'link', 'merge'],
    required: true,
  },
  merchantKey: { type: String, default: '' },
  from:        { type: String, default: '' },
  to:          { type: String, default: '' },
  bankCode:    { type: String, default: '' },
  // Who made the correction and what it overruled: 'rule' means the app had decided
  // this for them, which is the signal worth learning from.
  madeBy:      { type: String, enum: ['user', 'rule'], default: 'user' },
  undoOf:      { type: String, enum: ['rule', 'user', ''], default: '' },
  createdAt:   { type: Date, default: Date.now, expires: 400 * 86400 },
});
correctionEventSchema.index({ createdAt: -1, kind: 1 });
const CorrectionEvent = mongoose.model('CorrectionEvent', correctionEventSchema);

const isUnsure = (p) => !p || p.kind === 'unsure' || !(p.amount > 0) || !p.directionKnown;
const slimParsed = (p) => ({
  date: p.date, description: p.description, amount: p.amount || 0, type: p.type, category: p.category,
  bank: p.bank || '', bankCode: p.bankCode || '', accountMask: p.accountMask || '', senderKey: p.senderKey || '',
  directionKnown: !!p.directionKnown, isFee: !!p.isFee,
});
async function holdForReview(userId, parsed, raw, source, reason) {
  try { await PendingAlert.create({ userId, source, raw: String(raw || '').slice(0, 1000), parsed: slimParsed(parsed), reason }); }
  catch (e) { console.error('[review-stack]', e.message); }
}
function logCorrection(userId, kind, { description = '', from = '', to = '', bankCode = '', madeBy = 'user', undoOf = '' } = {}) {
  return CorrectionEvent.create({
    userId, kind, merchantKey: deriveCategoryKey(description) || '',
    from: String(from).slice(0, 60), to: String(to).slice(0, 60),
    bankCode: String(bankCode || '').slice(0, 24), madeBy, undoOf,
  }).catch((e) => console.error('[correction-log]', e.message));
}
async function isIgnoredByUser(userId, text) {
  const shape = alertShape(text);
  if (!shape) return false;
  return !!(await User.exists({ _id: userId, ignoreShapes: shape }));
}
async function rememberNotTransaction(userId, text) {
  const shape = alertShape(text);
  if (shape) await User.updateOne({ _id: userId }, { $push: { ignoreShapes: { $each: [shape], $slice: -200 } } });
}

// Point a fee at the transaction that caused it: a debit the same day on the same
// bank (and account, when known). Only when exactly one fits; a weekly stamp-duty
// summary or a busy day stays unlinked rather than guessed.
async function linkFee(userId, fee) {
  try {
    const d = new Date(fee.date);
    const start = new Date(d.getTime() - 12 * 3600000), end = new Date(d.getTime() + 12 * 3600000);
    const q = { userId, _id: { $ne: fee._id }, type: 'expense', category: { $ne: 'Bank Charges' }, date: { $gte: start, $lte: end } };
    if (fee.bankCode) q.bankCode = fee.bankCode;
    if (fee.accountMask) q.accountMask = fee.accountMask;
    const hits = await Transaction.find(q).select('_id').limit(2).lean();
    if (hits.length === 1) await Transaction.updateOne({ _id: fee._id }, { $set: { feeFor: String(hits[0]._id) } });
  } catch (e) { console.error('[link-fee]', e.message); }
}

// Record one more source on a transaction we already hold (brief 3.1 and 3.2): what
// this source said it saw, and which rung of the ladder joined it. Keeping it is
// what makes a merge explainable on Transaction detail and undoable from there.
// Idempotent on the raw text, so the same delivery twice adds one entry, not two.
async function attachObservation(userId, txnId, parsed, source, how) {
  try {
    const h = how || {};
    const obs = observationLib.makeObservation({
      source: source === 'import' ? 'statement' : source,
      direction: parsed.type === 'income' ? 'credit' : 'debit',
      amount: Math.abs(Number(parsed.amount) || 0),
      eventTime: parsed.date,
      balanceAfter: parsed.balance != null && parsed.balance !== '' ? parsed.balance : null,
      reference: parsed.reference || parsed.sessionId || '',
      bankReference: parsed.bankReference || '',
      counterpartyRaw: parsed.description || '',
      bank: parsed.bank || '', bankCode: parsed.bankCode || '', accountMask: parsed.accountMask || '',
      raw: parsed.raw || '',
    });
    await Transaction.updateOne(
      { _id: txnId, userId, 'mergedFrom.rawHash': { $ne: obs.rawHash || '__none__' } },
      { $push: { mergedFrom: {
        source: obs.source, amountKobo: obs.amountKobo, direction: obs.direction,
        eventTime: new Date(obs.eventTime), balanceAfterKobo: obs.balanceAfterKobo,
        reference: obs.reference || '', counterpartyRaw: (obs.counterpartyRaw || '').slice(0, 200),
        rawHash: obs.rawHash || '', step: h.step != null ? h.step : null,
        rule: h.rule || '', createdBy: 'rule', addedAt: new Date(),
      } } },
    );
  } catch (e) { console.error('[attach-observation]', e.message); }
}

async function ingestAlert(user, parsed, source = 'email') {
  // A hold the bank has not settled yet (13.7) is never a Transaction: record it
  // separately and stop here. It is replaced when a matching final charge arrives
  // (below) or dropped unseen after 7 days (the hourly cron's expireOldHolds).
  if (holds.isHoldText(parsed.raw || parsed.description)) {
    await new HoldObservation({
      userId: user._id, amount: Math.abs(Number(parsed.amount) || 0),
      description: parsed.description || '', raw: (parsed.raw || '').toString().slice(0, 1000),
      bank: parsed.bank || '', bankCode: (parsed.bankCode || '').toString().toLowerCase().slice(0, 24),
      accountMask: (parsed.accountMask || '').toString().replace(/\D/g, '').slice(0, 4),
      eventTime: new Date(parsed.date), source,
    }).save();
    return 0;
  }
  // A reference the bank stated is certain, whatever the amount and time look like:
  // the same session id or the same bank reference is the same transfer, however it
  // reached us (round 6, B6). Checked before the fuzzy fingerprint below.
  const refs = [...new Set([parsed.sessionId, parsed.bankReference, parsed.reference].filter(Boolean).map(String))];
  const when = new Date(parsed.date);
  if (refs.length) {
    const seen = await Transaction.findOne({
      userId: user._id,
      $or: [{ reference: { $in: refs } }, { bankReference: { $in: refs } }],
    }).select('_id').lean();
    // Brief 3.2, step 2: the same reference is a MERGE, not a drop. The alert still
    // happened, and recording it as another source on the transaction it matched is
    // what lets detail say where this came from and lets "Not the same" undo it.
    // Dropping it silently, as this did, threw that evidence away.
    if (seen) { await attachObservation(user._id, seen._id, parsed, source, { step: 2, rule: 'reference' }); return 0; }
  }
  const gte = new Date(when.getTime() - 86400000), lte = new Date(when.getTime() + 86400000);
  const existing = await Transaction.find({ userId: user._id, date: { $gte: gte, $lte: lte } })
    .select('amount type date bank description source').lean();
  const fp = fingerprint({ amount: parsed.amount, type: parsed.type, date: parsed.date, bank: parsed.bank, description: parsed.description });
  // Round 14 Part H: a hand entry for the same money (same bank, amount, direction, within 2 days) is
  // the same payment even when the names differ, so an offline entry that synced first still merges.
  const dupOf = existing.find((e) => matchScore(fp, fingerprint({ amount: e.amount, type: e.type, date: new Date(e.date).toISOString().slice(0, 10), bank: e.bank, description: e.description })) >= MERGE)
    || existing.find((e) => queuedWrites.isManualTwin(e, parsed));
  if (dupOf) { await attachObservation(user._id, dupOf._id, parsed, source, { step: 4, rule: 'window' }); return 0; }
  // Round 10, A2: SMS, notification, email, share-confirm and pending-confirm all land
  // here, so the user's rules, contact labels and learned merchants apply on every one of
  // them. A category the user just picked (confirm) is final and is not re-decided.
  if (!parsed.categoryFinal) {
    const maps = await loadCategoriseMaps(user._id, [parsed.description]);
    const c = categorise({ txn: { description: parsed.description, type: parsed.type, internal: parsed.internal, isFee: parsed.isFee }, user, maps });
    parsed.category = c.category; parsed.categorySource = c.source;
  }
  const signed = parsed.type === 'income' ? Math.abs(parsed.amount) : -Math.abs(parsed.amount);
  const kind = classifyKind({ type: parsed.type, description: parsed.description, category: parsed.category });
  let eCode = (parsed.bankCode || '').toString().toLowerCase().slice(0, 24);
  let eBank = parsed.bank || '';
  let eMask = (parsed.accountMask || '').toString().replace(/\D/g, '').slice(0, 4);
  let eSender = normalizeSenderKey(parsed.senderKey || '');
  if (!eCode && eSender) {
    const learned = await learnedBankFor(user._id, eSender);
    if (learned) { eCode = learned.code; if (!eBank) eBank = learned.name; eSender = ''; }
    else { await logUnknownSender(eSender, parsed.raw || parsed.description || '', source); }
  }
  if (eCode) {
    const st = await resolveAccountStamp(user._id, eCode, eMask);
    if (st.merged) { eCode = st.bankCode; eMask = st.accountMask; eBank = st.bankName || eBank; }
  }
  // A final charge may be settling an earlier hold (13.7): same account, the
  // hold's amount or a little less, within 7 days. One match is resolved here;
  // ties are never guessed at, so only an exact single candidate is taken.
  let heldAs = null;
  const holdCandidates = await HoldObservation.find({
    userId: user._id, eventTime: { $gte: new Date(when.getTime() - holds.HOLD_WINDOW_DAYS * 86400000) },
  }).lean();
  const holdMatches = holdCandidates.filter((h) => holds.matchesFinal(
    { amount: h.amount, bankCode: h.bankCode, accountMask: h.accountMask, eventTime: h.eventTime },
    { amount: parsed.amount, bankCode: eCode, accountMask: eMask, eventTime: when },
  ));
  if (holdMatches.length === 1) {
    const h = holdMatches[0];
    heldAs = { amount: h.amount, raw: h.raw, eventTime: h.eventTime };
    await HoldObservation.deleteOne({ _id: h._id });
  }
  const saved = await new Transaction({
    userId: user._id, date: when, description: parsed.description, amount: signed,
    // An own move the receipt itself proved (sender and beneficiary both the user)
    // is an internal_transfer, so it is left out of spending and income without
    // anyone having to be asked (round 6, B6).
    category: parsed.isFee ? 'Bank Charges' : (parsed.category || 'Other'),
    categorySource: parsed.categorySource || 'default',
    type: parsed.isFee ? 'expense' : (parsed.internal ? 'internal_transfer' : (kind || parsed.type)),
    source, bank: eBank, importedAt: new Date(),
    bankCode: eCode, accountMask: eMask, senderKey: eSender,
    ...(parsed.confidence ? { parseConfidence: String(parsed.confidence).slice(0, 8) } : {}),
    ...(parsed.reference ? { reference: String(parsed.reference).slice(0, 60) } : {}),
    ...(parsed.bankReference ? { bankReference: String(parsed.bankReference).slice(0, 60) } : {}),
    ...(heldAs ? { heldAs } : {}),
    // The observation this transaction was built from (brief 3.1), so a second
    // source arriving later has something to attach to and detail can always say
    // where this came from.
    mergedFrom: [(() => {
      const o = observationLib.makeObservation({
        source, direction: parsed.type === 'income' ? 'credit' : 'debit',
        amount: Math.abs(Number(parsed.amount) || 0), eventTime: when,
        balanceAfter: parsed.balance != null && parsed.balance !== '' ? parsed.balance : null,
        reference: parsed.reference || parsed.sessionId || '', bankReference: parsed.bankReference || '',
        counterpartyRaw: parsed.description || '', bank: eBank, bankCode: eCode, accountMask: eMask,
        raw: parsed.raw || '',
      });
      return {
        source: o.source, amountKobo: o.amountKobo, direction: o.direction,
        eventTime: new Date(o.eventTime), balanceAfterKobo: o.balanceAfterKobo,
        reference: o.reference || '', counterpartyRaw: (o.counterpartyRaw || '').slice(0, 200),
        rawHash: o.rawHash || '', step: null, rule: 'first_source', createdBy: 'rule', addedAt: new Date(),
      };
    })()],
  }).save();
  queueNewTxn(user._id, saved, source);
  if (parsed.isFee) await linkFee(user._id, saved);
  await touchUserAccount(user._id, { bankCode: eCode, bankName: eBank, accountMask: eMask }, when);
  await maybeLinkSubscription(user._id, { description: parsed.description, amount: parsed.amount, category: parsed.category, date: when, bankName: eBank });
  // Brief 3.4: the pair that the field note in this brief is about. A debit at one
  // of the user's accounts and a credit at another, minutes apart, is one movement
  // of money and has to be linked as it arrives, not left as two unrelated rows.
  // Only a short window needs re-checking when a single alert lands.
  try { await detectAndApplyLinks(user._id, { since: new Date(when.getTime() - 95 * 86400000) }); }
  catch (e) { console.error('[ingest/links]', e.message); }
  return 1;
}

// ─── Share-to-Automonie ingestion (share-sheet channel) ─────────────────────────
// The user shares any transaction alert (SMS / OPay-PalmPay push / email body / any
// on-screen text) to Automonie. We run it through the SAME deterministic parser as
// SMS/email (parseOneAlert), dedupe it against recent rows, and return candidate(s) +
// confidence + a dedupe verdict. We do NOT save here: the client shows a confirm sheet
// and persists via POST /api/transactions with source:'share'. Raw shared text is
// transient: parsed, then never persisted or logged (it holds full account details).
const shareIdemp = new Map(); // clientIdempotencyKey -> { at, body }  (double-submit guard)
function shareDedupeCheck(existing, parsed) {
  // A hand-added entry that this alert is probably the same money as: same amount and
  // direction, within 2 days, same bank. The app asks instead of silently merging.
  const pd = new Date(parsed.date).getTime();
  const pb = String(parsed.bank || '').toLowerCase().trim();
  for (const e of existing) {
    if (e.source !== 'manual' || !pb || String(e.bank || '').toLowerCase().trim() !== pb) continue;
    if (e.type !== parsed.type || Math.abs(Math.abs(e.amount) - Math.abs(parsed.amount)) >= 0.01) continue;
    if (Math.abs(new Date(e.date).getTime() - pd) <= 2 * 86400000) return { verdict: 'duplicate_suspected', existingTransactionId: String(e._id), matchesManual: true };
  }
  const fp = fingerprint({ amount: parsed.amount, type: parsed.type, date: parsed.date, bank: parsed.bank, description: parsed.description });
  for (const e of existing) {
    const s = matchScore(fp, fingerprint({ amount: e.amount, type: e.type, date: new Date(e.date).toISOString().slice(0, 10), bank: e.bank, description: e.description }));
    if (s >= MERGE) return { verdict: 'duplicate_suspected', existingTransactionId: String(e._id) };
  }
  return { verdict: 'unique', existingTransactionId: null };
}
app.post('/api/ingest/share', auth, async (req, res) => {
  try {
    const key = (req.body?.clientIdempotencyKey || '').toString().slice(0, 64);
    const now = Date.now();
    for (const [k, v] of shareIdemp) if (now - v.at > 120000) shareIdemp.delete(k);
    if (key && shareIdemp.has(key)) return res.json(shareIdemp.get(key).body); // reject double-submit

    const rawText = (req.body?.sharedText || '').toString();
    if (rawText.length > shareIngest.MAX_SHARE_CHARS * 4) return res.status(413).json({ message: 'Shared text too large' });
    const text = shareIngest.guardText(rawText);
    if (!text.trim()) return res.status(422).json({ error: 'no_transaction', message: "Couldn't find a transaction here." });

    // Multi-transaction blob → split (reuse the email digest splitter); a single alert
    // yields exactly one segment.
    const segments = inboundEmail.splitEmailAlerts(text);
    const rows = [];
    for (const seg of segments) {
      const parsed = parseOneAlert(seg, 'share', '', req.user.name || ''); // deterministic only: no LLM gap-fill for amount/direction
      if (parsed && parsed.amount > 0) rows.push(parsed);
    }
    if (rows.length === 0) return res.status(422).json({ error: 'no_transaction', message: "Couldn't find a transaction here." });

    // Dedupe each candidate against the user's rows in a ±1-day window (cross-source:
    // catches an auto-forwarded twin so we never double-count).
    const times = rows.map((r) => new Date(r.date).getTime()).filter((t) => !isNaN(t));
    const base = times.length ? times : [now];
    const gte = new Date(Math.min(...base) - 2 * 86400000), lte = new Date(Math.max(...base) + 2 * 86400000);
    const existing = await Transaction.find({ userId: req.user._id, date: { $gte: gte, $lte: lte } })
      .select('amount type date bank description source').lean();

    const parseId = crypto.randomUUID();
    // Round 10, A2: the shared alert is categorised with this user's own rules applied.
    const decided = await applyCategorise(req.user, rows);
    const candidates = decided.map((r) => ({
      ...shareIngest.toCandidate(r),
      confidence: shareIngest.confidenceTier(r),
      dedupe: shareDedupeCheck(existing, r),
      bankCode: r.bankCode || null, // passed back so the confirm-save can persist the fingerprint
    }));
    const body = { candidates, candidate: candidates[0], parseId, multiple: candidates.length > 1 };
    if (key) shareIdemp.set(key, { at: now, body });
    res.json(body);
  } catch (e) { console.error('[ingest/share]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Inbound providers (SendGrid Inbound Parse, Mailgun routes) POST the email as
// multipart/form-data, which express.json/urlencoded don't parse, so we run a
// dedicated multer pass on the webhook to populate req.body with the text fields.
// Attachments are accepted into memory and ignored; a parse error never fails the
// webhook (we'd rather 200/ignore than make the provider retry-storm).
const inboundUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024, files: 25 } });
const parseInboundBody = (req, res, next) => {
  inboundUpload.any()(req, res, (err) => {
    if (err) console.error('[inbound-email/parse]', err.message);
    next();
  });
};

// ── Bank email sender list (round 9 part A1) ──
// Mined from our own successfully-matched inbound mail (addresses and counts only,
// never the mail itself), so the exact filter in A2 can be built from senders we've
// actually confirmed instead of the user hunting for their bank's address.
const bankEmailSenderSchema = new mongoose.Schema({
  bankCode:  { type: String, required: true, index: true },
  sender:    { type: String, required: true },   // lowercased full address, e.g. 'gens@gtbank.com'
  alertType: { type: String, enum: ['debit_credit', 'e_statement', 'otp', 'promo', 'unknown'], default: 'unknown' },
  // learning: under 3 distinct users, never offered. unverified: 3+, awaiting an
  // admin look. verified: offered in A2's filter. rejected: never offered, never re-added.
  status:    { type: String, enum: ['learning', 'unverified', 'verified', 'rejected'], default: 'learning' },
  userIds:   { type: [mongoose.Schema.Types.ObjectId], default: [] }, // distinct users seen from (capped below)
  count:     { type: Number, default: 0 },
  firstSeen: { type: Date, default: Date.now },
  lastSeen:  { type: Date, default: Date.now },
}, { timestamps: true });
bankEmailSenderSchema.index({ bankCode: 1, sender: 1 }, { unique: true });
const BankEmailSender = mongoose.model('BankEmailSender', bankEmailSenderSchema);

// data/banks.json's own domain list, reversed: 'gtbank.com' -> 'gtbank'. Reused so A1
// doesn't need a second hand-maintained bank list.
const EMAIL_DOMAIN_TO_BANK = new Map();
for (const b of require('./data/banks.json')) for (const d of (b.domains || [])) EMAIL_DOMAIN_TO_BANK.set(String(d).toLowerCase(), b.code);
const bankCodeForSender = (from) => EMAIL_DOMAIN_TO_BANK.get(inboundEmail.senderDomain(from)) || '';

// Fire-and-forget: record one occurrence of a bank-domain sender. Never throws into
// the caller - this is analytics, never allowed to break ingestion.
async function recordBankEmailSender({ bankCode, sender, alertType, userId }) {
  if (!bankCode || !sender) return;
  try {
    let row = await BankEmailSender.findOne({ bankCode, sender });
    if (!row) { await BankEmailSender.create({ bankCode, sender, alertType, userIds: [userId], count: 1 }); return; }
    row.lastSeen = new Date();
    row.count += 1;
    if (!row.userIds.some((id) => String(id) === String(userId))) row.userIds.push(userId);
    // A decided sender (verified/rejected) keeps its decision; only its counters move.
    if (row.status === 'learning' && row.userIds.length >= 3 && alertType !== 'otp' && alertType !== 'promo') {
      row.status = 'unverified';
    }
    await row.save();
  } catch (e) { console.error('[bank-email-sender]', e.message); }
}
// Seeded once (idempotent via upsert): the one sender address we know for certain,
// from the owner's own GTBank alerts.
BankEmailSender.findOneAndUpdate(
  { bankCode: 'gtbank', sender: 'gens@gtbank.com' },
  { $setOnInsert: { bankCode: 'gtbank', sender: 'gens@gtbank.com', alertType: 'debit_credit', status: 'verified', userIds: [], count: 0 } },
  { upsert: true },
).catch((e) => console.error('[bank-email-sender seed]', e.message));

// Shared ingest path: both the legacy provider webhook (SendGrid/Mailgun/Postmark/SES,
// below) and the Cloudflare Email Worker route normalise their payload to this shape
// and call this. { recipient: every recipient field joined with ',' (extractToken scans
// all of them), from, subject, text, html, sentAt: a Date/ms/ISO string or null }.
async function ingestInboundEmail({ recipient, from, subject = '', text = '', html = '', sentAt = null }) {
  const token = inboundEmail.extractToken(recipient, INBOUND_DOMAINS);
  if (!token) return { ok: true, skipped: 'no-token' };
  const user = await User.findOne({ inboundEmailToken: token }).select('_id name inboundEmailCount gmailVerifyCode gmailVerifyLink gmailVerifyAt notifiedNonBankEmailOnce banksUsed');
  if (!user) return { ok: true, skipped: 'unknown-recipient' };

  // Gmail forwarding confirmation (spec 3.4, extended round 9 A3): Google's one-time
  // verify mail isn't a bank, so it would be dropped below: capture its code/link
  // first, surface it to the onboarding screen, push it, and log that it arrived
  // (never the code itself) so the user can finish enabling forwarding.
  if (inboundEmail.isGmailForwardingVerification(from)) {
    const v = inboundEmail.extractGmailVerification({ subject, text, html });
    if (v) {
      user.gmailVerifyCode = v.code || '';
      user.gmailVerifyLink = v.link || '';
      user.gmailVerifyAt = new Date();
      await user.save();
      console.log(`[email-verify] gmail code arrived for user=${user._id}`);
      notifyForwardingEvent(user._id, {
        title: 'Your Gmail code is ready', message: 'Paste it in Gmail to finish turning on forwarding.',
        pushBody: 'Your Gmail code is ready. Paste it in Gmail to finish forwarding.',
        dedupeKey: `gmail-verify:${user._id}:${v.code}`, data: { type: 'gmail_verify', nav: '/email-forwarding' },
      });
    }
    return { ok: true, gmailVerification: !!v };
  }
  // Outlook/Microsoft 365's own forwarding notice (round 9 A3): no code to paste
  // (see lib/inboundEmail.js's note on this), just a heads-up that it's worth
  // checking Outlook's own settings confirm the rule took.
  if (inboundEmail.isOutlookForwardingNotice(from) && inboundEmail.looksLikeForwardingNotice({ subject, text, html })) {
    user.outlookForwardNoticeAt = new Date();
    await user.save();
    console.log(`[email-verify] outlook forwarding notice arrived for user=${user._id}`);
    notifyForwardingEvent(user._id, {
      title: 'Outlook sent a forwarding notice', message: 'Check Outlook’s settings to confirm your forwarding rule is active.',
      dedupeKey: `outlook-notice:${user._id}`, data: { type: 'outlook_notice', nav: '/email-forwarding' },
    });
    return { ok: true, outlookNotice: true };
  }

  // Resolve the effective bank sender + text to parse. Accepts a direct/auto-forward
  // (envelope From is the bank) AND a manual forward from any provider (From is the
  // user's Yahoo/Gmail; the bank sits in the quoted forwarded header). Anything with
  // no recognisable bank sender is silently dropped (spec B1).
  const resolved = inboundEmail.resolveBankEmail({ subject, text, html, from }, inboundExtraDomains);
  if (!resolved) {
    // round 9 A4: discard without storing anything about it, and say so once, ever.
    User.updateOne({ _id: user._id }, { $inc: { inboundOtherMails: 1 } }).catch(() => {});
    if (!user.notifiedNonBankEmailOnce) {
      User.updateOne({ _id: user._id, notifiedNonBankEmailOnce: { $ne: true } }, { $set: { notifiedNonBankEmailOnce: true } }).then((r) => {
        if (r.modifiedCount) createNotification(user._id, { type: 'info', title: 'Not a bank alert', message: 'We got an email that isn’t a bank alert. Check your filter only includes bank senders.', dedupeKey: `non-bank-email-once:${user._id}` }).catch(() => {});
      }).catch(() => {});
    }
    return { ok: true, skipped: 'sender-not-allowed' };
  }
  User.updateOne({ _id: user._id }, { $inc: { inboundBankMails: 1 } }).catch(() => {});
  const bankFrom = resolved.sender;
  const emailBankCode = bankCodeForSender(bankFrom);
  // round 9 A4: an alert from a bank the user hasn't added to their picked list -
  // suggest adding it, once per bank (dedupeKey collapses repeats).
  if (emailBankCode && !(user.banksUsed || []).includes(emailBankCode)) {
    const dedupeKey = `bank-suggest:${user._id}:${emailBankCode}`;
    Notification.exists({ userId: user._id, dedupeKey }).then((exists) => {
      if (exists) return;
      // No screen past onboarding lets the user edit banksUsed yet (setup.tsx
      // bounces straight back out once onboarding is finished) - FYI only, no
      // link to a screen that won't actually do anything useful. Flagged in the
      // round 9 report: this notification has nowhere real to send the tap until
      // that screen exists.
      createNotification(user._id, {
        type: 'info', title: 'Add this bank?', message: 'We read an alert from a bank that isn’t in your list yet. Add it so we keep tracking it reliably.',
        dedupeKey,
      }).catch(() => {});
    }).catch(() => {});
  }

  // We're receiving mail for this user → light up the status regardless of parse.
  user.inboundEmailLastAt = new Date();

  // Digest emails (spec 3.6): one mail may cover several transactions. Split the
  // body into per-transaction segments, a single alert yields exactly one, and
  // ingest each. Only for a single alert do we parse the subject-bearing text (banks
  // often put the amount/direction there); a digest's subject is a generic summary.
  const segments = inboundEmail.splitEmailAlerts(resolved.bodyOnly);
  let parsedRows;
  if (segments.length > 1) {
    parsedRows = (await parseAlertsWithRescue(segments, 'email', bankFrom, { rescue: false, userName: user.name || '' })).filter((r) => r && r.amount > 0);
  } else {
    const [one] = await parseAlertsWithRescue([resolved.fullText], 'email', bankFrom, { rescue: false, userName: user.name || '' });
    parsedRows = one && one.amount > 0 ? [one] : [];
  }
  // An alert with no readable date happened when the bank emailed it, not "today"
  // (forwards and retries can land days later).
  const sentDay = sentAt && !isNaN(new Date(sentAt)) ? new Date(sentAt).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }) : null;
  // For a single alert the subject was parsed with the body (for amount/direction);
  // the description must come from the body alone, never the subject line.
  const bodyDescription = segments.length > 1 ? '' : alertDescription(resolved.bodyOnly);
  let created = 0;
  for (const parsed of parsedRows) {
    // Only the rules decide direction. With no debit/credit wording at all it is
    // a notice, not a transaction, and must not land in the ledger as spending.
    if (sentDay && parsed.dateFromText === false) parsed.date = sentDay;
    if (isUnsure(parsed)) { await holdForReview(user._id, parsed, parsed.raw || '', 'email', 'unclear'); continue; }
    if (bodyDescription) {
      parsed.description = bodyDescription;
      Object.assign(parsed, catFields(bodyDescription, parsed.type, { isFee: !!parsed.isFee }));
    }
    created += await ingestAlert(user, parsed, 'email');
  }
  if (created) {
    user.inboundEmailCount = (user.inboundEmailCount || 0) + created;
    try { await reconcileTransfers(user._id); } catch { /* non-fatal */ }
  }
  await user.save();
  // round 9 A1: mine the sender, now that we know whether it actually produced a
  // transaction (what kind of mail this address sends).
  if (emailBankCode) {
    recordBankEmailSender({
      bankCode: emailBankCode, sender: inboundEmail.emailAddress(bankFrom), userId: user._id,
      alertType: inboundEmail.classifyEmailAlertType({ createdCount: created, subject, bodyText: resolved.bodyOnly }),
    });
  }
  return { ok: true, created };
}

// Ingest the emails attached to a forwarded bundle, each with its own sender and date,
// and summarise like a statement import: how many were read, added, skipped.
async function ingestBundle(inner, outerResult) {
  let added = (outerResult && outerResult.created) || 0, skipped = 0, failed = 0;
  for (const mail of inner) {
    try {
      const r = await ingestInboundEmail(inboundEmail.mapCloudflarePayload(mail));
      if (r && r.created) added += r.created; else skipped += 1;
    } catch (e) { failed += 1; console.error('[inbound-email/bundle]', e.message); }
  }
  return { ok: true, bundle: true, emails: inner.length, created: added, skipped, failed };
}

// Provider webhook. Provider-agnostic: normalises SendGrid / Mailgun / Postmark / SES
// field names. Always answers 200 for accepted-but-ignored mail so the provider
// doesn't retry; 503 until activated, 401 on a bad secret.
// Kept alongside the Cloudflare route below until the DNS cutover is confirmed; after
// that the Postmark MX is removed and this becomes a dormant fallback.
app.post('/api/inbound-email/webhook', parseInboundBody, async (req, res) => {
  try {
    if (!inboundActive()) return res.status(503).json({ message: 'Email forwarding is not enabled yet.' });
    const key = req.get('x-inbound-key') || req.query.key || req.body?.key || '';
    if (!safeEqual(key, process.env.INBOUND_EMAIL_SECRET)) return res.status(401).json({ message: 'Bad webhook key' });

    const b = req.body || {};
    // Collect EVERY possible recipient field into one string for extractToken to
    // scan. Critical for forwarded mail: Gmail auto-forward keeps the user's own
    // address in the To header and puts our <token>@in.automonie.com address only in
    // the envelope recipient: Postmark surfaces that as `OriginalRecipient` (Mailgun:
    // `recipient`). Without it, every forwarded alert is dropped as "no-token".
    const recipient = [
      b.OriginalRecipient, b.recipient, b.To, b.to,
      Array.isArray(b.ToFull) ? b.ToFull.map((x) => x && x.Email).filter(Boolean).join(',') : '',
      b.Cc, b.cc,
    ].filter(Boolean).join(',');
    const from = b.sender || b.From || b.from || b.FromFull?.Email || '';
    const subject = b.subject || b.Subject || '';
    const text = b['body-plain'] || b['stripped-text'] || b.TextBody || b.text || b.plain || '';
    const html = b['body-html'] || b.HtmlBody || b.html || '';
    const sentAt = b.Date || b.date || (b.timestamp ? Number(b.timestamp) * 1000 : null);

    const result = await ingestInboundEmail({ recipient, from, subject, text, html, sentAt });
    const attached = inboundEmail.rfc822FromJsonAttachments(b.Attachments);
    if (attached.length) {
      const envelope = { to: recipient, from };
      const inner = await inboundEmail.expandBundle({ attached }, envelope);
      if (inner.length) return res.json(await ingestBundle(inner, result));
    }
    return res.json(result);
  } catch (e) { console.error('[inbound-email/webhook]', e.message); return res.status(500).json({ message: 'Server error' }); }
});

// Cloudflare Email Worker route (round 6 part F): the Worker (infra/email-worker/)
// POSTs the raw email (message/rfc822, envelope addresses in headers) with a shared
// secret header, and we parse it here, keeping the Worker inside the free-plan CPU
// limit. The older JSON body form is still accepted. Same 503/401/200 contract as the
// legacy webhook above, and the same ingest path once normalised.
app.post('/api/inbound-email/cloudflare', express.raw({ type: 'message/rfc822', limit: '20mb' }), async (req, res) => {
  try {
    if (!inboundActive()) return res.status(503).json({ message: 'Email forwarding is not enabled yet.' });
    const key = req.get('x-inbound-cf-secret') || '';
    if (!inboundEmail.verifyCloudflareSecret(key, process.env.INBOUND_CF_SECRET)) return res.status(401).json({ message: 'Bad webhook key' });

    const envelope = { to: req.get('x-envelope-to') || '', from: req.get('x-envelope-from') || '' };
    const body = Buffer.isBuffer(req.body) ? await inboundEmail.parseRawEmail(req.body, envelope) : req.body;
    const result = await ingestInboundEmail(inboundEmail.mapCloudflarePayload(body));
    // A forwarded bundle: every attached email is ingested as its own email.
    const inner = await inboundEmail.expandBundle(body, envelope);
    if (inner.length) return res.json(await ingestBundle(inner, result));
    return res.json(result);
  } catch (e) { console.error('[inbound-email/cloudflare]', e.message); return res.status(500).json({ message: 'Server error' }); }
});

// ─── Action Center ──────────────────────────────────────────────────────────────
// Everything that needs the user's decision, in one list: transactions we weren't
// sure about, possible duplicates, subscriptions we couldn't name, charges that look
// like untracked subscriptions, accounts to name and banks we don't recognise.
const pairKeyOf = (a, b) => [String(a), String(b)].sort().join(':');

async function findPossibleDuplicates(userId, kept) {
  const since = new Date(Date.now() - 120 * 86400000);
  const txns = await Transaction.find({ userId, type: { $in: ['income', 'expense'] }, date: { $gte: since } })
    .select('date amount type description bank source').sort({ date: 1 }).lean();
  const byAmount = new Map();
  for (const t of txns) {
    const k = `${t.type}:${Math.abs(t.amount).toFixed(2)}`;
    if (!byAmount.has(k)) byAmount.set(k, []);
    byAmount.get(k).push(t);
  }
  const fp = (t) => fingerprint({ amount: Math.abs(t.amount), type: t.type, date: new Date(t.date).toISOString().slice(0, 10), bank: t.bank, description: t.description });
  const pairs = [];
  for (const group of byAmount.values()) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i], b = group[j];
        if (Math.abs(new Date(b.date) - new Date(a.date)) > 86400000) continue;
        if (kept.has(pairKeyOf(a._id, b._id))) continue;
        const score = matchScore(fp(a), fp(b));
        if (score >= PROBABLE_DUP) pairs.push({ a, b, score });
      }
    }
  }
  return pairs.sort((x, y) => y.score - x.score).slice(0, 20);
}

// Merge `dropId` into `keepId`: the evidence moves onto the kept transaction
// (undoable from detail, "Not the same" splits it back out) and the copy is
// removed. Shared by the user's own "Yes, same one" answer and the auto-merge
// below for a pair the dedupe score already calls certain (phone check P3, 8 Nov
// 2026: asking "is this the same as..." about an exact amount/name/time match is
// the opposite of guess-first - this IS the guess, and it is a safe one).
async function mergeDuplicateTxns(userId, keepId, dropId, rule) {
  const copy = await Transaction.findOne({ _id: dropId, userId })
    .select('mergedFrom source channel amount type date description bank bankCode accountMask reference').lean();
  if (!copy) return false;
  const carried = (copy.mergedFrom && copy.mergedFrom.length ? copy.mergedFrom : [{
    source: statementRecon.observationSourceOf(copy),
    amountKobo: Math.round(Math.abs(copy.amount) * 100),
    direction: copy.amount >= 0 ? 'credit' : 'debit',
    eventTime: copy.date, counterpartyRaw: copy.description || '',
    reference: copy.reference || '', rawHash: '',
  }]).map((s) => Object.assign({}, s, {
    _id: undefined, step: 5, rule,
    createdBy: rule === 'same_as_confirmed_by_user' ? 'user' : 'rule',
    addedAt: new Date(),
  }));
  await Transaction.updateOne({ _id: keepId, userId }, { $push: { mergedFrom: { $each: carried } } });
  await Transaction.deleteOne({ _id: dropId, userId });
  await logCorrection(userId, 'merge', {
    description: copy.description || '', from: 'two_transactions', to: 'merged',
    bankCode: copy.bankCode || '', madeBy: rule === 'same_as_confirmed_by_user' ? 'user' : 'rule', undoOf: 'rule',
  });
  return true;
}

const slimTxn = (t) => ({ id: t._id, date: t.date, amount: Math.abs(t.amount), type: t.type, description: t.description, bank: t.bank || '', source: t.source || 'manual', category: t.category });

async function actionCenterItems(userId) {
  const keptRows = await KeptPair.find({ userId }, { pairKey: 1 }).lean();
  const kept = new Set(keptRows.map((k) => k.pairKey));
  const notSenders = await dismissedSenderKeys(userId);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const [pending, lowConf, dupes, unnamedSubs, detected, accounts, senders, sortCount, cashRows, overdueBills, overdueSubs, notOnStatement] = await Promise.all([
    PendingAlert.find({ userId }).sort({ createdAt: -1 }).limit(30).lean(),
    // Anything saved without the user seeing it that the rules weren't sure about.
    Transaction.find({ userId, reviewedAt: { $exists: false }, $or: [{ parseConfidence: 'low' }, { parseConfidence: 'medium', source: { $in: ['email', 'notification', 'sms'] } }] }).sort({ date: -1 }).limit(30).lean(),
    findPossibleDuplicates(userId, kept),
    Subscription.find({ userId, needsName: true, status: { $ne: 'cancelled' } }).sort({ lastCharge: -1 }).limit(20).lean(),
    detectSubscriptions(userId).catch(() => []),
    UserAccount.find({ userId, hidden: { $ne: true }, active: { $ne: false }, deleted: { $ne: true }, label: { $in: ['', null] }, txnCount: { $gt: 0 } }).sort({ txnCount: -1 }).limit(10).lean(),
    Transaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), senderKey: { $type: 'string', $ne: '', $nin: notSenders } } },
      { $group: { _id: '$senderKey', count: { $sum: 1 }, sample: { $first: '$description' } } },
      { $sort: { count: -1 } }, { $limit: 10 },
    ]),
    // The three things Home used to count on the phone. They are listed here too, so the
    // Home line and this list can never disagree: Home reads its count from this function.
    Transaction.countDocuments({ userId, type: { $in: ['income', 'expense'] }, category: { $in: ['', 'Other', 'Other Income'] } }),
    // Cash to log for the period Home and Money both show (B2): this month. The
    // Cash screen itself still lists every withdrawal that is waiting.
    Transaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), type: 'cash_withdrawal', cashAllocated: { $ne: true }, date: { $gte: monthRange().from } } },
      { $group: { _id: null, count: { $sum: 1 }, total: { $sum: { $abs: '$amount' } } } },
    ]),
    RecurringBill.countDocuments({ userId, status: { $ne: 'paused' }, nextDue: { $lt: todayStart } }),
    Subscription.countDocuments({ userId, status: 'active', nextPayment: { $lt: todayStart } }),
    // Brief 3.5, step 4: an alert inside an imported statement's period that the
    // statement itself does not show. For a CREDIT that is the known fake-alert
    // shape, so it is listed first and asks the user to check with their bank.
    Transaction.find({ userId, notOnStatement: true, reviewedAt: { $exists: false } })
      .sort({ date: -1 }).limit(10).lean(),
  ]);
  const cash = cashRows[0];
  const items = [
    // Urgent first: an alert the bank's own statement does not back up.
    ...notOnStatement.map((t) => ({
      type: 'not_on_statement', id: String(t._id), transaction: slimTxn(t),
      urgent: t.type === 'income' || t.amount >= 0,
      question: (t.type === 'income' || t.amount >= 0)
        ? 'This credit alert is not on your statement. Check it with your bank before you spend it.'
        : 'This alert is not on your statement.',
    })),
    ...pending.map((p) => ({ type: 'review_alert', id: String(p._id), source: p.source, raw: (p.raw || '').slice(0, 400), parsed: p.parsed || {}, createdAt: p.createdAt })),
    ...lowConf.map((t) => ({ type: 'review_transaction', id: String(t._id), transaction: slimTxn(t) })),
    ...dupes.map(({ a, b, score }) => ({ type: 'possible_duplicate', id: pairKeyOf(a._id, b._id), score, first: slimTxn(a), second: slimTxn(b) })),
    ...unnamedSubs.map((s) => ({ type: 'name_subscription', id: String(s._id), key: s.sourceKey || subscriptionKey(s.name), name: s.name, cost: s.cost, lastCharge: s.lastCharge || null })),
    ...detected.map((d) => ({ type: 'track_subscription', id: `detect:${d.key}`, key: d.key, name: d.name, cost: d.cost, occurrences: d.occurrences, lastSeen: d.lastSeen })),
    ...accounts.map((a) => ({ type: 'name_account', id: String(a._id), bankName: a.bankName || '', bankCode: a.bankCode, accountMask: a.accountMask, txnCount: a.txnCount || 0 })),
    ...(sortCount > 0 ? [{ type: 'sort_categories', id: 'sort', count: sortCount }] : []),
    ...(cash && cash.total > 0 ? [{ type: 'log_cash', id: 'cash', count: cash.count, total: Math.round(cash.total), period: monthRange().label }] : []),
    ...(overdueBills + overdueSubs > 0 ? [{ type: 'overdue_payments', id: 'overdue', count: overdueBills + overdueSubs }] : []),
    ...senders.map((s) => ({ type: 'tag_sender', id: `sender:${s._id}`, senderKey: s._id, label: s._id === UNKNOWN_SENDER ? 'Alerts with no sender name' : s._id, sample: (s.sample || '').slice(0, 80), count: s.count, guess: s._id === UNKNOWN_SENDER ? null : guessBank(s._id) })),
  ];
  return items;
}

// Home asks for the Action Center count on every open, and building it scans subscriptions, possible
// duplicates and senders. A 20 second per-user memo keeps repeated opens cheap; the Action Center
// screen itself always builds a fresh list, and any change the user makes there is a few seconds from
// showing on Home.
const ACTION_MEMO_MS = 20000;
const actionMemo = new Map();
async function actionCenterItemsCached(userId) {
  const key = String(userId);
  const hit = actionMemo.get(key);
  if (hit && Date.now() - hit.at < ACTION_MEMO_MS) return hit.items;
  const items = await actionCenterItems(userId);
  if (actionMemo.size > 2000) actionMemo.clear();
  actionMemo.set(key, { at: Date.now(), items });
  return items;
}
app.get('/api/action-center', auth, async (req, res) => {
  try {
    const items = await actionCenterItems(req.user._id);
    const counts = items.reduce((m, it) => { m[it.type] = (m[it.type] || 0) + 1; return m; }, {});
    if (req.query.summary === '1') return res.json({ total: items.length, counts });
    res.json({ total: items.length, counts, items });
  } catch (e) { console.error('[action-center]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Confirm a transaction we weren't sure about (after the user checked or edited it).
app.post('/api/transactions/:id/reviewed', auth, async (req, res) => {
  try {
    const t = await Transaction.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { $set: { reviewedAt: new Date(), parseConfidence: 'high' } }, { new: true });
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// An alert waiting in the review stack: the user confirms it (with any fixes), and
// only then does it become a transaction.
app.post('/api/pending-alerts/:id/confirm', auth, async (req, res) => {
  try {
    const p = await PendingAlert.findOne({ _id: req.params.id, userId: req.user._id });
    if (!p) return res.status(404).json({ message: 'Already handled.' });
    const b = req.body || {};
    const was = p.parsed || {};
    const amount = Math.abs(Number(b.amount ?? was.amount));
    const type = b.type === 'income' || b.type === 'expense' ? b.type : was.type;
    if (!(amount > 0)) return res.status(400).json({ message: 'Enter the amount.' });
    if (type !== 'income' && type !== 'expense') return res.status(400).json({ message: 'Is it money in or money out?' });
    const description = String(b.description ?? was.description ?? 'Bank alert').trim().slice(0, 140) || 'Bank alert';
    const picked = b.category ? String(b.category).trim() : '';
    const decided = picked ? { category: picked, source: 'rule' } : (() => { const c = categorise({ txn: { description, type, isFee: !!was.isFee } }); return { category: c.category, source: c.source }; })();
    const category = decided.category || 'Other';
    const date = b.date && !isNaN(new Date(b.date)) ? new Date(b.date).toISOString().slice(0, 10) : (was.date || new Date().toISOString().slice(0, 10));
    const created = await ingestAlert(req.user, { ...was, amount, type, description, category, categorySource: decided.source, categoryFinal: !!picked, date, isFee: category === 'Bank Charges' && was.isFee, confidence: 'high' }, p.source === 'email' ? 'email' : p.source === 'notification' ? 'notification' : 'sms');
    await PendingAlert.deleteOne({ _id: p._id });
    await logCorrection(req.user._id, 'confirmed', { description, bankCode: was.bankCode });
    if (was.amount && Math.abs(was.amount - amount) >= 0.01) await logCorrection(req.user._id, 'amount', { description, from: was.amount, to: amount, bankCode: was.bankCode });
    if (was.directionKnown && was.type !== type) await logCorrection(req.user._id, 'direction', { description, from: was.type, to: type, bankCode: was.bankCode });
    if (b.category && b.category !== was.category) {
      await logCorrection(req.user._id, 'category', { description, from: was.category, to: category });
      await learnCategories(req.user._id, [{ description, category }]);
    }
    res.json({ ok: true, saved: !!created, duplicate: !created });
  } catch (e) { console.error('[pending/confirm]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// "Not a transaction": drop it, and drop alerts of the same shape from now on.
app.post('/api/pending-alerts/:id/not-transaction', auth, async (req, res) => {
  try {
    const p = await PendingAlert.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!p) return res.status(404).json({ message: 'Already handled.' });
    await rememberNotTransaction(req.user._id, p.raw);
    await logCorrection(req.user._id, 'not_transaction', { description: p.parsed?.description || '', bankCode: p.parsed?.bankCode });
    res.json({ ok: true });
  } catch (e) { console.error('[pending/not-txn]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The original alert text behind a row, for the "See original alert" footer on detail.
// It is the user's own text, kept as it arrived (the observation ledger stores it
// unredacted), so account numbers are still in it: the server does not mask it, the
// phone masks long digit runs by default and the user taps to reveal. Only the owner can
// read it, it is never logged, and rows from before the ledger existed have none.
app.get('/api/transactions/:id/original-alert', auth, async (req, res) => {
  try {
    const t = await Transaction.findOne({ _id: req.params.id, userId: req.user._id }).select('mergedFrom source channel').lean();
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    const alerts = (t.mergedFrom || [])
      .filter((m) => m && typeof m.raw === 'string' && m.raw.trim())
      .map((m) => ({ source: m.source || '', raw: m.raw.slice(0, 1000), at: m.eventTime || m.addedAt || null }));
    res.json({ alerts });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// "Not mine" (Round 14 Part C): keep the row but count it nowhere; undo restores it. The
// definition lives in lib/ignoredRows.js.
app.get('/api/transactions/ignored', auth, async (req, res) => {
  try {
    const rows = await Transaction.find({ userId: req.user._id, type: 'ignored' }).sort({ ignoredAt: -1, date: -1 }).limit(500).lean();
    res.json(rows);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/transactions/:id/ignore', auth, async (req, res) => {
  try {
    const t = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    if (t.type === 'ignored') return res.json({ ok: true, already: true });
    const patch = ignoredRows.ignorePatch(t);
    if (!patch) return res.status(400).json({ message: 'This one is already left out of your totals.' });
    t.set(patch); await t.save();
    res.json({ ok: true });
  } catch (e) { console.error('[ignore]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/transactions/:id/unignore', auth, async (req, res) => {
  try {
    const t = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    const patch = ignoredRows.restorePatch(t);
    if (!patch) return res.json({ ok: true, already: true });
    t.set(patch); await t.save();
    res.json({ ok: true, type: t.type });
  } catch (e) { console.error('[unignore]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Split a transaction (Round 14 Part F). Definition and arithmetic: lib/splitTxn.js.
// GET returns the original and its parts, from either the original's id or a part's id.
async function loadSplitFamily(uid, id) {
  const t = await Transaction.findOne({ _id: id, userId: uid });
  if (!t) return null;
  const parent = t.splitParentId ? await Transaction.findOne({ _id: t.splitParentId, userId: uid }) : t;
  if (!parent) return { orphan: t };
  const parts = parent.type === 'split' ? await Transaction.find({ userId: uid, splitParentId: String(parent._id) }).sort({ splitIndex: 1 }).lean() : [];
  return { parent, parts };
}
app.get('/api/transactions/:id/split', auth, async (req, res) => {
  try {
    const fam = await loadSplitFamily(req.user._id, req.params.id);
    if (!fam) return res.status(404).json({ message: 'Transaction not found' });
    if (fam.orphan) return res.json({ split: false });
    res.json({ split: fam.parent.type === 'split', parentId: String(fam.parent._id), parent: fam.parent.toObject(), parts: fam.parts });
  } catch (e) { console.error('[split get]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/transactions/:id/split', auth, async (req, res) => {
  try {
    const t = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    if (t.type === 'split') return res.status(409).json({ message: 'This one is already split. Undo it first to change it.' });
    const plan = splitTxn.planSplit(t, req.body && req.body.parts);
    if (!plan.ok) return res.status(400).json({ message: plan.error });
    const docs = await Transaction.insertMany(splitTxn.childDocs(t, plan.parts));
    t.set(splitTxn.parentPatch(t)); await t.save();
    res.json({ ok: true, parentId: String(t._id), parts: docs });
  } catch (e) { console.error('[split]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/transactions/:id/unsplit', auth, async (req, res) => {
  try {
    const fam = await loadSplitFamily(req.user._id, req.params.id);
    if (!fam) return res.status(404).json({ message: 'Transaction not found' });
    if (fam.orphan) return res.json({ ok: true, already: true });
    const patch = splitTxn.restorePatch(fam.parent);
    if (!patch) return res.json({ ok: true, already: true });
    // Parts go first by parent id, so none can be left behind even if the count differs.
    const del = await Transaction.deleteMany({ userId: req.user._id, splitParentId: String(fam.parent._id) });
    fam.parent.set(patch); await fam.parent.save();
    res.json({ ok: true, type: fam.parent.type, removed: del.deletedCount });
  } catch (e) { console.error('[unsplit]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// A saved row that was never a transaction (an OTP or promo that slipped through).
app.post('/api/transactions/:id/not-transaction', auth, async (req, res) => {
  try {
    const t = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    logCorrection(req.user._id, 'not_transaction', { description: t.description, bankCode: t.bankCode });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Both rows of a suspected duplicate are real: stop flagging the pair.
app.post('/api/action-center/keep-both', auth, async (req, res) => {
  try {
    const { first, second } = req.body || {};
    if (!first || !second) return res.status(400).json({ message: 'Missing transactions.' });
    const owned = await Transaction.countDocuments({ _id: { $in: [first, second] }, userId: req.user._id });
    if (owned !== 2) return res.status(404).json({ message: 'Transaction not found' });
    await KeptPair.updateOne({ userId: req.user._id, pairKey: pairKeyOf(first, second) }, { $setOnInsert: { userId: req.user._id, pairKey: pairKeyOf(first, second) } }, { upsert: true });
    res.json({ ok: true });
  } catch (e) { if (e && e.code === 11000) return res.json({ ok: true }); res.status(500).json({ message: 'Server error' }); }
});


// ─── Action Center, as cards (round 6, Block 4) ─────────────────────────────────
// The screen above this one was a long page of sections, each with its own buttons,
// and the worst of it was raw alert text in editable fields: the user was handed the
// parser's job (research section 14). What follows builds the SAME waiting work as a
// queue of cards, one question each, and `lib/actionCards` decides the order, the
// grouping, the copy and which questions are worth asking at all.
//
// Everything that cannot be answered in one tap is deliberately NOT a card. Naming a
// subscription, for instance, needs typing, so it stays on the Subscriptions screen.

const APPLE_BILLING = /\bapple(?:\s*\.?com)?(?:\s*\/?\s*bill)?\b|\bitunes\b|\bapp\s?store\b/i;

// "[Day date] · [time] · [source]" (brief 4.2). One line, in that order, so the user
// can place a transaction without opening it.
const CARD_SOURCE = { email: 'Email alert', notification: 'Bank app', sms: 'Bank text', share: 'Shared receipt', import: 'Statement', receipt: 'Receipt', manual: 'Added by you' };
function cardMeta(t) {
  const d = new Date(t.date);
  const day = d.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });
  // The date alone is all a statement row carries; inventing a time would be a lie,
  // so the time is only shown when the row came from something that had one.
  const timed = t.source && t.source !== 'import' && t.source !== 'manual';
  const time = timed ? d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' }) : '';
  return [day, time, CARD_SOURCE[t.source] || ''].filter(Boolean).join(' · ');
}

// The clean name to put on a card. Never the raw narration (rule 4 of this round).
// round 6, Block 3 (5.3): this used to be its own small match order; it is now
// lib/cleanName.js's one match order (user rule -> learned merchant -> catalogue ->
// counterparty -> strip -> "Card payment"), the same function the Money list and
// Transaction detail read, so a merchant is never named one way on a card and
// another way everywhere else. `nameRules` is MerchantNameRule's batch-loaded map
// (loadNameRules, above) - optional so the handful of call sites below that genuinely
// have no per-user map in scope still work (catalogue/strip/fallback behaviour only).
function cardName(t, nameRules = null) {
  const { userRule, learnedMerchant } = nameRules ? nameRuleFor(nameRules, deriveCategoryKey(t.description)) : { userRule: '', learnedMerchant: null };
  return cleanName({ raw: t.description, type: t.type, userRule, learnedMerchant }).name;
}

/**
 * Everything waiting, in the shape lib/actionCards.build() reads.
 *
 * One scan of recent transactions feeds most of the question types, rather than a
 * query each: the questions all look at the same rows from different angles, and the
 * Action Center is opened often enough that the difference matters.
 */
async function actionCardInput(user) {
  const userId = user._id;
  const range = monthRange();
  const since = new Date(Date.now() - 180 * 86400000);

  const keptRows = await KeptPair.find({ userId }, { pairKey: 1 }).lean();
  const kept = new Set(keptRows.map((k) => k.pairKey));
  const notSenders = await dismissedSenderKeys(userId);

  const [rows, dupes, cashRows, senders, accounts, contacts, detected, learnedRows, answered, routes, nameRules] = await Promise.all([
    Transaction.find({ userId, date: { $gte: since } },
      { date: 1, description: 1, amount: 1, type: 1, category: 1, categoryGuessed: 1, bank: 1, bankCode: 1,
        accountMask: 1, source: 1, senderKey: 1, reviewedAt: 1, reference: 1, links: 1, notOnStatement: 1,
        cashParentId: 1, cashAllocated: 1 })
      .sort({ date: -1 }).limit(600).lean(),
    findPossibleDuplicates(userId, kept),
    Transaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), type: 'cash_withdrawal', cashAllocated: { $ne: true }, date: { $gte: range.from } } },
      { $group: { _id: null, count: { $sum: 1 }, total: { $sum: { $abs: '$amount' } }, ids: { $push: '$_id' } } },
    ]),
    Transaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), senderKey: { $type: 'string', $ne: '', $nin: notSenders } } },
      { $group: { _id: '$senderKey', count: { $sum: 1 }, sample: { $first: '$description' } } },
      { $sort: { count: -1 } }, { $limit: 10 },
    ]),
    UserAccount.find({ userId, hidden: { $ne: true }, active: { $ne: false }, deleted: { $ne: true } }, { label: 1, bankName: 1, bankCode: 1, accountMask: 1 }).sort({ txnCount: -1 }).limit(8).lean(),
    Contact.find({ userId, relationship: 'unknown', sentCount: { $gte: 1 } }, { key: 1, name: 1, sentTotal: 1, sentCount: 1, lastSeen: 1 }).sort({ sentTotal: -1 }).limit(10).lean(),
    detectSubscriptions(userId).catch(() => []),
    LearnedCategory.find({ userId }, { key: 1, category: 1 }).lean(),
    ActionAnswer.find({ userId }, { cardKey: 1 }).lean(),
    TransferRoute.find({ userId }, { routeKey: 1 }).lean(),
    loadNameRules(userId),
  ]);

  // The stored name can be one word ("Chidumebi"), which no own-name check can use; the
  // narrations themselves name the holder in full, so that is read back from them.
  const holderName = inferHolderName(user.name || '', rows.map((t) => t.description));

  const answeredKeys = new Set(answered.map((a) => a.cardKey));
  const learned = new Map(learnedRows.map((r) => [r.key, r.category]));
  const popular = categorySuggest.popularCategories(rows);

  // The approved global consensus for the merchant keys we are about to ask about.
  const unsorted = rows.filter((t) => t.type === 'expense' && categorySuggest.isCatchAll(t.category) && !t.categoryGuessed);
  const keys = [...new Set(unsorted.map((t) => deriveCategoryKey(t.description)).filter(Boolean))];
  const consensus = new Map();
  if (keys.length) {
    const docs = await GlobalCategory.find({ key: { $in: keys }, status: 'approved' }, { key: 1, approvedCategory: 1 }).lean();
    for (const d of docs) if (d.approvedCategory) consensus.set(d.key, d.approvedCategory);
  }

  const input = {
    not_on_statement: [],
    // No producer yet. A field conflict is resolved at merge time by lib/fieldWinners
    // and lib/statementRecon.fieldConflictCard builds the card, but nothing persists
    // the losing observation yet, so there is nothing to read back here. The card
    // type, its copy and its tests are ready for when there is.
    sources_disagree: [],
    refund_match: [],
    goal: [],               // no producer yet: needs savings-pocket detection
    own_move: [],
    same_as: [],
    income: [],
    loan: [],
    ajo: [],
    regular_payment: [],
    category: [],
    cash: [],
    who_is_this: [],
    subscription: [],
    apple_service: [],
    which_account: [],
  };

  // ── Category questions, and the Apple one that is a category question in disguise
  for (const t of unsorted) {
    // A payment to the account holder's own name is an own move (asked below, once), not
    // a purchase to categorise.
    if (paysHolder(t.description, holderName)) continue;
    const key = deriveCategoryKey(t.description);
    const base = {
      id: String(t._id), txnId: String(t._id), name: cardName(t, nameRules), amount: Math.abs(t.amount),
      meta: cardMeta(t), merchantKey: key || null, direction: 'expense',
    };
    if (APPLE_BILLING.test(t.description)) {
      input.apple_service.push({ ...base, title: 'Apple' });
      continue;
    }
    input.category.push({
      ...base,
      suggestions: categorySuggest.suggest({
        ruleGuess: categorise({ txn: { description: t.description, type: 'expense' } }).category,
        learned: key ? learned.get(key) : '',
        global: key ? consensus.get(key) : '',
        popular,
      }),
    });
  }

  // ── Own moves and refunds: the linker's own questions.
  // detectAndApplyLinks (Block 2) already saves what the rules are sure about and
  // returns, deliberately unapplied, "a pair the rules cannot vouch for". Those are
  // exactly the cards this screen exists for, so they are read from the same rules
  // rather than guessed at again here. detectLinks is the pure half: no writes on a
  // screen open.
  const byId = new Map(rows.map((t) => [String(t._id), t]));
  const { ask: linkAsks } = detectLinks(rows, {
    userName: holderName,
    routeKeys: new Set(routes.map((r) => r.routeKey)),
    feeTable: feeTableFromEnv(process.env),
  });
  const pairedIds = new Set();
  for (const a of linkAsks) {
    if (a.kind === 'ownMove') {
      const debit = byId.get(String(a.fromId));
      const credit = byId.get(String(a.toId));
      if (!debit) continue;
      pairedIds.add(String(a.fromId));
      input.own_move.push({
        id: String(a.fromId), txnId: String(a.fromId),
        name: cardName(debit, nameRules), amount: Math.abs(debit.amount), meta: cardMeta(debit),
        title: a.label || cardName(debit, nameRules),
        // "Bank A → Bank B" circles (brief 4.2): the two accounts, named.
        pair: credit ? { from: debit.bank || cardName(debit, nameRules), to: credit.bank || cardName(credit, nameRules) } : null,
        otherId: credit ? String(a.toId) : null,
        routeKey: a.routeKey || null,
      });
    }
    if (a.kind === 'refund_which') {
      const credit = byId.get(String(a.creditId));
      if (!credit) continue;
      input.refund_match.push({
        id: String(a.creditId), txnId: String(a.creditId),
        name: cardName(credit, nameRules), amount: Math.abs(credit.amount), meta: cardMeta(credit),
        candidates: (a.choices || []).map((c) => ({
          id: String(c.transactionId),
          label: `${cardName(c, nameRules)} on ${new Date(c.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })}`,
          // What tells two same-named purchases apart; lib/actionCards leads with these
          // only when the labels would otherwise read the same.
          amountText: `₦${Number(c.amount || 0).toLocaleString('en-NG')}`,
          dayText: new Date(c.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' }),
        })),
      });
    }
  }

  // The one-sided case the pair rule cannot see: a debit that names the user or an
  // untracked wallet with no credit anywhere to pair it with (behaviour matrix rows 3
  // and 5). Rows the pair rule already asked about, and rows that are already linked,
  // are left alone so the same movement is never two questions.
  const trackedWallets = accounts.map((a) => a.bankName || a.bankCode).filter(Boolean);
  for (const t of rows) {
    if (t.type !== 'expense') continue;
    const key = String(t._id);
    if (pairedIds.has(key)) continue;
    if ((t.links || []).some((l) => l.kind === 'ownMove')) continue;
    const verdict = behaviourMatrix.classify(
      { direction: 'debit', amountKobo: Math.round(Math.abs(t.amount) * 100), description: t.description, counterpartyClean: cardName(t, nameRules), category: t.category },
      { userName: holderName, trackedWallets },
    );
    if (!verdict.ask || verdict.ask.type !== 'ownMove') continue;
    input.own_move.push({
      id: key, txnId: key, name: cardName(t, nameRules), amount: Math.abs(t.amount),
      meta: cardMeta(t), title: verdict.shownAs || cardName(t, nameRules),
      pair: t.bank ? { from: t.bank, to: cardName(t, nameRules) } : null,
    });
  }

  // ── Not on your statement (brief 3.5 step 4): an alert inside an imported
  // statement's period that the statement itself does not show. An unbacked CREDIT is
  // the fake-alert shape, which is why this is the one card that pushes.
  for (const t of rows) {
    if (!t.notOnStatement || t.type !== 'income') continue;
    input.not_on_statement.push({
      id: String(t._id), txnId: String(t._id), name: cardName(t, nameRules),
      amount: Math.abs(t.amount), bank: t.bank || 'bank', meta: cardMeta(t),
    });
  }

  // ── Credits that change what the app says someone can spend: a loan is not income,
  // and an allowance that repeats IS income and turns safe-to-spend on (B4).
  const credits = rows.filter((t) => t.type === 'income');
  for (const t of credits) {
    const verdict = behaviourMatrix.classify(
      { direction: 'credit', amountKobo: Math.round(Math.abs(t.amount) * 100), description: t.description, counterpartyClean: cardName(t, nameRules), category: t.category },
      { userName: holderName },
    );
    if (verdict.ask && verdict.ask.type === 'loan') {
      input.loan.push({ id: String(t._id), txnId: String(t._id), name: cardName(t, nameRules), amount: Math.abs(t.amount), meta: cardMeta(t) });
    }
  }
  // Income is asked once, about the sender, not once per payment: a repeating credit
  // from one name across two or more months, and only while no income is set.
  if (!(user.monthlyIncome > 0)) {
    const bySender = new Map();
    for (const t of credits) {
      const key = deriveCategoryKey(t.description) || cardName(t, nameRules).toLowerCase();
      if (!key) continue;
      const g = bySender.get(key) || { key, rows: [], months: new Set() };
      g.rows.push(t);
      g.months.add(new Date(t.date).toISOString().slice(0, 7));
      bySender.set(key, g);
    }
    const best = [...bySender.values()].filter((g) => g.months.size >= 2)
      .sort((a, b) => Math.abs(b.rows[0].amount) - Math.abs(a.rows[0].amount))[0];
    if (best) {
      input.income.push({
        id: best.key, name: cardName(best.rows[0], nameRules), amount: Math.abs(best.rows[0].amount),
        months: best.months.size, meta: cardMeta(best.rows[0]), txnIds: best.rows.map((r) => String(r._id)),
      });
    }
  }

  // ── Ajo: the same amount sent to the same person twice. Savings, not spending, and
  // the single most common thing a Nigerian budgeting app files wrongly - but only
  // ever a PERSON, requiring a POSITIVE person match, never just the absence of a
  // business match. Phone check P6/finding 1, 8 Nov 2026: "You've sent CHOWDECK
  // 5,000 twice" (a catalogue business) and later "EKO Pharmacy"/"Groovemall"-style
  // uncatalogued businesses both fired this card, because cleanName used to default
  // anything extractCounterparty found straight to 'person' when no catalogue entry
  // claimed it. cleanName now runs a business-keyword/name-shape heuristic before
  // ever returning 'person' (lib/cleanName.js), so this `=== 'person'` check is a
  // real positive match, not the absence of a business one.
  const byPerson = new Map();
  for (const t of rows) {
    if (t.type !== 'expense') continue;
    const cp = extractCounterparty(t.description);
    if (!cp || !cp.name) continue;
    if (cleanName({ raw: t.description, type: 'expense' }).counterpartyType !== 'person') continue;
    const k = `${contactKey(cp)}|${Math.abs(t.amount)}`;
    if (!byPerson.has(k)) byPerson.set(k, { name: cp.name, contactKey: contactKey(cp), amount: Math.abs(t.amount), rows: [] });
    byPerson.get(k).rows.push(t);
  }
  for (const g of byPerson.values()) {
    if (g.rows.length < 2) continue;
    input.ajo.push({ id: `${g.contactKey}:${g.amount}`, name: g.name, amount: g.amount, meta: cardMeta(g.rows[0]), txnIds: g.rows.map((r) => String(r._id)), contactKey: g.contactKey });
  }

  // ── Duplicates: "Is this the same as ...?" (brief 4.3 priority 2).
  // Phone check P3, 8 Nov 2026: "identical amount, name and time" was still asked
  // about - the opposite of guess-first. A pair the dedupe score already calls
  // 'duplicate' is merged silently, exactly as the 3 Nov field note resolves a
  // self-transfer: undoable from detail's "Not the same", never asked. Only a
  // genuinely ambiguous ('probable') pair still becomes a card.
  const { merge: certainDupes, ask: askDupes } = splitDuplicates(dupes);
  for (const { a, b } of certainDupes) {
    mergeDuplicateTxns(userId, a._id, b._id, 'same_as_certain').catch((e) => console.error('[same-as/auto-merge]', e.message));
  }
  for (const { a, b } of askDupes) {
    input.same_as.push({
      id: pairKeyOf(a._id, b._id), firstId: String(a._id), secondId: String(b._id),
      title: cardName(b, nameRules), name: cardName(b, nameRules), amount: Math.abs(a.amount), direction: a.type,
      time: new Date(a.date).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' }),
      meta: cardMeta(b),
    });
  }

  // ── Cash: one card for the period's unlogged withdrawals, with the tiles it offers.
  const cashRow = cashRows[0];
  if (cashRow && cashRow.total > 0) {
    input.cash.push({
      id: 'cash', amount: Math.round(cashRow.total), count: cashRow.count,
      txnIds: (cashRow.ids || []).map(String), period: range.label,
      meta: range.label, tiles: CASH_TILES,
    });
  }

  // ── Recurring charges. A known brand is a subscription question; anything else is
  // a regular payment (rent, school fees, a monthly transfer home), which is a
  // different question with a different answer (13.3).
  for (const d of detected) {
    const item = { id: d.key, detectionKey: d.key, name: d.name, amount: d.cost, months: d.occurrences, lastSeen: d.lastSeen, meta: `About ${d.occurrences} months` };
    if (brandFor(d.name)) input.subscription.push(item);
    else input.regular_payment.push(item);
  }

  // ── Who is this? Asked once per person, and it is what turns a wall of "Transfer"
  // rows into Family, Friends and Work.
  for (const c of contacts) {
    input.who_is_this.push({ id: c.key, contactKey: c.key, name: c.name || 'This person', amount: c.sentCount > 1 ? null : c.sentTotal, meta: c.sentCount > 1 ? `${c.sentCount} transfers` : '' });
  }

  // ── Which account? One answer files every future alert from the same sender.
  const accountAnswers = accounts.map((a) => ({ id: String(a._id), label: a.label || a.bankName || a.bankCode }));
  for (const s of senders) {
    const guess = s._id === UNKNOWN_SENDER ? null : guessBank(s._id);
    const ordered = guess ? [...accountAnswers].sort((x, y) => (y.label === guess.name ? 1 : 0) - (x.label === guess.name ? 1 : 0)) : accountAnswers;
    input.which_account.push({
      id: s._id, senderKey: s._id,
      label: s._id === UNKNOWN_SENDER ? 'Alerts with no sender name' : s._id,
      count: s.count, sample: (s.sample || '').slice(0, 200),
      accounts: ordered, guessed: !!guess, meta: `${s.count} alert${s.count === 1 ? '' : 's'}`,
    });
  }

  // A question is asked once. Everything already answered is dropped here, by card
  // key, so no producer above needs its own "asked" flag.
  for (const kind of Object.keys(input)) {
    input[kind] = input[kind].filter((it) => {
      const key = `${kind}:${it.merchantKey || it.detectionKey || it.contactKey || it.senderKey || it.id}`;
      return !answeredKeys.has(key);
    });
  }
  return input;
}

// The category tiles the cash card offers, with the amount field each one takes.
// Everyday cash, in the order a withdrawal usually goes.
const CASH_TILES = ['Food', 'Transport', 'Groceries', 'Airtime & Data', 'Family & Friends', 'Other'];

// Build the queue: the input above, the user's skips, and the module's own rules.
async function actionCardQueue(user, { kinds = null } = {}) {
  const [input, skipRows] = await Promise.all([
    actionCardInput(user),
    ActionSkip.find({ userId: user._id }, { cardKey: 1, at: 1 }).lean(),
  ]);
  const skips = Object.fromEntries(skipRows.map((r) => [r.cardKey, r.at]));
  const built = actionCards.build(input, { skips, kinds });
  // Rule 1 and rule 6: anything the module decided not to ask about is filed as its
  // best guess and MARKED, so a guess is never passed off as the user's answer. Done
  // here rather than on the next write, because the row has to read "Guessed" the
  // moment it stops being a question.
  if (built.autoResolve.length) applyGuesses(user._id, built.autoResolve).catch((e) => console.error('[action-cards/guess]', e.message));
  return built;
}

// File the guesses: set the category only where the user has not chosen one, and mark
// the row as guessed. Never touches a row the user has answered or edited.
async function applyGuesses(userId, resolutions) {
  const ops = [];
  for (const r of resolutions) {
    if (!r.category) continue;
    for (const id of r.txnIds || []) {
      ops.push({
        updateOne: {
          filter: { _id: id, userId, category: { $in: ['', 'Other', 'Other Income'] } },
          update: { $set: { category: r.category, categoryGuessed: true } },
        },
      });
    }
  }
  if (ops.length) await Transaction.bulkWrite(ops, { ordered: false });
}

// Home asks for these counts on every open, and building the queue runs the linker
// over six months of rows. A short per-user memo keeps repeated opens cheap; the
// Action Center screen itself always builds a fresh queue, and any answer clears the
// memo, so Home is never more than a few seconds behind the screen.
const cardMemo = new Map();
const CARD_MEMO_MS = 20000;
async function actionCardQueueCached(user) {
  const key = String(user._id);
  const hit = cardMemo.get(key);
  if (hit && Date.now() - hit.at < CARD_MEMO_MS) return hit.built;
  const built = await actionCardQueue(user);
  if (cardMemo.size > 2000) cardMemo.clear();
  cardMemo.set(key, { at: Date.now(), built });
  return built;
}

// The queue. `?kinds=category,grouped_category` is how Money's "N need a category
// [Sort them]" opens it filtered (brief 4.1).
app.get('/api/action-center/cards', auth, async (req, res) => {
  try {
    const kinds = String(req.query.kinds || '').split(',').map((k) => k.trim()).filter(Boolean);
    // ?summary=1 is the badge: the counts without the cards. It reads the same memo
    // Home does, so a badge and a Home line are never two different numbers.
    if (req.query.summary === '1') {
      const built = await actionCardQueueCached(req.user);
      const b = built.counts.byPriority;
      return res.json({
        counts: built.counts,
        // Priority 4 never shows a badge (brief 4.5): "Who is Ada?" is not something
        // to put a number on a navigation item for.
        total: b[1] + b[2] + b[3],
        badge: actionCards.interruptions(built.counts).badge,
      });
    }
    const { cards, counts, segments } = await actionCardQueue(req.user, { kinds: kinds.length ? kinds : null });
    const heldAlerts = await PendingAlert.countDocuments({ userId: req.user._id });
    res.json({
      cards, counts, segments,
      // Not part of the queue, and not a card: the count is here only so the end of
      // the queue can offer the way in to them.
      heldAlerts,
      period: monthRange().label,
      home: actionCards.homeLine(counts, monthRange().label),
      interruptions: actionCards.interruptions(counts),
    });
  } catch (e) { console.error('[action-center/cards]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// One answer. The card carries what it acts on, so this route only has to do what the
// answer means and record that the question is settled.
//   { key, kind, answerId, applyRule, category, amounts }
app.post('/api/action-center/answer', auth, async (req, res) => {
  try {
    const { key = '', kind = '', answerId = '', applyRule = false, category = '', amounts = null, targets = {} } = req.body || {};
    if (!key || !kind || !answerId) return res.status(400).json({ message: 'Missing the answer.' });
    if (!actionCards.KINDS.includes(kind)) return res.status(400).json({ message: 'Unknown question.' });

    const userId = req.user._id;
    const own = async (ids) => {
      const list = (Array.isArray(ids) ? ids : []).filter((id) => mongoose.isValidObjectId(id));
      if (!list.length) return [];
      const rows = await Transaction.find({ _id: { $in: list }, userId }, { _id: 1, description: 1, category: 1 }).lean();
      return rows;
    };
    const txnIds = Array.isArray(targets.txnIds) ? targets.txnIds : [];
    let rule = null;

    switch (kind) {
      case 'category':
      case 'grouped_category':
      case 'apple_service': {
        // "Something else" is not an answer, it is a request for the picker, so the
        // client sends the chosen category back with it.
        const chosen = answerId.startsWith('cat:') ? answerId.slice(4) : (answerId === 'other' ? String(category || '') : APPLE_CATEGORY[answerId] || String(category || ''));
        if (!chosen) return res.status(400).json({ message: 'Pick a category.' });
        const rows = await own(txnIds);
        if (!rows.length) return res.status(404).json({ message: 'Already handled.' });
        await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { category: chosen, categoryGuessed: false, reviewedAt: new Date() } });
        await logCorrection(userId, 'category', { description: rows[0].description, from: rows[0].category, to: chosen });
        // Rule 4: the second same answer for a name makes the rule, and the user is
        // told, not asked. A ticked box on the card makes it on the first answer.
        rule = await tallyAnswer(userId, targets.merchantKey || deriveCategoryKey(rows[0].description), `cat:${chosen}`, { force: !!applyRule });
        if (rule) await learnCategories(userId, rows.map((r) => ({ description: r.description, category: chosen })));
        break;
      }
      case 'not_on_statement': {
        const rows = await own(txnIds);
        if (!rows.length) return res.status(404).json({ message: 'Already handled.' });
        if (answerId === 'arrived') {
          // Confirmed real: stop flagging it, the statement will likely catch up later.
          await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { notOnStatement: false, reviewedAt: new Date() } });
        } else if (answerId === 'remove') {
          // The alert never really arrived, so it must not count as money moved.
          // 'failed' is the one existing type lib/periodView's COUNTED_TYPES already
          // excludes - the same thing it already means for the bank's own declined
          // transactions, and it keeps the row (and its history) instead of deleting it.
          await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { type: 'failed', notOnStatement: false, reviewedAt: new Date() } });
        }
        // 'unsure': keeps it flagged - nothing was actually resolved, so the
        // transaction is left exactly as it was (notOnStatement stays true).
        break;
      }
      case 'refund_match': {
        const refundId = txnIds[0];
        if (!mongoose.isValidObjectId(refundId)) return res.status(404).json({ message: 'Already handled.' });
        if (answerId.startsWith('txn:')) {
          const purchaseId = answerId.slice(4);
          const [refund, purchase] = await Promise.all([
            Transaction.findOne({ _id: refundId, userId }).select('_id').lean(),
            Transaction.findOne({ _id: purchaseId, userId }).select('_id description').lean(),
          ]);
          if (!refund || !purchase) return res.status(404).json({ message: 'Already handled.' });
          // The refund rule txnLinks.js already defines (effectOfLink('refund', ...)):
          // the credit side becomes a reversal, out of the totals; the purchase side
          // is untouched, so its own category still carries the original spend. Reuse
          // it rather than building a second "mark this as a refund" mechanism.
          const applied = await applyLink(userId, {
            kind: 'refund', fromId: String(refund._id), toId: String(purchase._id),
            createdBy: 'user', rule: 'refund_confirmed_by_user',
            reason: 'you told us these belong together',
          });
          if (applied) {
            logCorrection(userId, 'refund', {
              description: purchase.description || '', from: 'unlinked', to: 'refund', madeBy: 'user', undoOf: '',
            });
          }
        }
        // 'neither': no purchase matches - leave the credit as ordinary income.
        break;
      }
      case 'own_move': {
        const rows = await own(txnIds);
        if (!rows.length) return res.status(404).json({ message: 'Already handled.' });
        if (answerId === 'mine') {
          // An own move is neither income nor spending: that is the whole point of
          // giving it its own type rather than a category.
          await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { type: 'internal_transfer', reviewedAt: new Date() } });
          rule = await tallyAnswer(userId, targets.merchantKey || deriveCategoryKey(rows[0].description), 'own_move:mine', { force: !!applyRule });
        } else {
          await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { reviewedAt: new Date() } });
        }
        break;
      }
      case 'same_as': {
        const [first, second] = txnIds;
        if (answerId === 'same') {
          // Brief 3.6: the merge has to be undoable, and deleting the copy outright
          // (which is what this did) made that impossible, whatever the old comment
          // claimed. The copy's evidence moves onto the transaction that is kept, so
          // "Not the same" on detail can split it back out.
          await mergeDuplicateTxns(userId, first, second, 'same_as_confirmed_by_user');
        } else if (first && second) {
          await KeptPair.updateOne({ userId, pairKey: pairKeyOf(first, second) }, { $setOnInsert: { userId, pairKey: pairKeyOf(first, second) } }, { upsert: true });
        }
        break;
      }
      case 'income': {
        if (answerId === 'yes') {
          const rows = await own(txnIds);
          const amount = Math.abs(Number(req.body.amount) || 0);
          if (amount > 0) await User.updateOne({ _id: userId }, { $set: { monthlyIncome: amount } });
          if (rows.length) await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { category: 'Salary', categoryGuessed: false } });
        }
        break;
      }
      case 'loan': {
        const rows = await own(txnIds);
        if (answerId === 'loan' && rows.length) {
          // Borrowed money is not income. 'loan_in' is counted in neither total.
          await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { type: 'loan_in', reviewedAt: new Date() } });
        } else if (rows.length) {
          await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { reviewedAt: new Date() } });
        }
        break;
      }
      case 'ajo': {
        const rows = await own(txnIds);
        if (answerId === 'ajo' && rows.length) {
          await Transaction.updateMany({ _id: { $in: rows.map((r) => r._id) }, userId }, { $set: { category: 'Savings', categoryGuessed: false } });
          if (targets.contactKey) await Contact.updateOne({ userId, key: targets.contactKey }, { $set: { category: 'Savings' } });
          rule = { made: true, label: 'ajo' };
        }
        break;
      }
      case 'who_is_this': {
        if (answerId === 'skip') break;
        const map = { family: 'family', friend: 'friend', work: 'business' };
        if (targets.contactKey && map[answerId]) await Contact.updateOne({ userId, key: targets.contactKey }, { $set: { relationship: map[answerId] } });
        break;
      }
      case 'subscription':
      case 'regular_payment': {
        if (answerId === 'yes') {
          await Subscription.updateOne(
            { userId, sourceKey: targets.detectionKey || subscriptionKey(targets.name || '') },
            { $setOnInsert: { userId, name: targets.name || 'Subscription', cost: Math.abs(Number(targets.amount) || 0), frequency: 'monthly', category: kind === 'subscription' ? 'Subscriptions' : 'Housing', lastCharge: targets.lastSeen || null, sourceKey: targets.detectionKey || subscriptionKey(targets.name || ''), isRegularPayment: kind === 'regular_payment' } },
            { upsert: true },
          );
        } else if (targets.detectionKey) {
          await DismissedDetection.updateOne({ userId, key: targets.detectionKey }, { $setOnInsert: { userId, key: targets.detectionKey, name: targets.name || '' } }, { upsert: true });
        }
        break;
      }
      case 'which_account': {
        if (answerId.startsWith('account:')) {
          const account = await UserAccount.findOne({ _id: answerId.slice(8), userId }, { bankCode: 1, bankName: 1 }).lean();
          if (!account) return res.status(404).json({ message: 'Account not found.' });
          await SenderTag.updateOne({ userId, senderKey: targets.senderKey }, { $set: { bankCode: account.bankCode, bankName: account.bankName } }, { upsert: true });
          // The answer applies to every alert that sender has ever sent (rule 4).
          await Transaction.updateMany({ userId, senderKey: targets.senderKey }, { $set: { bank: account.bankName || '', bankCode: account.bankCode, senderKey: '' } });
          rule = { made: true, label: targets.senderKey };
        } else if (answerId === 'cash') {
          await Transaction.updateMany({ userId, senderKey: targets.senderKey }, { $set: { paymentMethod: 'cash', senderKey: '' } });
        }
        break;
      }
      case 'cash': {
        // The one card that is not a single tap: a withdrawal usually became three or
        // four different things, so the answer is a set of category/amount pairs, and
        // "Leave the rest" is a complete answer.
        const parts = Array.isArray(amounts) ? amounts.filter((a) => a && a.category && Number(a.amount) > 0) : [];
        if (answerId === 'save' && parts.length) {
          const parent = (await Transaction.findOne({ _id: txnIds[0], userId }, { date: 1 }).lean()) || null;
          if (!parent) return res.status(404).json({ message: 'Already handled.' });
          // The spending is dated to the withdrawal, not to the moment the user
          // answered: the money left the account that day, and dating it today would
          // move spending into the wrong month every time someone logs late.
          const docs = parts.map((p) => ({
            userId, date: parent.date, description: `Cash: ${p.category}`, amount: -Math.abs(Number(p.amount)),
            category: p.category, type: 'expense', source: 'manual', paymentMethod: 'cash', cashParentId: String(parent._id),
          }));
          await Transaction.insertMany(docs);
        }
        // Either answer stops the app asking about these withdrawals again.
        if (txnIds.length) await Transaction.updateMany({ _id: { $in: txnIds }, userId }, { $set: { cashAllocated: true } });
        break;
      }
      default:
        // sources_disagree and goal have no producer yet (they need the Observation
        // model's conflict path and savings-pocket detection respectively), so an
        // answer to either can only arrive from a client built against a future
        // server. Record it rather than failing, so nothing is lost.
        break;
    }

    await ActionAnswer.updateOne({ userId, cardKey: key }, { $set: { kind, answerId, at: new Date() } }, { upsert: true });
    await awardXp(userId, 'card_sorted', xp.keys.card(key));
    await ActionSkip.deleteOne({ userId, cardKey: key });
    actionMemo.delete(String(userId));
    cardMemo.delete(String(userId));
    res.json({ ok: true, rule: rule || null });
  } catch (e) { console.error('[action-center/answer]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Which Apple service maps to which category. "An app" is a one-off purchase, not a
// subscription, which is the distinction the card exists to make.
const APPLE_CATEGORY = { icloud: 'Subscriptions', music: 'Subscriptions', app: 'Shopping' };

/**
 * Count an answer and make the rule on the second one (rule 4).
 * Returns { made, label } when a rule now exists, else null, so the client can show
 * "Done. We'll do this every time. Change".
 */
async function tallyAnswer(userId, subject, answer, { force = false } = {}) {
  if (!subject) return null;
  const row = await AnswerTally.findOneAndUpdate(
    { userId, subject, answer },
    { $inc: { count: 1 } },
    { upsert: true, new: true },
  );
  if (force || row.count >= 2) return { made: true, label: subject, count: row.count };
  return null;
}

// Alerts the parser could not read. They are deliberately NOT cards: we do not know
// the amount or even whether money moved, so there is no one-tap question to ask
// (research section 14 names raw editable fields inside the Action Center as a rule
// break). They cannot be dropped either - one of them may be a real transaction - so
// they have their own screen, reached from the end of the queue.
app.get('/api/pending-alerts', auth, async (req, res) => {
  try {
    const rows = await PendingAlert.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
    res.json({
      total: rows.length,
      items: rows.map((p) => ({ id: String(p._id), source: p.source, raw: (p.raw || '').slice(0, 400), parsed: p.parsed || {}, createdAt: p.createdAt })),
    });
  } catch (e) { console.error('[pending-alerts]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// "Skip for now". The card drops to the back of the queue; a category question that
// stays skipped for 14 days resolves to its best guess and leaves (rule 6). Skipping
// is never punished and never counted against the user.
app.post('/api/action-center/skip', auth, async (req, res) => {
  try {
    const key = String(req.body?.key || '');
    if (!key) return res.status(400).json({ message: 'Missing the card.' });
    await ActionSkip.updateOne({ userId: req.user._id, cardKey: key }, { $set: { at: new Date() } }, { upsert: true });
    cardMemo.delete(String(req.user._id));
    res.json({ ok: true });
  } catch (e) { console.error('[action-center/skip]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Undo (brief 4.4: every answer shows "Saved. Undo" for 10 seconds). Reopening the
// question is what undo means here: the row's own change is reversed by the client
// calling this and then answering differently, or from Transaction detail.
app.post('/api/action-center/reopen', auth, async (req, res) => {
  try {
    const key = String(req.body?.key || '');
    if (!key) return res.status(400).json({ message: 'Missing the card.' });
    const gone = await ActionAnswer.findOneAndDelete({ userId: req.user._id, cardKey: key });
    if (gone && gone.answerId) {
      // The tally must not remember an answer that was taken back, or two undone
      // taps would quietly make a rule.
      await AnswerTally.updateOne({ userId: req.user._id, subject: key.split(':').slice(1).join(':'), answer: gone.answerId }, { $inc: { count: -1 } });
    }
    actionMemo.delete(String(req.user._id));
    cardMemo.delete(String(req.user._id));
    res.json({ ok: true });
  } catch (e) { console.error('[action-center/reopen]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// ─── Background capture ─────────────────────────────────────────────────────────
// Android bank-app notifications, iPhone Shortcuts on bank SMS, and the quiet share
// target post here from the phone without opening the app. They authenticate with
// the user's capture key (x-capture-key), not a login session. Alerts go through the
// same deterministic parser and duplicate check as everything else; low-confidence
// rows are saved with parseConfidence 'low' so they surface for review.
const captureLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `cap:${String(req.headers['x-capture-key'] || '').slice(0, 64) || rateLimit.ipKeyGenerator(req.ip)}`,
  message: { message: 'Too many captures at once. They will be retried.' },
});

const captureUser = async (req) => {
  const key = String(req.headers['x-capture-key'] || req.body?.key || '');
  if (!capture.looksLikeCaptureKey(key)) return null;
  return User.findOne({ captureKeyHash: capture.hashCaptureKey(key), isActive: { $ne: false } })
    .select('_id name captureCount captureLastAt');
};

// Create (or replace) the signed-in user's capture key. The key is returned once;
// replacing it disconnects every phone or Shortcut that used the old one.
app.post('/api/capture/key', auth, async (req, res) => {
  try {
    const key = capture.newCaptureKey();
    req.user.captureKeyHash = capture.hashCaptureKey(key);
    await req.user.save();
    recordConsent(req.user._id, 'notification_access', 'granted', { source: clientOf(req) || 'android' });
    await awardXp(req.user._id, 'tracking_on', xp.keys.tracking());
    res.json({ key, endpoint: `${process.env.PUBLIC_API_URL || 'https://financial-app-w2ai.onrender.com'}/api/ingest/capture` });
  } catch (e) { console.error('[capture/key]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.get('/api/capture/status', auth, async (req, res) => {
  res.json({ connected: !!req.user.captureKeyHash, lastAt: req.user.captureLastAt || null, count: req.user.captureCount || 0 });
});

// Automatic tracking screen: when each source last delivered, banks seen on texts,
// per-app alert counts for the last 30 days, and how many statements are imported.
app.get('/api/tracking/summary', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const u = await User.findById(userId).select('+captureAppLog captureLastAt captureKeyHash inboundEmailLastAt inboundEmailCount');
    const [lastSms, smsBanks, statements] = await Promise.all([
      Transaction.findOne({ userId, source: 'sms' }).sort({ importedAt: -1, createdAt: -1 }).select('importedAt createdAt').lean(),
      Transaction.distinct('bank', { userId, source: 'sms', bank: { $ne: '' } }),
      Transaction.distinct('importBatch', { userId, source: 'import', importBatch: { $ne: '' } }),
    ]);
    res.json({
      sms: { lastAt: lastSms ? (lastSms.importedAt || lastSms.createdAt) : null, banks: smsBanks.slice(0, 4) },
      notifications: { connected: !!u.captureKeyHash, lastAt: u.captureLastAt || null, apps: trackingSummary.appCounts(u.captureAppLog || []) },
      email: { receiving: !!u.inboundEmailLastAt, lastAt: u.inboundEmailLastAt || null, count: u.inboundEmailCount || 0 },
      statements: { count: statements.length },
    });
  } catch (e) { console.error('[tracking/summary]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Turning a source off can also remove what it already added (the user's choice).
app.delete('/api/tracking/source/:source', auth, async (req, res) => {
  try {
    const source = req.params.source;
    if (!['notification', 'sms', 'email'].includes(source)) return res.status(400).json({ message: 'Unknown source' });
    const r = await Transaction.deleteMany({ userId: req.user._id, source });
    res.json({ deleted: r.deletedCount || 0 });
  } catch (e) { console.error('[tracking/source]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.delete('/api/capture/key', auth, async (req, res) => {
  try {
    req.user.captureKeyHash = undefined;
    await req.user.save();
    recordConsent(req.user._id, 'notification_access', 'revoked', { source: clientOf(req) || 'android' });
    res.json({ connected: false });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Parse a captured alert text and save it. Returns { saved, duplicate, ignored }.
async function ingestCapturedText(user, { text, sender = '', source, day }) {
  if (await isIgnoredByUser(user._id, text)) return { saved: false, ignored: true, reason: 'yours' };
  const parsed = parseOneAlert(text, source, sender, user.name || '');
  if (!parsed) return { saved: false, ignored: true };
  if (day && parsed.dateFromText === false) parsed.date = day;
  // Not sure it's a transaction, or of its amount or direction: it waits in the
  // review stack and never goes straight into the ledger.
  if (isUnsure(parsed)) { await holdForReview(user._id, parsed, text, source, 'unclear'); return { saved: false, pending: true }; }
  const created = await ingestAlert(user, parsed, source);
  if (created) {
    user.captureCount = (user.captureCount || 0) + 1;
    try { await reconcileTransfers(user._id); } catch { /* non-fatal */ }
    if (parsed.confidence !== 'high') {
      await createNotification(user._id, {
        type: 'info', title: 'Check a captured transaction',
        message: `We saved ${naira(parsed.amount)} (${parsed.description.slice(0, 40)}) but weren't sure about it. Give it a quick look.`,
        link: '/actions', section: 'todo',
      }).catch(() => {});
    }
  }
  return { saved: !!created, duplicate: !created, amount: parsed.amount, type: parsed.type, description: parsed.description };
}

// Text capture: { source: 'notification' | 'sms', title?, text, bigText?, app?, sender?, postedAt? }
app.post('/api/ingest/capture', captureLimiter, async (req, res) => {
  try {
    const user = await captureUser(req);
    if (!user) return res.status(401).json({ message: 'Unknown capture key. Reconnect from the app.' });
    const b = req.body || {};
    // 'share' is a screenshot the phone read itself (text only; the picture never leaves the phone).
    const source = b.source === 'notification' ? 'notification' : b.source === 'share' ? 'share' : 'sms';
    const text = capture.captureText({ title: b.title, text: b.text, bigText: b.bigText });
    if (!text.trim()) return res.status(400).json({ message: 'Nothing to read.' });
    // The bank app's name helps resolve the bank when the alert text doesn't say it.
    const sender = String(b.sender || capture.bankForApp(b.app) || '').slice(0, 60);
    const result = await ingestCapturedText(user, { text, sender, source, day: capture.captureDay(b.postedAt) });
    user.captureLastAt = new Date();
    await user.save();
    // Remember which app a real money alert came from (per-app counts on Automatic tracking).
    if (b.app && !result.ignored) {
      const row = await User.findById(user._id).select('+captureAppLog');
      if (row) { row.captureAppLog = trackingSummary.pushAlert(row.captureAppLog || [], b.app); await row.save(); }
    }
    res.json({ ok: true, ...result });
  } catch (e) { console.error('[ingest/capture]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Read the text out of an image (a receipt screenshot) with the vision model. The
// model only transcribes; amounts and direction still come from the deterministic
// parser reading that text.
async function transcribeImage(buffer, mime) {
  const cfg = llmConfig();
  if (!cfg) return '';
  const r = await fetch(`${cfg.baseURL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0,
      messages: [{ role: 'user', content: [
        { type: 'text', text: 'Transcribe every piece of text in this image exactly as written, line by line. Output only the text, nothing else.' },
        { type: 'image_url', image_url: { url: `data:${mime};base64,${buffer.toString('base64')}` } },
      ] }],
    }),
  });
  if (!r.ok) throw new Error(`vision ${r.status}`);
  const j = await r.json();
  return String(j.choices?.[0]?.message?.content || '').slice(0, capture.MAX_CAPTURE_CHARS);
}

const captureUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype === 'application/pdf' || /^image\/(png|jpe?g|webp)$/.test(file.mimetype)),
});

// File capture from the quiet share target: a PDF receipt or a receipt screenshot.
app.post('/api/ingest/capture-file', captureLimiter, (req, res, next) => {
  captureUpload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'File too large (8 MB max).' : 'Unsupported file.' });
    next();
  });
}, async (req, res) => {
  try {
    const user = await captureUser(req);
    if (!user) return res.status(401).json({ message: 'Unknown capture key. Reconnect from the app.' });
    if (!req.file) return res.status(400).json({ message: 'Send a PDF receipt or a screenshot.' });
    let text = '';
    if (req.file.mimetype === 'application/pdf') {
      try { text = await extractPdfText(req.file.buffer); }
      catch (e) { if (isPdfPasswordError(e)) return res.status(422).json({ message: 'That PDF is password protected. Upload it from the app instead.' }); throw e; }
    } else {
      text = await transcribeImage(req.file.buffer, req.file.mimetype);
      if (!text) return res.status(422).json({ message: 'Screenshots are read on your phone. Update Automonie to the latest version and share it again, or paste the alert text.' });
    }
    // A long PDF is a statement, not a receipt: point the user at statement upload.
    if (text.length > capture.MAX_CAPTURE_CHARS) return res.status(422).json({ message: 'This looks like a full statement. Upload it from Import instead.' });
    const result = await ingestCapturedText(user, { text, source: 'share', day: capture.captureDay(Date.now()) });
    user.captureLastAt = new Date();
    await user.save();
    res.json({ ok: true, ...result });
  } catch (e) { console.error('[ingest/capture-file]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Import selected transactions
app.post('/api/import-transactions', auth, async (req, res) => {
  try {
    const { transactions, bank } = req.body;
    if (!Array.isArray(transactions) || transactions.length === 0) return res.status(400).json({ message: 'No transactions to import' });
    // The channel (statement upload, or alerts scanned / pasted) is metadata; older
    // apps send it as the bank ("SMS"), which must never become a bank name.
    const channel = channelFor({ channel: req.body.channel, source: 'import', bank });
    // The balances the preview step read off the statement, so the balance gate
    // (brief 3.5, step 1) can run here too rather than only in the preview. A client
    // that sends neither is not failed: the gate says plainly it could not check.
    const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
    const opening = num(req.body.openingBalance);
    const closing = num(req.body.closingBalance);
    // Which of the user's accounts this file covers, when the preview resolved it.
    const batchBankCode = (req.body.bankCode || '').toString().toLowerCase().slice(0, 24);
    const batchAccountMask = (req.body.accountMask || '').toString().replace(/\D/g, '').slice(0, 4);
    let valid = transactions.filter(t => t.date && t.amount && t.description && t.type);
    if (valid.length === 0) return res.status(400).json({ message: 'All transactions are missing required fields' });
    // Alert rows carry their text: anything that isn't a transaction (OTP, promo,
    // failed payment...) is skipped, and fees are filed as Bank Charges.
    let notTransactions = 0, fees = 0;
    valid = valid.filter((t) => {
      const raw = t._parse?.rawText || t.raw || '';
      if (!raw) return true;
      const c = classifyAlert(raw, { description: t.description });
      if (c.kind === 'ignore') { notTransactions++; return false; }
      if (c.kind === 'fee') { t.category = 'Bank Charges'; t.type = 'expense'; t.isFee = true; fees++; }
      return true;
    });
    if (valid.length === 0) return res.json({ message: `Nothing to import: ${notTransactions} message(s) weren't transactions.`, count: 0, skipped: 0, notTransactions, fees: 0 });
    // Each upload becomes one deletable group (importBatch), tagged with its bank.
    const importBatch = new mongoose.Types.ObjectId().toString();
    const importedAt = new Date();
    const bankLabel = cleanBank(bank);

    // De-duplicate in two layers:
    //  1) intra-batch exact (day + |amount| + description): repeated rows in a
    //     single scan collapse, as before.
    //  2) cross-source fuzzy vs everything already saved in the ±1 day window (ANY
    //     source, so a manual entry or a prior statement/SMS import is caught)
    //     drop only near-certain duplicates (matchScore >= 85, amount exact +
    //     direction mandatory). Ambiguous rows are kept, so a real transaction is
    //     never deleted. This is what makes SMS + statement + Mono not triple-count.
    //
    // Round 6, brief 3.5 changes what layer 2 does. It used to DROP a row that
    // matched something already saved, which kept the count right and threw the
    // evidence away: the statement's own record of a transaction we had only ever
    // seen by SMS was lost, and nothing said why the row had vanished. Now a
    // matched row is RECONCILED, as another source on the transaction it matched,
    // with the ladder step and rule that joined them recorded so the user can see
    // it on Transaction detail and undo it. Only genuinely new rows are inserted.
    const keyOf = (d, amt, desc) => `${new Date(d).toISOString().slice(0, 10)}|${Math.round(Math.abs(amt))}|${(desc || '').trim().toLowerCase()}`;
    const times = valid.map(t => +new Date(t.date)).filter(n => !isNaN(n));
    // Intra-batch exact repeats collapse first, exactly as before.
    const seen = new Set();
    const oncePerBatch = [];
    for (const t of valid) {
      const k = keyOf(t.date, t.amount, t.description);
      if (seen.has(k)) continue;
      seen.add(k); oncePerBatch.push(t);
    }

    let existingRows = [];
    if (times.length) {
      const gte = new Date(Math.min(...times) - 86400000);
      const lte = new Date(Math.max(...times) + 86400000);
      existingRows = await Transaction.find({ userId: req.user._id, date: { $gte: gte, $lte: lte } })
        .select('date amount description type bank bankCode accountMask source channel reference bankReference category').lean();
    }
    // The hybrid parser has already produced the rows and the balances; this only
    // decides what matches what, and it asks the merge ladder, not a second opinion.
    const recon = statementRecon.reconcileStatement({
      parsed: { transactions: oncePerBatch, openingBalance: opening, closingBalance: closing },
      existing: existingRows,
      bank: bankLabel, bankCode: batchBankCode, accountMask: batchAccountMask,
      importedAt,
    });
    // A file that does not add up is not imported at all: the gap is named and the
    // user is offered another file (brief 3.5, step 1). Rows we know to be wrong are
    // worse than no rows.
    if (recon.rejected) {
      try { await ReconLog.create({ userId: req.user._id, bank: bankLabel, source: channel || 'statement', checked: true, ok: false, difference: recon.gate.reconcile.difference, rows: oncePerBatch.length }); } catch { /* logging only */ }
      return res.status(422).json({
        message: recon.gate.detail, count: 0, skipped: 0, rejected: true,
        action: recon.gate.action || 'Try another file',
        reconcile: recon.gate.reconcile,
      });
    }

    // Attach each matched row to the transaction it matched, as another source.
    let reconciled = 0;
    for (const m of recon.matched) {
      if (m.dropped) continue;                                   // the same row twice in one file
      try {
        const obs = statementRecon.rowObservation(Object.assign({}, m.row, { _rowIndex: 0 }), { bank: bankLabel, bankCode: batchBankCode, accountMask: batchAccountMask, importedAt });
        const added = await Transaction.updateOne(
          { _id: m.transactionId, userId: req.user._id, 'mergedFrom.rawHash': { $ne: obs.rawHash || '__none__' } },
          { $push: { mergedFrom: {
            source: 'statement', amountKobo: obs.amountKobo, direction: obs.direction,
            eventTime: new Date(obs.eventTime), balanceAfterKobo: obs.balanceAfterKobo,
            reference: obs.reference || '', counterpartyRaw: obs.counterpartyRaw || '',
            rawHash: obs.rawHash || '', step: m.step, rule: m.rule, createdBy: 'rule',
            addedAt: importedAt,
          } } },
        );
        if (added.modifiedCount) reconciled++;
      } catch (e) { console.error('[import/reconcile-row]', e.message); }
    }

    // An alert inside the period that the statement does not show. An unbacked
    // CREDIT is the fake-alert shape, so this is the urgent card, not a badge.
    if (recon.missing.length) {
      try {
        await Transaction.updateMany(
          { _id: { $in: recon.missing.map((m) => m.transactionId) }, userId: req.user._id },
          { $set: { notOnStatement: true } },
        );
      } catch (e) { console.error('[import/not-on-statement]', e.message); }
    }

    const fresh = recon.added;
    const skipped = oncePerBatch.length - fresh.length;
    if (fresh.length === 0) {
      const msg = reconciled
        ? `Nothing new: ${reconciled} row(s) matched transactions you already had.`
        : `Skipped ${skipped} duplicate(s) - nothing new to import.`;
      return res.json({
        message: msg, count: 0, skipped, reconciled,
        notOnStatement: recon.missing.length, needsLook: recon.ask,
        summary: { added: 0, needsReview: 0, duplicates: skipped, reconciled, fees: 0, notTransactions, transfers: 0 },
      });
    }

    // Learn-unknown-senders (Addendum A slice 3): for rows the parser couldn't map
    // to a bank but that carry a sender ID, try the learning layer (the user's own
    // tag, then a promoted global consensus). If it resolves, fill the bank in place;
    // otherwise keep the senderKey on the row and log the sender so it can be tagged.
    const learnedCache = new Map();
    for (const t of fresh) {
      const key = normalizeSenderKey(t.senderKey || '');
      if (!key) { t.senderKey = ''; continue; }
      t.senderKey = key;
      if (t.bankCode) continue; // already resolved by the parser
      let learned = learnedCache.get(key);
      if (learned === undefined) { learned = await learnedBankFor(req.user._id, key); learnedCache.set(key, learned); }
      if (learned) { t.bankCode = learned.code; if (!t.bank) t.bank = learned.name; t.senderKey = ''; }
      else { await logUnknownSender(key, t.raw || t.description || '', t._parse?.source || 'sms'); }
    }

    // Auto-categorise transfers to/from contacts the user has already labelled: a
    // contact with a category (or tagged family/friend) stamps that on their rows.
    const cpKeyOf = new Map(); // txn -> contactKey
    for (const t of fresh) { const cp = extractCounterparty(t.description); if (cp) { const k = contactKey(cp); if (k) cpKeyOf.set(t, k); } }
    const contactCatMap = new Map();
    if (cpKeyOf.size) {
      const keys = [...new Set(cpKeyOf.values())];
      const cs = await Contact.find({ userId: req.user._id, key: { $in: keys } }, { key: 1, category: 1, relationship: 1 }).lean();
      for (const c of cs) { const cat = contactCategory(c); if (cat) contactCatMap.set(c.key, cat); }
    }

    // Round 10, A2: statement and in-app SMS imports are decided by the same categoriser
    // as every other path. The user's standing rule or contact label wins over a category
    // the client guessed; a category the person picked on review is kept (their own rule);
    // a retired one (older apps still send Transfer / ATM/POS) is replaced.
    const importMaps = await loadCategoriseMaps(req.user._id, fresh.map((t) => t.description));
    for (const t of fresh) {
      const c = categorise({ txn: { description: t.description, type: t.type, amount: t.amount, internal: t.internal, isFee: t.isFee }, user: req.user, maps: importMaps });
      const retired = (categoryCatalogue.categoryById(t.category) || {}).retired;
      if (!t.category || retired || t.category === 'Other' || t.category === 'Other Income' || ['rule', 'contact'].includes(c.source)) { t.category = c.category; t._catSource = c.source; }
      else t._catSource = t.category === c.category ? c.source : 'rule';
    }

    // Rows for an account the user merged away land on the account it went into.
    const merges = await mergedAccountMap(req.user._id);
    if (merges.size) {
      for (const t of fresh) {
        const tg = merges.get(`${(t.bankCode || '').toString().toLowerCase().slice(0, 24)}|${(t.accountMask || '').toString().replace(/\D/g, '').slice(0, 4)}`);
        if (tg) { t.bankCode = tg.bankCode; t.accountMask = tg.accountMask; }
      }
    }

    // Each row carries the bank that sent it: the parser's bank, else the registry name
    // for its bank code, else whatever the text or sender resolves to. A row we still
    // can't place keeps its sender ID for the "Which bank sent these?" card.
    for (const t of fresh) {
      t.bank = cleanBank(t.bank);
      if (!t.bank && t.bankCode) t.bank = (BANK_REGISTRY.find((b) => b.code === String(t.bankCode).toLowerCase()) || {}).name || '';
      if (!t.bank && !bankLabel) {
        const hit = resolveBankRegistry(t.raw || t.description || '', t.senderKey || '');
        if (hit && hit.confidence === 'high') { t.bank = hit.name; if (!t.bankCode) t.bankCode = hit.code; }
      }
    }

    const docs = fresh.map(t => {
      // Sign stays tied to the real direction (income +, expense −); the KIND
      // (cash-out / loan / repayment / reversal / failed) only overrides the type,
      // so it's excluded from spend/income math while keeping its true amount.
      const amount = t.type === 'income' ? Math.abs(t.amount) : -Math.abs(t.amount);
      const kind = classifyKind({ type: t.type, description: t.description, category: t.category });
      // A parser-flagged internal move (e.g. OPay OWealth churn / own-account
      // transfer) becomes an internal_transfer, sign already set above, so it's
      // excluded from spend/income math without losing the row.
      const finalType = t.internal ? 'internal_transfer' : (kind || t.type);
      const contactCat = contactCatMap.get(cpKeyOf.get(t)) || '';
      return new Transaction({
        userId: req.user._id, date: new Date(t.date), description: t.description,
        amount, category: contactCat || t.category || 'Other', categorySource: contactCat ? 'contact' : (t._catSource || 'default'), type: finalType,
        // Prefer a per-transaction bank (an SMS scan can span several banks),
        // falling back to the batch-level label.
        source: 'import', channel, bank: ((t.bank || bankLabel) || '').toString().trim(), importBatch, importedAt,
        // Account fingerprint (Addendum A slice 2): carried through from the parse.
        bankCode: (t.bankCode || '').toString().toLowerCase().slice(0, 24),
        accountMask: (t.accountMask || '').toString().replace(/\D/g, '').slice(0, 4),
        senderKey: (t.senderKey || '').toString().slice(0, 24), // unresolved sender (slice 3)
        // Rows the parser flagged stay in the ledger but wait in the Action Center for a look.
        ...(t.needsReview || t._needsReview ? { parseConfidence: 'low' } : {}),
        // Brief 3.5, step 3: a row nothing matched is new money, and the list says
        // where it came from rather than leaving the user to work it out.
        ...(channel === 'statement' || channel === 'import' ? { addedFromStatement: true } : {}),
        // The observation this row was created from, so the merge that may later
        // attach a second source has a first source to attach to, and splitting it
        // back apart stays possible (brief 3.1 and 3.6).
        mergedFrom: [{
          source: channel === 'sms' ? 'sms' : 'statement',
          amountKobo: Math.round(Math.abs(Number(t.amount) || 0) * 100),
          direction: t.type === 'income' ? 'credit' : 'debit',
          eventTime: new Date(t.date),
          balanceAfterKobo: t.balance != null && t.balance !== '' && !isNaN(Number(t.balance)) ? Math.round(Number(t.balance) * 100) : null,
          reference: (t.reference || '').toString().slice(0, 64),
          counterpartyRaw: (t.description || '').toString().slice(0, 200),
          rawHash: '',
          step: null, rule: 'added_from_statement', createdBy: 'rule', addedAt: importedAt,
        }],
      });
    });
    const inserted = await Transaction.insertMany(docs, { ordered: false });
    for (const d of docs) queueNewTxn(req.user._id, d, 'import');
    for (let i = 0; i < docs.length; i++) if (fresh[i].isFee) await linkFee(req.user._id, docs[i]);
    // Register any accounts these transactions touched, so a new (bank, account)
    // pair can be surfaced for naming. One touch per distinct account in the batch.
    try {
      const acctSeen = new Map();
      for (const t of fresh) {
        const code = (t.bankCode || '').toString().toLowerCase().slice(0, 24);
        const mask = (t.accountMask || '').toString().replace(/\D/g, '').slice(0, 4);
        if (!code || !mask) continue;
        const key = `${code}|${mask}`;
        const prev = acctSeen.get(key);
        const when = +new Date(t.date);
        if (!prev) acctSeen.set(key, { code, mask, name: t.bank || '', when, count: 1 });
        else { prev.count++; if (when > prev.when) prev.when = when; }
      }
      for (const a of acctSeen.values()) {
        await UserAccount.updateOne(
          { userId: req.user._id, bankCode: a.code, accountMask: a.mask },
          {
            $setOnInsert: { userId: req.user._id, bankCode: a.code, accountMask: a.mask, label: '', hidden: false, firstSeen: new Date(a.when) },
            $set: { bankName: a.name || '', lastSeen: new Date(a.when) },
            $inc: { txnCount: a.count },
          },
          { upsert: true },
        );
      }
    } catch (e) { console.error('[import/accounts]', e.message); }
    // Update the People & Family ledger from this batch (counterparties + totals).
    try { await foldContactsIncremental(req.user._id, fresh, req.user.name); } catch (e) { console.error('[import/contacts]', e.message); }
    // Learn description -> category from what the user chose to import (incl. any
    // edits they made on the review screen), so future imports auto-apply them.
    await learnCategories(req.user._id, fresh);
    // Surface any recognised subscriptions on the Subscriptions page immediately.
    for (const t of fresh) {
      if ((t.category || '').toLowerCase() === 'subscriptions') {
        await maybeLinkSubscription(req.user._id, { description: t.description, amount: t.amount, category: t.category, date: t.date, bankName: t.bank });
      }
    }
    // Detect internal transfers created/exposed by this import (both sides may now
    // be present). Never let a reconcile error fail the import.
    let transfersFound = 0;
    try { transfersFound = (await reconcileTransfers(req.user._id)).classified; } catch (e) { console.error('[import/reconcile]', e.message); }
    // Run every linking rule over the fresh picture (brief 3.4): the charges on a
    // transfer, a reversal, a refund, a move between the user's own accounts, and
    // the cash already logged. The pairs the rules cannot vouch for come back as
    // questions rather than being decided quietly.
    let linksFound = 0, linkAsk = [];
    try {
      const r = await detectAndApplyLinks(req.user._id, {});
      linksFound = r.applied.length; linkAsk = r.ask;
    } catch (e) { console.error('[import/links]', e.message); }
    // Capture training data from this review (accepted + edited rows that carry
    // `_parse` metadata). Fire-and-forget: never blocks or fails the import.
    logParseCorrections(req.user, valid);
    // Raise budget alerts for each distinct expense category+month just imported.
    const pairs = new Set(fresh
      .filter(t => t.type === 'expense' && t.category && !classifyKind({ type: t.type, description: t.description, category: t.category }))
      .map(t => `${t.category}|${new Date(t.date).toISOString().slice(0, 7)}`));
    for (const pair of pairs) {
      const [cat, m] = pair.split('|');
      checkBudgetAlert(req.user._id, cat, m);
    }
    // The import summary: "42 transactions added, 3 need a quick look, 2 duplicates
    // skipped, 5 fees found".
    const needsReview = fresh.filter((t) => t.needsReview || t._needsReview).length;
    const feesFound = fresh.filter((t) => t.isFee || t.category === 'Bank Charges').length;
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const parts = [`${plural(inserted.length, 'transaction', 'transactions')} added`];
    // Brief 3.5: a row that matched something we already had is RECONCILED, not
    // skipped, and the summary says so. "2 duplicates skipped" was never the truth.
    if (reconciled) parts.push(`${plural(reconciled, 'row', 'rows')} matched what you already had`);
    if (needsReview) parts.push(`${needsReview} need${needsReview === 1 ? 's' : ''} a quick look`);
    if (skipped > reconciled) parts.push(`${plural(skipped - reconciled, 'duplicate', 'duplicates')} skipped`);
    if (feesFound) parts.push(`${plural(feesFound, 'fee', 'fees')} found`);
    if (recon.missing.length) parts.push(`${plural(recon.missing.length, 'alert is', 'alerts are')} not on your statement`);
    if (notTransactions) parts.push(`${plural(notTransactions, 'message', 'messages')} that weren't transactions left out`);
    return res.json({
      message: parts.join(', ') + '.',
      count: inserted.length, skipped, transfersFound, reconciled,
      linksFound, needsLook: (recon.ask || []).concat(linkAsk),
      notOnStatement: recon.missing,
      verified: recon.gate.verified, checkedDetail: recon.gate.detail,
      summary: {
        added: inserted.length, needsReview, duplicates: Math.max(0, skipped - reconciled),
        reconciled, fees: feesFound, notTransactions, transfers: transfersFound,
        links: linksFound, notOnStatement: recon.missing.length,
      },
    });
  } catch (error) {
    if (error.result) return res.json({ message: `Imported ${error.result.nInserted} transaction(s).`, count: error.result.nInserted });
    console.error('Import error:', error);
    return res.status(500).json({ message: 'Error importing transactions' });
  }
});

// --------------------------
// Bank accounts (spec Addendum A, slice 2: account fingerprinting)
// --------------------------
// The distinct accounts we've fingerprinted from the user's imports/alerts.
// `needsNaming` accounts (label empty, not dismissed, seen ≥1) are surfaced by the
// app for a one-tap "name this account" prompt.
app.get('/api/accounts', auth, async (req, res) => {
  try {
    const accounts = await UserAccount.find({ userId: req.user._id, deleted: { $ne: true } }).sort({ lastSeen: -1 }).lean();
    const out = accounts.map((a) => ({
      id: a._id,
      bankCode: a.bankCode,
      bankName: a.bankName || '',
      accountMask: a.accountMask,
      label: a.label || '',
      type: a.type || '',
      addedByUser: !!a.addedByUser,
      txnCount: a.txnCount || 0,
      firstSeen: a.firstSeen || null,
      lastSeen: a.lastSeen || null,
      active: a.active !== false,
      needsNaming: !a.label && !a.hidden && a.active !== false && (a.txnCount || 0) > 0,
    }));
    res.json({ accounts: out, unnamed: out.filter((a) => a.needsNaming).length });
  } catch (e) { console.error('[accounts/list]', e.message); res.status(500).json({ message: 'Server error' }); }
});

const ACCOUNT_TYPES = ['current', 'savings', 'wallet', 'card', 'other'];

// Rename an account and/or change its type; only the fields sent change. Clearing
// the label reverts it to needing a name.
app.patch('/api/accounts/:id', auth, async (req, res) => {
  try {
    const acct = await UserAccount.findOne({ _id: req.params.id, userId: req.user._id, deleted: { $ne: true } });
    if (!acct) return res.status(404).json({ message: 'Account not found' });
    if (req.body?.label !== undefined) {
      acct.label = (req.body.label ?? '').toString().trim().slice(0, 40);
      if (acct.label) acct.hidden = false; // naming it un-dismisses it
    }
    if (req.body?.type !== undefined) {
      const type = String(req.body.type || '');
      if (type && !ACCOUNT_TYPES.includes(type)) return res.status(400).json({ message: 'Unknown account type.' });
      acct.type = type;
    }
    await acct.save();
    res.json({ ok: true, id: acct._id, label: acct.label, type: acct.type });
  } catch (e) { console.error('[accounts/patch]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Add an account by hand: a bank from the list (or any name), an optional type and
// last four digits. Alerts for the same bank and digits land on it. Adding one the
// user deleted before brings it back.
app.post('/api/accounts', auth, async (req, res) => {
  try {
    const b = req.body || {};
    const known = BANK_REGISTRY.find((x) => x.code === String(b.bankCode || '')) || (req.user.customBanks || []).find((x) => x.code === String(b.bankCode || ''));
    const customName = (b.bankName || '').toString().trim().slice(0, 40);
    if (!known && !customName) return res.status(400).json({ message: 'Pick a bank, or type its name.' });
    const bankCode = known ? known.code : `custom-${customName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 16) || 'bank'}`;
    const bankName = known ? known.name : customName;
    const accountMask = (b.accountMask || '').toString().replace(/\D/g, '').slice(-4);
    const type = ACCOUNT_TYPES.includes(b.type) ? b.type : '';
    const label = (b.label || '').toString().trim().slice(0, 40);
    let acct = await UserAccount.findOne({ userId: req.user._id, bankCode, accountMask });
    if (acct && !acct.deleted) return res.status(409).json({ message: 'You already have this account.', id: acct._id });
    const txnCount = accountMask ? await Transaction.countDocuments({ userId: req.user._id, bankCode, accountMask }) : 0;
    if (acct) Object.assign(acct, { deleted: false, mergedInto: null, active: true, hidden: false });
    else acct = new UserAccount({ userId: req.user._id, bankCode, accountMask, firstSeen: new Date(), lastSeen: new Date() });
    Object.assign(acct, { bankName, label, type, txnCount, addedByUser: true });
    await acct.save();
    res.status(201).json({ ok: true, id: acct._id });
  } catch (e) { console.error('[accounts/create]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Merge one account into another (the same account detected twice, say with and
// without its last digits). Its transactions move over, and its future alerts and
// imports follow.
app.post('/api/accounts/:id/merge', auth, async (req, res) => {
  try {
    const into = String(req.body?.into || '');
    if (!into || into === req.params.id) return res.status(400).json({ message: 'Pick a different account to merge into.' });
    const [src, dst] = await Promise.all([
      UserAccount.findOne({ _id: req.params.id, userId: req.user._id, deleted: { $ne: true } }),
      UserAccount.findOne({ _id: into, userId: req.user._id, deleted: { $ne: true } }),
    ]);
    if (!src || !dst) return res.status(404).json({ message: 'Account not found' });
    const moved = await Transaction.updateMany(
      { userId: req.user._id, bankCode: src.bankCode, accountMask: src.accountMask },
      { $set: { bankCode: dst.bankCode, accountMask: dst.accountMask, ...(dst.bankName ? { bank: dst.bankName } : {}) } },
    );
    dst.txnCount = (dst.txnCount || 0) + (moved.modifiedCount || 0);
    if (!dst.label && src.label) dst.label = src.label;
    if (!dst.type && src.type) dst.type = src.type;
    Object.assign(src, { deleted: true, mergedInto: dst._id, txnCount: 0 });
    // Anything merged into src earlier now points at dst too.
    await UserAccount.updateMany({ userId: req.user._id, mergedInto: src._id }, { $set: { mergedInto: dst._id } });
    await Promise.all([dst.save(), src.save()]);
    res.json({ ok: true, moved: moved.modifiedCount || 0 });
  } catch (e) { console.error('[accounts/merge]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Dismiss the naming prompt for an account without naming it (stops it nagging).
app.post('/api/accounts/:id/dismiss', auth, async (req, res) => {
  try {
    const acct = await UserAccount.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id }, { $set: { hidden: true } }, { new: true });
    if (!acct) return res.status(404).json({ message: 'Account not found' });
    res.json({ ok: true });
  } catch (e) { console.error('[accounts/dismiss]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Deactivate / reactivate an account. A deactivated account keeps its data but is
// hidden from the account switcher and from "All accounts" views (the frontend reads
// `active` and filters). Fully reversible - nothing is deleted.
app.post('/api/accounts/:id/active', auth, async (req, res) => {
  try {
    const active = req.body?.active !== false; // default true unless explicitly false
    const acct = await UserAccount.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id }, { $set: { active } }, { new: true });
    if (!acct) return res.status(404).json({ message: 'Account not found' });
    res.json({ ok: true, id: acct._id, active });
  } catch (e) { console.error('[accounts/active]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Delete an account. With ?withTransactions=1 it also permanently deletes every
// transaction stamped to that account (bankCode + accountMask), for clearing a bad
// import. Without it the transactions stay, unassigned, in the All view. The record
// is kept as deleted so the next alert or re-import doesn't bring the account back;
// it returns only if the user restores (undo) or adds it again.
app.delete('/api/accounts/:id', auth, async (req, res) => {
  try {
    const acct = await UserAccount.findOne({ _id: req.params.id, userId: req.user._id });
    if (!acct) return res.status(404).json({ message: 'Account not found' });
    const withTxns = req.query.withTransactions === '1' || req.query.withTransactions === 'true';
    // Without its last digits an account can't tell its rows from any other unassigned
    // row at the same bank, so it never takes transactions down with it.
    if (withTxns && !acct.accountMask) return res.status(400).json({ message: 'This account has no transactions of its own to delete.' });
    let transactionsDeleted = 0;
    if (withTxns) {
      const del = await Transaction.deleteMany({ userId: req.user._id, bankCode: acct.bankCode, accountMask: acct.accountMask });
      transactionsDeleted = del.deletedCount || 0;
    }
    acct.deleted = true;
    if (withTxns) acct.txnCount = 0;
    await acct.save();
    res.json({ ok: true, transactionsDeleted });
  } catch (e) { console.error('[accounts/delete]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Undo a delete (only the account; deleted transactions are gone for good).
app.post('/api/accounts/:id/restore', auth, async (req, res) => {
  try {
    const acct = await UserAccount.findOneAndUpdate({ _id: req.params.id, userId: req.user._id, mergedInto: null }, { $set: { deleted: false } }, { new: true });
    if (!acct) return res.status(404).json({ message: 'Account not found' });
    res.json({ ok: true });
  } catch (e) { console.error('[accounts/restore]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// A dollar card funding (13.8): the naira actually paid for the dollars actually
// received, on one specific top-up. This is the ONLY source of a conversion rate
// anywhere in the app for that account - never a market or guessed rate. Recorded
// by hand for now: automatically deriving it from an own-move link (debit NGN,
// credit USD, section 3.4) is real surface area in server.js another session is
// mid-edit on, and is left for whichever session builds that link.
const dollarFundingSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  accountId:   { type: mongoose.Schema.Types.ObjectId, ref: 'UserAccount', required: true },
  nairaAmount: { type: Number, required: true, min: 0 },
  usdAmount:   { type: Number, required: true, min: 0 },
  date:        { type: Date, required: true },
}, { timestamps: true });
dollarFundingSchema.index({ userId: 1, accountId: 1, date: -1 });
const DollarFunding = mongoose.model('DollarFunding', dollarFundingSchema);

async function requireDollarAccount(req, res) {
  const acct = await UserAccount.findOne({ _id: req.params.id, userId: req.user._id, currency: 'USD' });
  if (!acct) res.status(404).json({ message: 'Dollar account not found' });
  return acct;
}

app.post('/api/dollar-accounts/:id/fundings', auth, async (req, res) => {
  try {
    const acct = await requireDollarAccount(req, res);
    if (!acct) return;
    const nairaAmount = Number(req.body?.nairaAmount);
    const usdAmount = Number(req.body?.usdAmount);
    if (!(nairaAmount > 0) || !(usdAmount > 0)) return res.status(400).json({ message: 'Enter both the naira paid and the dollars received.' });
    const date = req.body?.date ? new Date(req.body.date) : new Date();
    const funding = await new DollarFunding({ userId: req.user._id, accountId: acct._id, nairaAmount, usdAmount, date }).save();
    res.json({ ok: true, funding, rate: dollarAccounts.effectiveRate([{ nairaAmount, usdAmount, date }]) });
  } catch (e) { console.error('[dollar-accounts/fundings]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.get('/api/dollar-accounts/:id/fundings', auth, async (req, res) => {
  try {
    const acct = await requireDollarAccount(req, res);
    if (!acct) return;
    const fundings = await DollarFunding.find({ userId: req.user._id, accountId: acct._id }).sort({ date: -1 }).lean();
    res.json({ fundings, rate: dollarAccounts.effectiveRate(fundings) });
  } catch (e) { console.error('[dollar-accounts/fundings]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Naira total for this dollar account's spending this period, at the real rate
// only - a charge with no known-rate funding stays out of the naira figure and is
// reported back separately (13.8). Query: ?month=YYYY-MM, defaults to this month.
app.get('/api/dollar-accounts/:id/totals', auth, async (req, res) => {
  try {
    const acct = await requireDollarAccount(req, res);
    if (!acct) return;
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : new Date().toISOString().slice(0, 7);
    const from = new Date(`${month}-01T00:00:00.000Z`);
    const to = new Date(from.getFullYear(), from.getUTCMonth() + 1, 1);
    const [fundings, charges] = await Promise.all([
      DollarFunding.find({ userId: req.user._id, accountId: acct._id }).lean(),
      Transaction.find({
        userId: req.user._id, currency: 'USD', type: 'expense',
        bankCode: acct.bankCode, accountMask: acct.accountMask,
        date: { $gte: from, $lt: to },
      }).select('amount description date').lean(),
    ]);
    const entries = charges.map((c) => ({ usdAmount: Math.abs(c.amount), fundings }));
    const totals = dollarAccounts.totalsWithDollar(entries);
    const rows = charges.map((c) => ({
      description: c.description, date: c.date,
      ...dollarAccounts.describeDollarCharge(Math.abs(c.amount), fundings),
    }));
    res.json({ month, rate: dollarAccounts.effectiveRate(fundings), rows, ...totals });
  } catch (e) { console.error('[dollar-accounts/totals]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// --------------------------
// People & Family ledger
// --------------------------
// List contacts (people/businesses the user transacts with), richest first.
app.get('/api/contacts', auth, async (req, res) => {
  try {
    const rows = await Contact.find({ userId: req.user._id }).lean();
    const out = rows
      .map((c) => ({
        id: c._id,
        name: c.label || c.name,
        realName: c.name,
        // Insights "People you send to" (Round 12 E): people only, in title case.
        isPerson: isPersonContact(c, req.user.name),
        displayName: personDisplayName(c.label || c.name),
        bank: c.bank || '',
        account: c.account || '',
        sentTotal: Math.round(c.sentTotal || 0),
        sentCount: c.sentCount || 0,
        receivedTotal: Math.round(c.receivedTotal || 0),
        receivedCount: c.receivedCount || 0,
        net: Math.round((c.receivedTotal || 0) - (c.sentTotal || 0)),
        volume: Math.round((c.sentTotal || 0) + (c.receivedTotal || 0)),
        relationship: c.relationship || 'unknown',
        familySuggested: !!c.familySuggested,
        category: c.category || '',
        firstSeen: c.firstSeen || null,
        lastSeen: c.lastSeen || null,
      }))
      .sort((a, b) => b.volume - a.volume);
    res.json({
      contacts: out,
      familySuggestions: out.filter((c) => c.familySuggested && c.relationship === 'unknown').length,
      familyPromptDone: !!req.user.familyPromptDone,
    });
  } catch (e) { console.error('[contacts/list]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Label a contact: set relationship (family/friend/business/self), a nickname, and/or
// a category to auto-apply to their transfers. `applyToPast` recategorises existing
// transfers to/from this contact right away.
app.patch('/api/contacts/:id', auth, async (req, res) => {
  try {
    const c = await Contact.findOne({ _id: req.params.id, userId: req.user._id });
    if (!c) return res.status(404).json({ message: 'Contact not found' });
    const rels = ['family', 'friend', 'business', 'self', 'unknown'];
    if (req.body.relationship != null && rels.includes(req.body.relationship)) c.relationship = req.body.relationship;
    if (req.body.label != null) c.label = req.body.label.toString().trim().slice(0, 60);
    if (req.body.category != null) c.category = req.body.category.toString().trim().slice(0, 40);
    await c.save();
    let recategorized = 0;
    if (req.body.applyToPast) {
      try { recategorized = await applyContactToPast(req.user._id, c); } catch (e) { console.error('[contacts/apply]', e.message); }
    }
    res.json({ ok: true, id: c._id, relationship: c.relationship, category: contactCategory(c), recategorized });
  } catch (e) { console.error('[contacts/patch]', e.message); res.status(500).json({ message: 'Server error' }); }
});

const personOut = (c) => ({
  id: c._id, name: c.label || c.name, realName: c.name, relationship: c.relationship || 'unknown',
  category: c.category || '', sentTotal: Math.round(c.sentTotal || 0), receivedTotal: Math.round(c.receivedTotal || 0),
  sentCount: c.sentCount || 0, receivedCount: c.receivedCount || 0,
});

// The person on a transaction (the "Person" chip on transaction detail), or null.
app.get('/api/transactions/:id/person', auth, async (req, res) => {
  try {
    const t = await Transaction.findOne({ _id: req.params.id, userId: req.user._id }, { description: 1 }).lean();
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    const cp = extractCounterparty(t.description);
    const key = cp && contactKey(cp);
    const c = key ? await Contact.findOne({ userId: req.user._id, key }).lean() : null;
    res.json({ person: c ? personOut(c) : null });
  } catch (e) { console.error('[transactions/person]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Which person each transaction is with: { links: { [transactionId]: contactId } }.
// Drives the Person chip in the transaction list and the People filter on Money.
app.get('/api/contacts/links', auth, async (req, res) => {
  try {
    const [contacts, txns] = await Promise.all([
      Contact.find({ userId: req.user._id }, { key: 1 }).lean(),
      Transaction.find({ userId: req.user._id }, { description: 1 }).lean(),
    ]);
    const byKey = new Map(contacts.map((c) => [c.key, String(c._id)]));
    const links = {};
    for (const t of txns) {
      const cp = extractCounterparty(t.description);
      const id = cp && byKey.get(contactKey(cp));
      if (id) links[String(t._id)] = id;
    }
    res.json({ links });
  } catch (e) { console.error('[contacts/links]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The family-by-surname suggestion is asked once; after that it never nags again.
app.post('/api/contacts/family-prompt/done', auth, async (req, res) => {
  try {
    req.user.familyPromptDone = true;
    await req.user.save();
    res.json({ ok: true });
  } catch (e) { console.error('[contacts/family-prompt]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Rebuild the whole ledger from all transactions (one-time backfill / after edits).
app.post('/api/contacts/rebuild', auth, async (req, res) => {
  try {
    const count = await rebuildContacts(req.user._id, req.user.name);
    res.json({ ok: true, contacts: count });
  } catch (e) { console.error('[contacts/rebuild]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// --------------------------
// Owed to me (13.6): "I lent this" on any transfer to a person. Lent money is Debt,
// not spending - the transfer itself is marked loan_out so it drops out of the
// spending total the same way loan_in already drops out of the income total.
// --------------------------
const owedOut = (r) => ({
  id: r._id, transactionId: r.transactionId, person: r.person, contactKey: r.contactKey || '',
  amount: Math.round(r.amount), repaid: Math.round(r.repaid || 0),
  remaining: Math.round(Math.max(0, r.amount - (r.repaid || 0))),
  status: r.status, lentAt: r.lentAt,
});

app.get('/api/owed-to-me', auth, async (req, res) => {
  try {
    const rows = await OwedToMe.find({ userId: req.user._id }).sort({ lentAt: -1 }).lean();
    const open = rows.filter((r) => r.status === 'open');
    const people = new Set(open.map((r) => r.contactKey || r.person));
    res.json({
      records: rows.map(owedOut),
      totalOwed: Math.round(open.reduce((s, r) => s + Math.max(0, r.amount - (r.repaid || 0)), 0)),
      peopleCount: people.size,
    });
  } catch (e) { console.error('[owed-to-me/list]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// "I lent this" on a transfer: the transfer is Debt (loan_out), not spending.
app.post('/api/owed-to-me', auth, async (req, res) => {
  try {
    const { transactionId, person, amount } = req.body || {};
    const t = await Transaction.findOne({ _id: transactionId, userId: req.user._id });
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    const cp = extractCounterparty(t.description);
    const lentAmount = Math.abs(Number(amount) || t.amount);
    const rec = owedToMeLib.lendRecord({ transactionId: t._id, person: (person || cp?.name || 'Someone').toString().trim().slice(0, 80), amount: lentAmount, date: t.date });
    const row = await OwedToMe.create({ userId: req.user._id, ...rec, contactKey: cp ? contactKey(cp) : '' });
    t.type = 'loan_out';
    t.reviewedAt = new Date();
    await t.save();
    res.status(201).json(owedOut(row));
  } catch (e) { console.error('[owed-to-me/create]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// "Split this" on a bill: the user's own share stays spending (the transaction is
// untouched); everyone else's share becomes a receivable, same as a direct lend,
// without a transaction of their own to point at (there isn't one - they didn't
// pay anything yet). A lighter record than a real lend: no transactionId to mark
// loan_out, since splitting doesn't reduce what the user themself spent.
app.post('/api/owed-to-me/split', auth, async (req, res) => {
  try {
    const { transactionId, shares } = req.body || {};
    const t = await Transaction.findOne({ _id: transactionId, userId: req.user._id });
    if (!t) return res.status(404).json({ message: 'Transaction not found' });
    const list = Array.isArray(shares) ? shares.filter((s) => s && s.person && Number(s.amount) > 0) : [];
    if (!list.length) return res.status(400).json({ message: 'Give at least one share.' });
    const rows = await OwedToMe.insertMany(list.map((s) => ({
      userId: req.user._id, transactionId: t._id,
      person: s.person.toString().trim().slice(0, 80), contactKey: '',
      amount: Math.round(Number(s.amount)), repaid: 0, status: 'open', lentAt: t.date,
    })));
    res.status(201).json(rows.map(owedOut));
  } catch (e) { console.error('[owed-to-me/split]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// A credit that looks like a payback (within 90 days, <= what's owed) is suggested
// client-side from this same list; this route applies it (one tap), full or partial.
app.post('/api/owed-to-me/:id/payback', auth, async (req, res) => {
  try {
    const row = await OwedToMe.findOne({ _id: req.params.id, userId: req.user._id });
    if (!row) return res.status(404).json({ message: 'Not found' });
    const { amount, creditTransactionId } = req.body || {};
    const result = owedToMeLib.applyPayback(row, Number(amount) || 0);
    row.repaid = result.repaid;
    row.status = result.status;
    await row.save();
    if (creditTransactionId) {
      await Transaction.updateOne({ _id: creditTransactionId, userId: req.user._id }, { $set: { type: 'debt_repayment', reviewedAt: new Date() } });
    }
    res.json(owedOut(row));
  } catch (e) { console.error('[owed-to-me/payback]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// "Forget it": the remainder becomes spending, dated the original lend date,
// under the category the lib names (Gifts & Events - a real category now;
// backend/constants/categories.js did not have one when this route was first
// written, which is why it used to hardcode Family & Friends instead).
app.post('/api/owed-to-me/:id/write-off', auth, async (req, res) => {
  try {
    const row = await OwedToMe.findOne({ _id: req.params.id, userId: req.user._id });
    if (!row) return res.status(404).json({ message: 'Not found' });
    const result = owedToMeLib.writeOff(row);
    if (result.remaining > 0) {
      const txn = await Transaction.create({
        userId: req.user._id, date: row.lentAt, description: `Forgiven: ${row.person}`,
        amount: -Math.abs(result.remaining), type: 'expense', category: result.category, source: 'manual',
      });
      row.writeOffTxnId = txn._id;
    }
    row.status = result.status;
    await row.save();
    res.json(owedOut(row));
  } catch (e) { console.error('[owed-to-me/write-off]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// --------------------------
// Unknown senders (spec Addendum A, slice 3: learn-unknown-senders flywheel)
// --------------------------
// Registry banks the user can pick from when tagging a sender (code + display name).
// Every bank with the ways to get its transactions in, best first, for this platform.
const platformOf = (req) => (['android', 'ios', 'web'].includes(req.query.platform) ? req.query.platform : 'web');
app.get('/api/banks/methods', auth, (req, res) => {
  res.json({ banks: bankMethods({ platform: platformOf(req), monoEnabled: monoConfigured() }) });
});

// The banks the user said they use, each with its best method and whether anything
// from it has arrived yet (the Home checklist).
app.get('/api/me/banks', auth, async (req, res) => {
  try {
    const all = bankMethods({ platform: platformOf(req), monoEnabled: monoConfigured() });
    const used = req.user.banksUsed || [];
    const [codes, accts] = await Promise.all([
      Transaction.distinct('bankCode', { userId: req.user._id, bankCode: { $in: used } }),
      UserAccount.distinct('bankCode', { userId: req.user._id, bankCode: { $in: used }, deleted: { $ne: true } }),
    ]);
    const connected = new Set([...codes, ...accts]);
    const banks = used.map((c) => all.find((b) => b.code === c)).filter(Boolean).map((b) => ({ ...b, connected: connected.has(b.code) }));
    res.json({ banks, other: req.user.otherBanks || [] });
  } catch (e) { console.error('[me/banks]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.put('/api/me/banks', auth, async (req, res) => {
  try {
    const known = new Set(bankMethods().map((b) => b.code));
    const codes = [...new Set((Array.isArray(req.body?.codes) ? req.body.codes : []).map(String))].filter((c) => known.has(c)).slice(0, 20);
    const other = (Array.isArray(req.body?.other) ? req.body.other : []).map((x) => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 10);
    await User.updateOne({ _id: req.user._id }, { $set: { banksUsed: codes, otherBanks: other } });
    res.json({ ok: true, codes, other });
  } catch (e) { console.error('[me/banks]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// ── Email filter generator (round 9 part A2) ──
// The user's own forwarding address, creating it the first time it's needed - same
// lazy-generation as /api/inbound-email/address, so this works even before the user
// has opened the Email alerts screen.
async function ensureInboundToken(user) {
  if (user.inboundEmailToken) return user.inboundEmailToken;
  for (let i = 0; i < 5; i++) {
    const tok = inboundEmail.genToken();
    if (!(await User.exists({ inboundEmailToken: tok }))) { user.inboundEmailToken = tok; break; }
  }
  await user.save();
  recordConsent(user._id, 'email_forwarding', 'granted', {});
  return user.inboundEmailToken;
}
const escapeXml = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

// The exact filter for the signed-in user's picked banks, built only from verified
// senders. missingBanks lists any picked bank with no verified sender yet - "We're
// still learning this bank's alert address" is shown for those, client-side.
async function buildEmailFilter(user) {
  const codes = user.banksUsed || [];
  const [senders, token] = await Promise.all([
    codes.length ? BankEmailSender.find({ bankCode: { $in: codes }, status: 'verified', alertType: { $in: ['debit_credit', 'e_statement'] } }).lean() : [],
    ensureInboundToken(user),
  ]);
  const haveBank = new Set(senders.map((s) => s.bankCode));
  const banksJson = require('./data/banks.json');
  const nameFor = (code) => (banksJson.find((b) => b.code === code) || {}).name || code;
  const missingBanks = codes.filter((c) => !haveBank.has(c)).map((c) => ({ code: c, name: nameFor(c) }));
  const addresses = [...new Set(senders.map((s) => s.sender))];
  return { addresses, missingBanks, forwardTo: `${token}@${INBOUND_DOMAIN}`, filter: addresses.length ? `from:(${addresses.join(' OR ')})` : '' };
}

app.get('/api/me/email-filter', auth, async (req, res) => {
  try {
    res.json(await buildEmailFilter(req.user));
  } catch (e) { console.error('[me/email-filter]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Gmail's real filter-import format (Settings > Filters and Blocked Addresses >
// Import filters): an Atom feed, one <entry> per filter, criteria/actions as
// apps:property elements. Written from Gmail's documented schema; not verified
// against a live Gmail import in this session (no test Gmail account available) -
// flagged in the round 9 report for the owner to try once.
function gmailFilterXml(addresses, forwardTo) {
  const now = new Date().toISOString();
  const stamp = Date.now();
  return `<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xmlns:apps="http://schemas.google.com/apps/2006">\n  <title>Mail Filters</title>\n  <id>tag:mail.google.com,2008:filters:${stamp}</id>\n  <updated>${now}</updated>\n  <author><name>Automonie</name></author>\n  <entry>\n    <category term="filter"></category>\n    <title>Mail Filter</title>\n    <id>tag:mail.google.com,2008:filter:${stamp}</id>\n    <updated>${now}</updated>\n    <content></content>\n    <apps:property name="from" value="${escapeXml(addresses.join(' OR '))}"/>\n    <apps:property name="forwardTo" value="${escapeXml(forwardTo)}"/>\n    <apps:property name="shouldArchive" value="false"/>\n  </entry>\n</feed>\n`;
}
app.get('/api/me/email-filter/gmail.xml', auth, async (req, res) => {
  try {
    const { addresses, forwardTo } = await buildEmailFilter(req.user);
    if (!addresses.length) return res.status(422).json({ message: 'We’re still learning your bank’s alert address. Forward one alert once and we’ll learn it, then try again.' });
    const xml = gmailFilterXml(addresses, forwardTo);
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Content-Disposition', 'attachment; filename="automonie-filter.xml"');
    res.send(xml);
  } catch (e) { console.error('[me/email-filter/gmail.xml]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// ── Finish on your computer (round 10 part F1) ──
// The phone makes a one-time link; the setup page on a computer redeems it for a short
// page session. See lib/emailHandoff.js for the token rules.
const EmailHandoff = emailHandoff.defineModel(mongoose);
const handoffUrl = (token) => `${process.env.HANDOFF_BASE_URL || FRONTEND_URL}/setup/email?t=${token}`;
const handoffTicksFor = async (userId, user) => {
  const opened = await EmailHandoff.exists({ userId, openedAt: { $ne: null } });
  return emailHandoff.ticksFor({ opened, user });
};
// The page polls every few seconds, so it gets a roomier limiter than sensitiveLimiter.
const handoffLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many requests. Please slow down.' } });
const handoffRateMsg = 'You have made several links in the last hour. Use the latest one, or try again later.';

app.post('/api/email-handoff', auth, async (req, res) => {
  try {
    const { token, expiresAt } = await emailHandoff.createHandoff(EmailHandoff, req.user._id);
    const url = handoffUrl(token);
    const qrSvg = await require('qrcode').toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
    res.json({ url, qrSvg, expiresAt });
  } catch (e) {
    if (e.code === 'rate') return res.status(429).json({ message: handoffRateMsg });
    console.error('[email-handoff/create]', e.message); res.status(500).json({ message: 'Server error' });
  }
});

// Emails a link to the user's own address on file, never to anyone else's.
app.post('/api/email-handoff/send', auth, async (req, res) => {
  try {
    if (!emailConfigured()) return res.status(503).json({ message: 'Email is not available right now. Copy the link instead.' });
    const { token } = await emailHandoff.createHandoff(EmailHandoff, req.user._id);
    const url = handoffUrl(token);
    await sendEmail({
      to: req.user.email,
      subject: 'Finish your email setup on your computer',
      text: `Open this link on your computer to finish setting up bank emails. It works once and expires in 24 hours.\n\n${url}\n\nIf you did not ask for this, ignore this email.`,
      html: `<p>Open this link on your computer to finish setting up bank emails. It works once and expires in 24 hours.</p><p><a href="${url}">Finish setup</a></p><p>If you did not ask for this, ignore this email.</p>`,
    });
    res.json({ ok: true });
  } catch (e) {
    if (e.code === 'rate') return res.status(429).json({ message: handoffRateMsg });
    console.error('[email-handoff/send]', e.message); res.status(500).json({ message: 'Could not send the email.' });
  }
});

// Round 10 F3: the verified bank senders, so the phone can decide on its own which Gmail
// notifications are bank mail. Public bank facts only (names, aliases, alert addresses);
// nothing about any user. The phone keeps this list and never sends Gmail content to find out.
app.get('/api/bank-email-senders', auth, async (req, res) => {
  try {
    const rows = await BankEmailSender.find({ status: 'verified', alertType: { $in: ['debit_credit', 'e_statement'] } }).lean();
    const banks = require('./data/banks.json');
    const byBank = new Map();
    for (const r of rows) {
      const b = banks.find((x) => x.code === r.bankCode);
      if (!b) continue;
      if (!byBank.has(b.code)) byBank.set(b.code, { name: b.name, aliases: b.aliases || [], addresses: [] });
      byBank.get(b.code).addresses.push(r.sender);
    }
    res.json({ senders: [...byBank.values()] });
  } catch (e) { console.error('[bank-email-senders]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The three ticks for the phone: the same function the web page uses.
app.get('/api/email-handoff/ticks', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('gmailConfirmedAt inboundEmailLastAt');
    res.json(await handoffTicksFor(req.user._id, user));
  } catch (e) { console.error('[email-handoff/ticks]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Page side. These routes are public: the page session key is the only credential, and
// every lookup below is scoped to the one user that key belongs to.
const handoffUser = async (req, res) => {
  const userId = await emailHandoff.userForSession(EmailHandoff, req.get('x-handoff-session'));
  if (!userId) { res.status(401).json({ message: 'This page has ended. Ask your phone for a new link.' }); return null; }
  return User.findById(userId);
};
const handoffView = async (user) => {
  const [f, ticks] = await Promise.all([buildEmailFilter(user), handoffTicksFor(user._id, user)]);
  return emailHandoff.pageView({ user, ticks, address: f.forwardTo, active: inboundActive(), filter: f });
};

app.post('/api/email-handoff/redeem', handoffLimiter, async (req, res) => {
  try {
    const gone = { message: 'This link has expired or was already used. Ask your phone for a new one.' };
    const r = await emailHandoff.redeem(EmailHandoff, req.body && req.body.t);
    if (!r.ok) return res.status(410).json({ reason: r.reason, ...gone });
    const user = await User.findById(r.userId);
    if (!user) return res.status(410).json({ reason: 'invalid', ...gone });
    res.json({ sessionKey: r.sessionKey, expiresAt: r.sessionExpiresAt, view: await handoffView(user) });
  } catch (e) { console.error('[email-handoff/redeem]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/email-handoff/view', handoffLimiter, async (req, res) => {
  try { const user = await handoffUser(req, res); if (user) res.json(await handoffView(user)); }
  catch (e) { console.error('[email-handoff/view]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/email-handoff/confirmed', handoffLimiter, async (req, res) => {
  try {
    const user = await handoffUser(req, res); if (!user) return;
    await User.updateOne({ _id: user._id }, { $set: { gmailVerifyCode: '', gmailVerifyLink: '', gmailVerifyAt: null, gmailConfirmedAt: new Date() } });
    res.json({ ok: true });
  } catch (e) { console.error('[email-handoff/confirmed]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/email-handoff/filter.xml', handoffLimiter, async (req, res) => {
  try {
    const user = await handoffUser(req, res); if (!user) return;
    const { addresses, forwardTo } = await buildEmailFilter(user);
    if (!addresses.length) return res.status(422).json({ message: 'We are still learning your bank’s alert address. Forward one alert once and we will learn it, then try again.' });
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Content-Disposition', 'attachment; filename="automonie-filter.xml"');
    res.send(gmailFilterXml(addresses, forwardTo));
  } catch (e) { console.error('[email-handoff/filter]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The bank list for pickers: banks, microfinance banks and fintechs (data/banks.json),
// then the user's own additions. Grouped by type, alphabetical within a group.
const TYPE_ORDER = ['bank', 'mfb', 'fintech'];
const bankListFor = (user) => [
  ...[...BANK_REGISTRY].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || a.name.localeCompare(b.name))
    .map((b) => ({ code: b.code, name: b.name, type: b.type })),
  ...(user.customBanks || []).map((b) => ({ code: b.code, name: b.name, type: b.type || 'bank', custom: true })),
];
app.get('/api/banks', auth, (req, res) => {
  res.json({ banks: bankListFor(req.user), types: BANK_TYPES });
});

// Anonymous tally of banks people had to type in, so common ones join the list.
const bankRequestSchema = new mongoose.Schema({
  key:   { type: String, required: true, unique: true },
  name:  { type: String, required: true },
  type:  { type: String, default: 'bank' },
  count: { type: Number, default: 0 },
  lastAt: { type: Date },
}, { timestamps: true });
const BankRequest = mongoose.model('BankRequest', bankRequestSchema);

// "My bank isn't listed": save a bank for this user. If the name is one we already
// list, hand back that one instead of making a copy.
app.post('/api/banks/custom', auth, async (req, res) => {
  try {
    const name = String(req.body?.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const type = ['bank', 'mfb', 'fintech'].includes(req.body?.type) ? req.body.type : 'bank';
    if (name.length < 2) return res.status(400).json({ message: 'Type the name of the bank.' });
    const listed = resolveBankRegistry(name, name);
    if (listed && listed.confidence === 'high') {
      const b = BANK_REGISTRY.find((x) => x.code === listed.code);
      return res.json({ bank: { code: b.code, name: b.name, type: b.type }, existing: true });
    }
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'bank';
    const code = `custom-${key}`;
    const mine = (req.user.customBanks || []).find((b) => b.code === code);
    if (!mine) {
      await User.updateOne({ _id: req.user._id }, { $push: { customBanks: { $each: [{ code, name, type }], $slice: -30 } } });
      await BankRequest.updateOne({ key }, { $setOnInsert: { key, name, type }, $inc: { count: 1 }, $set: { lastAt: new Date() } }, { upsert: true });
    }
    res.status(mine ? 200 : 201).json({ bank: { code, name: mine ? mine.name : name, type: mine ? mine.type : type, custom: true } });
  } catch (e) { console.error('[banks/custom]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.get('/api/admin/bank-requests', auth, superAdminAuth, async (req, res) => {
  try {
    const rows = await BankRequest.find({}).sort({ count: -1, lastAt: -1 }).limit(100).lean();
    res.json({ requests: rows.map((r) => ({ name: r.name, type: r.type, users: r.count, lastAt: r.lastAt })) });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Bank email sender review queue (round 9 part A1). An unverified sender has been
// seen from 3+ distinct users; the admin promotes it (so A2 starts offering it in
// everyone's filter) or rejects it (an OTP/promo address that slipped through).
app.get('/api/admin/bank-senders', auth, superAdminAuth, async (req, res) => {
  try {
    const status = ['learning', 'unverified', 'verified', 'rejected'].includes(req.query.status) ? req.query.status : undefined;
    const rows = await BankEmailSender.find(status ? { status } : {}).sort({ lastSeen: -1 }).limit(300).lean();
    res.json({ senders: rows.map((r) => ({
      id: r._id, bankCode: r.bankCode, sender: r.sender, alertType: r.alertType, status: r.status,
      distinctUsers: (r.userIds || []).length, count: r.count, firstSeen: r.firstSeen, lastSeen: r.lastSeen,
    })) });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/admin/bank-senders/:id/verify', auth, superAdminAuth, async (req, res) => {
  try {
    const alertType = ['debit_credit', 'e_statement'].includes(req.body?.alertType) ? req.body.alertType : undefined;
    const row = await BankEmailSender.findByIdAndUpdate(req.params.id, { $set: { status: 'verified', ...(alertType ? { alertType } : {}) } }, { new: true });
    if (!row) return res.status(404).json({ message: 'Not found' });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/admin/bank-senders/:id/reject', auth, superAdminAuth, async (req, res) => {
  try {
    const row = await BankEmailSender.findByIdAndUpdate(req.params.id, { $set: { status: 'rejected' } });
    if (!row) return res.status(404).json({ message: 'Not found' });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Senders on the user's own transactions we couldn't map to a bank: they can tag
// each one so those (and future) alerts resolve. Grouped, with a sample + count.
// A sender the user says isn't one of their banks stops being asked about. Kept with
// the other per-user dismissals, keyed 'sender:<KEY>'.
const dismissedSenderKeys = async (userId) =>
  (await DismissedDetection.find({ userId, key: /^sender:/ }, { key: 1 }).lean()).map((d) => d.key.slice(7));

app.get('/api/senders/unknown', auth, async (req, res) => {
  try {
    const dismissed = await dismissedSenderKeys(req.user._id);
    const rows = await Transaction.aggregate([
      // Must be a NON-EMPTY STRING: `$ne: ''` alone also matches null/missing
      // senderKey (older rows predating the field), which collapse into a phantom
      // untaggable "unknown sender". Require an actual sender id.
      { $match: { userId: new mongoose.Types.ObjectId(req.user._id), senderKey: { $type: 'string', $ne: '', $nin: dismissed } } },
      { $group: { _id: '$senderKey', count: { $sum: 1 }, sample: { $first: '$description' }, lastSeen: { $max: '$date' } } },
      { $sort: { count: -1 } },
      { $limit: 50 },
    ]);
    const promoted = rows.length
      ? await UnknownSender.find({ senderKey: { $in: rows.map((r) => r._id) }, status: 'promoted' }).lean()
      : [];
    const pMap = new Map(promoted.map((p) => [p.senderKey, p]));
    res.json({
      senders: rows.map((r) => ({
        senderKey: r._id,
        label: r._id === UNKNOWN_SENDER ? 'Alerts with no sender name' : r._id,
        count: r.count,
        sample: (r.sample || '').slice(0, 80),
        lastSeen: r.lastSeen || null,
        // A community-promoted guess, offered as a one-tap suggestion.
        suggestion: pMap.has(r._id) ? { bankCode: pMap.get(r._id).promotedBankCode, bankName: pMap.get(r._id).promotedBankName, source: 'community' }
          : (() => { const g = guessBank(r._id); return g ? { bankCode: g.code, bankName: g.name, source: 'guess' } : null; })(),
      })),
    });
  } catch (e) { console.error('[senders/unknown]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Tag a sender → bank. Records the user's answer (also a vote), retro-stamps their
// matching transactions, registers the accounts, and promotes on consensus.
// 'Not a bank' on an unknown sender, and its undo.
const senderDismissKey = (req) => {
  const k = normalizeSenderKey((req.body?.senderKey || '').toString());
  return k ? `sender:${k}` : '';
};
app.post('/api/senders/dismiss', auth, async (req, res) => {
  try {
    const key = senderDismissKey(req);
    if (!key) return res.status(400).json({ message: 'Which sender?' });
    await DismissedDetection.updateOne({ userId: req.user._id, key }, { $setOnInsert: { userId: req.user._id, key } }, { upsert: true });
    res.json({ ok: true });
  } catch (e) { console.error('[senders/dismiss]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.post('/api/senders/undismiss', auth, async (req, res) => {
  try {
    const key = senderDismissKey(req);
    if (!key) return res.status(400).json({ message: 'Which sender?' });
    await DismissedDetection.deleteOne({ userId: req.user._id, key });
    res.json({ ok: true });
  } catch (e) { console.error('[senders/undismiss]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/senders/tag', auth, async (req, res) => {
  try {
    const senderKey = normalizeSenderKey(req.body?.senderKey || '');
    const bankCode = (req.body?.bankCode || '').toString().toLowerCase().trim();
    if (!senderKey) return res.status(400).json({ message: 'Missing sender.' });
    const bank = BANK_REGISTRY.find((b) => b.code === bankCode) || (req.user.customBanks || []).find((b) => b.code === bankCode);
    if (!bank) return res.status(400).json({ message: 'Pick a bank from the list.' });

    await SenderTag.updateOne(
      { userId: req.user._id, senderKey },
      { $set: { bankCode: bank.code, bankName: bank.name } },
      { upsert: true },
    );
    // Retro-stamp the user's own transactions carrying this sender.
    const affected = await Transaction.find({ userId: req.user._id, senderKey }).select('accountMask date').lean();
    await Transaction.updateMany(
      { userId: req.user._id, senderKey },
      { $set: { bankCode: bank.code, bank: bank.name, senderKey: '' } },
    );
    // Register any accounts those now-attributed transactions belong to.
    const byMask = new Map();
    for (const t of affected) {
      const mask = (t.accountMask || '').toString().replace(/\D/g, '').slice(0, 4);
      if (!mask) continue;
      const e = byMask.get(mask) || { count: 0, when: 0 };
      e.count++; e.when = Math.max(e.when, +new Date(t.date));
      byMask.set(mask, e);
    }
    for (const [mask, e] of byMask) {
      await UserAccount.updateOne(
        { userId: req.user._id, bankCode: bank.code, accountMask: mask },
        {
          $setOnInsert: { userId: req.user._id, bankCode: bank.code, accountMask: mask, label: '', hidden: false, firstSeen: new Date(e.when || Date.now()) },
          $set: { bankName: bank.name, lastSeen: new Date(e.when || Date.now()) },
          $inc: { txnCount: e.count },
        },
        { upsert: true },
      );
    }
    // A bank only this user typed in is never promoted to everyone.
    if (!bank.code.startsWith('custom-') && senderKey !== UNKNOWN_SENDER) await maybePromoteSender(senderKey);
    res.json({ ok: true, updated: affected.length });
  } catch (e) { console.error('[senders/tag]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Admin: review all unknown senders across users, with vote tallies, to promote or
// dismiss. Promotion also happens automatically once enough users agree.
app.get('/api/admin/senders', auth, superAdminAuth, async (req, res) => {
  try {
    const senders = await UnknownSender.find({}).sort({ count: -1 }).limit(200).lean();
    const tallies = await SenderTag.aggregate([
      { $group: { _id: { senderKey: '$senderKey', bankCode: '$bankCode' }, users: { $addToSet: '$userId' }, bankName: { $first: '$bankName' } } },
    ]);
    const byKey = new Map();
    for (const t of tallies) {
      const arr = byKey.get(t._id.senderKey) || [];
      arr.push({ bankCode: t._id.bankCode, bankName: t.bankName, votes: t.users.length });
      byKey.set(t._id.senderKey, arr);
    }
    res.json({
      senders: senders.map((s) => ({
        senderKey: s.senderKey, sample: s.sample, source: s.source, count: s.count,
        status: s.status, promotedBankCode: s.promotedBankCode, promotedBankName: s.promotedBankName,
        lastSeen: s.lastSeen, votes: (byKey.get(s.senderKey) || []).sort((a, b) => b.votes - a.votes),
      })),
      threshold: SENDER_PROMOTE_THRESHOLD,
    });
  } catch (e) { console.error('[admin/senders]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/admin/senders/:key/promote', auth, superAdminAuth, async (req, res) => {
  try {
    const senderKey = normalizeSenderKey(req.params.key || '');
    const bank = BANK_REGISTRY.find((b) => b.code === (req.body?.bankCode || '').toString().toLowerCase());
    if (!bank) return res.status(400).json({ message: 'Unknown bank code.' });
    await UnknownSender.updateOne(
      { senderKey },
      { $set: { status: 'promoted', promotedBankCode: bank.code, promotedBankName: bank.name } },
      { upsert: true },
    );
    res.json({ ok: true });
  } catch (e) { console.error('[admin/senders/promote]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/admin/senders/:key/dismiss', auth, superAdminAuth, async (req, res) => {
  try {
    await UnknownSender.updateOne({ senderKey: normalizeSenderKey(req.params.key || '') }, { $set: { status: 'dismissed' } });
    res.json({ ok: true });
  } catch (e) { console.error('[admin/senders/dismiss]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Subscriptions. Each row is enriched with its cancellation guide (C1), and any
// subscription mid-cancellation is verified against the ledger: did a matching
// charge land AFTER the cancel request (didn't take) or has it gone quiet past a
// billing cycle (confirmed stopped)? Confirmed ones are promoted to 'cancelled'.
app.get('/api/subscriptions', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    try { await mergeDuplicateSubscriptions(uid); } catch (e) { console.error('[subs/merge]', e.message); }
    const subs = await Subscription.find({ userId: uid, isRegularPayment: { $ne: true } }).sort({ createdAt: -1 }).lean();
    const cancelling = subs.filter((s) => s.status === 'cancelling' && s.cancelRequestedAt);
    let txns = [];
    if (cancelling.length) {
      txns = await Transaction.find({ userId: uid, type: 'expense' }, { description: 1, date: 1 }).lean();
    }
    const pro = hasFeature(req.user, 'cancel');
    const promote = [];
    const out = subs.map((s) => {
      // Free users get a locked guide stub (name/method only): the steps + tracking
      // are the Pro deliverable (C1). Pro users get the full playbook.
      const full = cancelGuideFor(s.name);
      const guide = pro ? full : { name: full.name, method: full.method, matched: full.matched, steps: [], url: '', locked: true };
      let cancelCheck = null;
      if (s.status === 'cancelling' && s.cancelRequestedAt) {
        const key = subscriptionKey(s.name);
        const chargedAfter = !!key && txns.some((t) => subscriptionKey(t.description) === key && new Date(t.date) > new Date(s.cancelRequestedAt));
        cancelCheck = verifyCancellation({ requestedAt: s.cancelRequestedAt, frequency: s.frequency, chargedAfter });
        if (cancelCheck.state === 'confirmed') promote.push(s._id);
      }
      // Ready-computed next renewal date so clients don't re-implement the date math.
      const nextRenewal = s.status === 'active' ? computeNextRenewal(s) : null;
      // Badges (6.1): price up/down, charged twice, renews tomorrow default, not
      // charged this month. recentCharges is newest-first; [0] is the current charge.
      const history = Array.isArray(s.recentCharges) ? s.recentCharges : [];
      let priceChange = null;
      if (history.length >= 2) {
        const [curr, prev] = history;
        const currPlan = subscriptionSignals.planFromNarration(curr.description);
        const prevPlan = subscriptionSignals.planFromNarration(prev.description);
        if (currPlan && prevPlan && subscriptionSignals.isPlanRename(prevPlan, currPlan, curr.date)) {
          priceChange = { type: 'renamed', to: currPlan };
        } else {
          priceChange = subscriptionSignals.priceChangeBadge(prev.amount, curr.amount);
        }
      }
      const chargedTwiceThisMonth = history.length >= 2 && subscriptionSignals.chargedTwice(
        history.filter((h) => new Date(h.date).toISOString().slice(0, 7) === new Date().toISOString().slice(0, 7)).map((h) => h.date),
      );
      const renewsTomorrow = s.status === 'active' && nextRenewal
        && new Date(nextRenewal).toDateString() === new Date(Date.now() + 86400000).toDateString()
        && subscriptionSignals.effectiveRemindRenewal(s);
      const notChargedThisMonth = s.status === 'active' && subscriptionSignals.notChargedThisMonth(s);
      return { ...s, guide, cancelCheck, nextRenewal, priceChange, chargedTwice: chargedTwiceThisMonth, renewsTomorrow, notChargedThisMonth };
    });
    // Persist confirmed cancellations, and move anything two cycles overdue to
    // Stopped automatically (section 12 edge cases: "two missed cycles... Stopped").
    const stop = out.filter((s) => s.status === 'active' && subscriptionSignals.shouldStop(s)).map((s) => s._id);
    if (promote.length) {
      try { await Subscription.updateMany({ _id: { $in: promote }, userId: uid }, { $set: { status: 'cancelled' } }); } catch (e) { console.error('[subs/promote]', e.message); }
      for (const s of out) if (promote.some((id) => String(id) === String(s._id))) s.status = 'cancelled';
    }
    if (stop.length) {
      try { await Subscription.updateMany({ _id: { $in: stop }, userId: uid, status: 'active' }, { $set: { status: 'stopped' } }); } catch (e) { console.error('[subs/stop]', e.message); }
      for (const s of out) if (stop.some((id) => String(id) === String(s._id))) s.status = 'stopped';
    }
    res.json(out); // array shape preserved; clients gate on plan / billing status
  } catch (e) { console.error('[subscriptions]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Auto-detect likely subscriptions from the user's transactions: recurring
// charges to the same merchant, similar amount, across multiple months.
// Recurring charges that look like subscriptions the user isn't tracking yet.
async function detectSubscriptions(userId) {
  const [txns, existing] = await Promise.all([
    Transaction.find({ userId, type: 'expense' }, { description: 1, amount: 1, date: 1, category: 1 }).lean(),
    Subscription.find({ userId }, { name: 1 }).lean(),
  ]);
  const dismissed = await DismissedDetection.find({ userId }, { key: 1 }).lean();
  const existingKeys = new Set([
    ...existing.map(s => subscriptionKey(s.name)),
    ...dismissed.map(d => d.key),
  ].filter(Boolean));

  // Group transactions by merchant signature.
  const groups = new Map();
  for (const t of txns) {
    const key = subscriptionKey(t.description);
    if (!key) continue;
    const g = groups.get(key) || { key, brand: brandFor(t.description), amounts: [], months: new Set(), descs: {}, category: t.category, lastDate: t.date };
    g.amounts.push(Math.abs(t.amount));
    g.months.add(new Date(t.date).toISOString().slice(0, 7));
    g.descs[t.description] = (g.descs[t.description] || 0) + 1;
    if (new Date(t.date) > new Date(g.lastDate)) g.lastDate = t.date;
    groups.set(key, g);
  }

  const median = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  const candidates = [];
  for (const g of groups.values()) {
    if (existingKeys.has(g.key)) continue;          // already tracked
    if (g.months.size < 2) continue;                // must recur across months
    const med = median(g.amounts);
    if (med <= 0) continue;
    // Amounts should be roughly consistent (within 25% of the median).
    const consistent = g.amounts.filter(a => Math.abs(a - med) <= med * 0.25).length;
    if (consistent < 2) continue;
    // Representative name = most frequent original description, trimmed.
    const name = g.brand ? g.brand.name : Object.entries(g.descs).sort((a, b) => b[1] - a[1])[0][0].slice(0, 40).trim();
    candidates.push({
      key: g.key,
      name,
      cost: Math.round(med),
      frequency: 'monthly',
      category: g.category || 'Subscriptions',
      occurrences: g.months.size,
      lastSeen: g.lastDate,
    });
  }
  candidates.sort((a, b) => b.occurrences - a.occurrences || b.cost - a.cost);
  return candidates.slice(0, 12);
}

app.get('/api/subscriptions/detect', auth, async (req, res) => {
  try { res.json(await detectSubscriptions(req.user._id)); }
  catch (e) { console.error('[subscriptions/detect]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Regular payments (13.3): rent, school fees, ajo, family support, loan repayments -
// recurring charges to a person or business that are not a known subscription
// brand. Stored in the same Subscription collection (isRegularPayment: true) so
// there is one detector and one "track this" upsert path, not a second catalogue,
// but kept out of GET /api/subscriptions and its Coming-up row.
app.get('/api/regular-payments/detect', auth, async (req, res) => {
  try {
    const all = await detectSubscriptions(req.user._id);
    res.json(all.filter((d) => !brandFor(d.name)));
  } catch (e) { console.error('[regular-payments/detect]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/regular-payments', auth, async (req, res) => {
  try {
    const now = new Date();
    const rows = await Subscription.find({ userId: req.user._id, isRegularPayment: true }).sort({ createdAt: -1 }).lean();
    const out = rows.map((r) => ({
      ...r,
      // "Not paid yet this month" (in-app only, never a push) once the expected date
      // is more than 5 days past.
      missed: r.status === 'active' && regularPaymentsLib.missedBadge(r.nextPayment, now),
      // Big yearly/termly payments show a monthly tracking line ("About NGN X a
      // month gets you there"); monthly ones have nothing to track toward.
      trackingPerMonth: r.frequency === 'yearly' ? regularPaymentsLib.trackingLine(r.cost, r.frequency) : null,
      reminderLeadDays: regularPaymentsLib.reminderLeadDays(r.frequency),
    }));
    res.json(out);
  } catch (e) { console.error('[regular-payments/list]', e.message); res.status(500).json({ message: 'Server error' }); }
});
// Added by hand: "Rent, NGN 600,000, every year, next on 1 March."
app.post('/api/regular-payments', auth, async (req, res) => {
  try {
    const { name, amount, frequency, nextDue, category } = req.body;
    if (!name || !amount) return res.status(400).json({ message: 'Name and amount required' });
    const freq = frequency === 'yearly' ? 'yearly' : 'monthly';
    const nextPayment = nextDue ? new Date(nextDue) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const renewalDay = !isNaN(nextPayment) ? nextPayment.getDate() : undefined;
    const row = new Subscription({
      userId: req.user._id, name, cost: parseFloat(amount), frequency: freq,
      category: category || 'Housing', status: 'active', nextPayment, renewalDay,
      isRegularPayment: true,
    });
    await row.save();
    res.status(201).json(row);
  } catch (e) { console.error('[regular-payments/create]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.put('/api/regular-payments/:id', auth, async (req, res) => {
  try {
    const row = await Subscription.findOne({ _id: req.params.id, userId: req.user._id, isRegularPayment: true });
    if (!row) return res.status(404).json({ message: 'Not found' });
    const { name, amount, frequency, status, nextDue, remindDaysBefore } = req.body;
    if (name !== undefined) row.name = name;
    if (amount !== undefined) row.cost = parseFloat(amount);
    if (frequency !== undefined) row.frequency = frequency === 'yearly' ? 'yearly' : 'monthly';
    if (status !== undefined) row.status = status;
    if (nextDue !== undefined) { const d = new Date(nextDue); if (!isNaN(d)) { row.nextPayment = d; row.renewalDay = d.getDate(); } }
    if (remindDaysBefore !== undefined) row.remindDaysBefore = Math.max(0, Math.min(30, Number(remindDaysBefore) || 0));
    await row.save();
    res.json(row);
  } catch (e) { console.error('[regular-payments/update]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/regular-payments/:id', auth, async (req, res) => {
  try {
    const row = await Subscription.findOneAndDelete({ _id: req.params.id, userId: req.user._id, isRegularPayment: true });
    const key = row && (row.sourceKey || subscriptionKey(row.name));
    if (key) await DismissedDetection.updateOne({ userId: req.user._id, key }, { $setOnInsert: { userId: req.user._id, key } }, { upsert: true }).catch(() => {});
    res.json({ message: 'Deleted' });
  } catch (e) { console.error('[regular-payments/delete]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/subscriptions', auth, async (req, res) => {
  try {
    const { name, cost, frequency, category, remindDaysBefore } = req.body;
    if (!name || !cost) return res.status(400).json({ message: 'Name and cost required' });
    const now = new Date();
    const freq = frequency || 'monthly';
    // Renewal day: explicit, else inferred from a supplied last-charge date (tracking a
    // detected charge), so reminders have a real date to work from.
    const lastCharge = req.body.lastCharge ? new Date(req.body.lastCharge) : null;
    let renewalDay = Number(req.body.renewalDay) || null;
    if (!renewalDay && lastCharge && !isNaN(lastCharge)) renewalDay = lastCharge.getDate();
    if (renewalDay && (renewalDay < 1 || renewalDay > 31)) renewalDay = null;
    let nextPayment;
    if (renewalDay) {
      nextPayment = computeNextRenewal({ renewalDay, frequency: freq, lastCharge }, now);
    } else {
      nextPayment = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    }
    const sub = new Subscription({
      userId: req.user._id, name, cost: parseFloat(cost),
      frequency: freq, category: category || 'Entertainment',
      status: 'active', nextPayment,
      renewalDay: renewalDay || undefined,
      remindDaysBefore: remindDaysBefore != null ? Math.max(0, Math.min(30, Number(remindDaysBefore))) : 3,
      lastCharge: lastCharge && !isNaN(lastCharge) ? lastCharge : undefined,
    });
    await sub.save();
    res.status(201).json(sub);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.put('/api/subscriptions/:id', auth, async (req, res) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, userId: req.user._id });
    if (!sub) return res.status(404).json({ message: 'Not found' });
    const { name, cost, frequency, category, status, renewalDay, remindDaysBefore, remindRenewal } = req.body;
    if (name !== undefined) { sub.name = name; sub.needsName = false; }
    if (cost !== undefined) sub.cost = parseFloat(cost);
    if (frequency !== undefined) sub.frequency = frequency;
    if (category !== undefined) sub.category = category;
    if (status !== undefined) sub.status = status;
    if (remindDaysBefore !== undefined) sub.remindDaysBefore = Math.max(0, Math.min(30, Number(remindDaysBefore) || 0));
    if (remindRenewal !== undefined) sub.remindRenewal = remindRenewal === null ? null : !!remindRenewal;
    if (renewalDay !== undefined) {
      const rd = Number(renewalDay);
      sub.renewalDay = rd >= 1 && rd <= 31 ? rd : undefined;
      if (sub.renewalDay) sub.nextPayment = computeNextRenewal(sub);
    }
    await sub.save();
    res.json(sub);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/subscriptions/:id', auth, async (req, res) => {
  try {
    const sub = await Subscription.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (sub) await settleNotifications(req.user._id, sub._id);
    // One we found ourselves stays gone: the next charge must not bring it back.
    const key = sub && sub.autoDetected ? (sub.sourceKey || subscriptionKey(sub.name)) : '';
    if (key) await DismissedDetection.updateOne({ userId: req.user._id, key }, { $setOnInsert: { userId: req.user._id, key } }, { upsert: true }).catch(() => {});
    res.json({ message: 'Deleted', dismissedKey: key || null });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Dismiss a detected recurring charge as "not a subscription" so /detect stops
// resurfacing it. Keyed by the merchant signature the detector groups on.
app.post('/api/subscriptions/dismiss-detected', auth, async (req, res) => {
  try {
    // The detector's own key when the client has it; a display name can be shortened.
    const key = (typeof req.body?.key === 'string' && req.body.key.trim().slice(0, 120)) || subscriptionKey((req.body?.name || '').toString());
    if (!key) return res.status(400).json({ message: 'Nothing to dismiss.' });
    await DismissedDetection.updateOne(
      { userId: req.user._id, key },
      { $setOnInsert: { userId: req.user._id, key } },
      { upsert: true },
    );
    res.json({ ok: true, key });
  } catch (e) {
    if (e && e.code === 11000) return res.json({ ok: true }); // already dismissed
    console.error('[dismiss-detected]', e.message); res.status(500).json({ message: 'Server error' });
  }
});

// Undo a dismissal (the 5-second undo after 'Not one').
app.post('/api/subscriptions/undismiss-detected', auth, async (req, res) => {
  try {
    const key = (typeof req.body?.key === 'string' && req.body.key.trim().slice(0, 120)) || subscriptionKey((req.body?.name || '').toString());
    if (!key) return res.status(400).json({ message: 'Nothing to restore.' });
    await DismissedDetection.deleteOne({ userId: req.user._id, key });
    res.json({ ok: true });
  } catch (e) { console.error('[undismiss-detected]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// C1: start the assisted cancellation: mark it 'cancelling', stamp the baseline we
// verify against, and hand back the step-by-step guide for this provider.
app.post('/api/subscriptions/:id/start-cancel', auth, async (req, res) => {
  try {
    if (!hasFeature(req.user, 'cancel')) return res.status(402).json(upgradeRequired('cancel'));
    const sub = await Subscription.findOne({ _id: req.params.id, userId: req.user._id });
    if (!sub) return res.status(404).json({ message: 'Not found' });
    sub.status = 'cancelling';
    sub.cancelRequestedAt = new Date();
    await sub.save();
    await settleNotifications(req.user._id, sub._id);
    res.json({ subscription: sub, guide: cancelGuideFor(sub.name) });
  } catch (e) { console.error('[start-cancel]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// The user confirms it's fully cancelled (or we stop tracking it as active).
app.post('/api/subscriptions/:id/mark-cancelled', auth, async (req, res) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, userId: req.user._id });
    if (!sub) return res.status(404).json({ message: 'Not found' });
    sub.status = 'cancelled';
    await sub.save();
    await settleNotifications(req.user._id, sub._id);
    res.json(sub);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Undo: the user decided to keep the subscription after all.
app.post('/api/subscriptions/:id/keep', auth, async (req, res) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, userId: req.user._id });
    if (!sub) return res.status(404).json({ message: 'Not found' });
    sub.status = 'active';
    sub.cancelRequestedAt = null;
    sub.keptAt = new Date();
    await sub.save();
    await settleNotifications(req.user._id, sub._id);
    res.json(sub);
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Superadmin routes
app.get('/api/admin/users', auth, superAdminAuth, async (req, res) => {
  try {
    const users = await User.find({}).select('-password -resetToken -resetTokenExpiry').sort({ createdAt: -1 });
    const usersWithStats = await Promise.all(users.map(async (user) => {
      const transactionCount = await Transaction.countDocuments({ userId: user._id });
      const incomeAgg = await Transaction.aggregate([{ $match: { userId: user._id, type: 'income' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
      const expenseAgg = await Transaction.aggregate([{ $match: { userId: user._id, type: 'expense' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
      return { ...user.toObject(), stats: { transactionCount, totalIncome: incomeAgg[0]?.total || 0, totalExpenses: Math.abs(expenseAgg[0]?.total || 0) } };
    }));
    res.json(usersWithStats);
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
app.patch('/api/admin/users/:id/role', auth, superAdminAuth, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'superadmin'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    if (req.params.id === req.user._id.toString()) return res.status(400).json({ message: 'Cannot change your own role' });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'Role updated', user });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
// Grant / revoke scoped newsletter access (composer only, not the rest of admin).
app.patch('/api/admin/users/:id/newsletter-editor', auth, superAdminAuth, async (req, res) => {
  try {
    const enabled = !!req.body.enabled;
    const user = await User.findByIdAndUpdate(req.params.id, { newsletterEditor: enabled }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: enabled ? 'Newsletter access granted' : 'Newsletter access revoked', user: { id: user._id, email: user.email, newsletterEditor: user.newsletterEditor } });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
// Grant / revoke a plan for a user (how testers and comped users get one). `plan` =
// 'free'|'pro' (Plus)|'student'|'sync' (Pro)|'power'; optional `months` sets an expiry. A Student
// plan still needs a current verification to count. Billing flips the same fields.
app.patch('/api/admin/users/:id/plan', auth, superAdminAuth, async (req, res) => {
  try {
    const { plan, months } = req.body;
    if (!['free', 'pro', 'student', 'sync', 'power'].includes(plan)) return res.status(400).json({ message: 'Invalid plan' });
    const update = { plan };
    if (plan !== 'free') update.planExpiry = months ? new Date(Date.now() + Number(months) * 30 * 24 * 60 * 60 * 1000) : null;
    else update.planExpiry = null;
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: `Plan set to ${plan}`, user: { id: user._id, email: user.email, plan: user.plan, planExpiry: user.planExpiry } });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});

app.patch('/api/admin/users/:id/status', auth, superAdminAuth, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) return res.status(400).json({ message: 'Cannot change your own status' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ message: `User ${user.isActive ? 'activated' : 'deactivated'}`, user: { id: user._id, name: user.name, isActive: user.isActive } });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/admin/users/:id', auth, superAdminAuth, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) return res.status(400).json({ message: 'Cannot delete your own account' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    await deleteUserData(user._id, user.email);
    res.json({ message: 'User and all associated data deleted' });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});
// Self-audit (14): every superadmin-gated request, logged by superAdminAuth
// above. Lets the owner review staff access to user data, including their own.
app.get('/api/admin/access-log', auth, superAdminAuth, async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 200, 500);
    const log = await AdminAccessLog.find({}).sort({ createdAt: -1 }).limit(limit).lean();
    res.json({ log });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/admin/stats', auth, superAdminAuth, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const activeUsers = await User.countDocuments({ role: 'user', isActive: true });
    const totalTransactions = await Transaction.countDocuments();
    const totalBudgets = await Budget.countDocuments();
    const recentUsers = await User.find({ role: 'user' }).select('-password').sort({ createdAt: -1 }).limit(5);
    const incomeAgg = await Transaction.aggregate([{ $match: { type: 'income' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
    const expenseAgg = await Transaction.aggregate([{ $match: { type: 'expense' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
    const waitlistCount = await Waitlist.countDocuments();
    res.json({ totalUsers, activeUsers, inactiveUsers: totalUsers - activeUsers, totalTransactions, totalBudgets, waitlistCount, platformIncome: incomeAgg[0]?.total || 0, platformExpenses: Math.abs(expenseAgg[0]?.total || 0), recentUsers });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});

// Core metrics (superadmin): acquisition, activation, engagement, retention, money
// and import health, counted by lib/metrics. Aggregates only: no names, amounts or
// transaction content leave this endpoint. ?weeks= (4-26, default 8).
app.get('/api/admin/metrics', auth, superAdminAuth, async (req, res) => {
  try {
    const weeks = Math.max(4, Math.min(26, Number(req.query.weeks) || 8));
    const now = new Date();
    const today = metrics.lagosDay(now);
    const from = new Date(now.getTime() - (weeks * 7 + 7) * 86400000);
    const since30 = new Date(now.getTime() - 30 * 86400000);
    const [userDocs, days, firstTxns, bySource, corrections, waitlist] = await Promise.all([
      User.find({ role: 'user' }).select('createdAt signupClient plan planExpiry planEverPaid student role').lean(),
      ActivityDay.find({ day: { $gte: metrics.lagosDay(from) } }).select('userId day -_id').lean(),
      Transaction.aggregate([
        { $sort: { date: 1 } },
        { $group: { _id: '$userId', date: { $first: '$date' }, source: { $first: '$source' } } },
      ]).option({ allowDiskUse: true }),
      Transaction.aggregate([
        { $match: { createdAt: { $gte: since30 } } },
        { $group: { _id: '$source', total: { $sum: 1 }, review: { $sum: { $cond: [{ $in: ['$parseConfidence', ['low', 'medium']] }, 1, 0] } } } },
      ]),
      ParseCorrection.countDocuments({ createdAt: { $gte: since30 } }),
      Waitlist.countDocuments(),
    ]);
    const users = userDocs.map((u) => ({ id: String(u._id), createdAt: u.createdAt, client: u.signupClient || '' }));
    const userIds = new Set(users.map((u) => u.id));
    const ownDays = days.filter((d) => userIds.has(String(d.userId)));
    res.json({
      generatedAt: now, today, weeks,
      totals: { users: users.length, waitlist },
      signups: metrics.signupsByWeek(users, today, weeks),
      activation: metrics.activation(users, firstTxns.filter((t) => userIds.has(String(t._id))).map((t) => ({ userId: String(t._id), date: t.date, source: t.source })), today, weeks),
      active: metrics.activeCounts(ownDays, today),
      retention: metrics.retention(users, ownDays, today, weeks),
      money: metrics.money(userDocs, plans, now),
      imports: metrics.imports(bySource.map((r) => ({ source: r._id || 'manual', total: r.total, review: r.review })), corrections),
    });
  } catch (e) { console.error('[admin/metrics]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Email diagnostics (superadmin): sends a test mail through Brevo and returns the
// provider's real error so misconfiguration is obvious.
//   GET /api/admin/test-email            -> sends to your own account email
//   GET /api/admin/test-email?to=x@y.com -> sends to a specific address
app.get('/api/admin/test-email', auth, superAdminAuth, async (req, res) => {
  const diag = { BREVO_API_KEY_set: emailConfigured(), sender: senderEmail(), senderName: senderName() };
  if (!emailConfigured()) return res.status(400).json({ ok: false, message: 'Email is not configured. Set BREVO_API_KEY.', diag });
  try {
    const to = (req.query.to || req.user.email);
    await sendEmail({ to, subject: 'Automonie email test', text: 'If you can read this, email sending works.' });
    res.json({ ok: true, message: `Test email sent to ${to}. Check inbox and spam.`, diag });
  } catch (err) {
    // Brevo errors carry the real reason in the HTTP response body.
    const apiMsg = err.response?.data?.message || err.response?.data?.code;
    res.status(502).json({ ok: false, message: apiMsg || 'Send failed', status: err.response?.status || null, diag });
  }
});
// Idempotent: with the correct setup key, creates a superadmin - or, if the email
// already exists, promotes that account and resets its password to the one given.
app.post('/api/admin/setup', authLimiter, async (req, res) => {
  try {
    // Disabled by default. Because the original setup key leaked via git history,
    // the endpoint stays off unless ALLOW_ADMIN_SETUP=true is set in the env
    // (set it temporarily only when you need to create/promote an admin).
    if (process.env.ALLOW_ADMIN_SETUP !== 'true') {
      return res.status(403).json({ message: 'Admin setup is disabled.' });
    }
    const { setupKey, name, email, password } = req.body;
    if (!process.env.ADMIN_SETUP_KEY || !safeEqual(setupKey, process.env.ADMIN_SETUP_KEY)) {
      return res.status(403).json({ message: 'Invalid setup key' });
    }
    if (!email || !password) return res.status(400).json({ message: 'email and password are required' });
    if (passwordProblem(password)) return res.status(400).json({ message: passwordProblem(password) });
    const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      existing.role = 'superadmin';
      existing.password = hashedPassword;
      existing.isActive = true;
      await existing.save();
      return res.json({ message: 'Existing account promoted to superadmin', email: existing.email });
    }
    const superAdmin = new User({ name: name || 'Admin', email: email.toLowerCase().trim(), password: hashedPassword, role: 'superadmin' });
    await superAdmin.save();
    res.status(201).json({ message: 'Superadmin created', email: superAdmin.email });
  } catch (error) { res.status(500).json({ message: 'Server error' }); }
});

const paystackHeaders = () => ({ Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' });
const koboToNaira = (kobo) => Math.round(kobo) / 100;

// Paystack webhook: plan payments, and card payments for airtime and bills.
app.post('/api/paystack/webhook', async (req, res) => {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) return res.sendStatus(200);
    const hash = crypto.createHmac('sha512', secret).update(req.rawBody || Buffer.from('')).digest('hex');
    if (!safeEqual(hash, req.headers['x-paystack-signature'])) return res.sendStatus(401);
    const event = req.body;
    const d = event?.data || {};
    // A card payment for airtime / a bill: confirm it and buy (once, see settleBill).
    if (event?.event === 'charge.success' && d.metadata?.purpose === 'bill' && billPay.config().enabled) {
      const rec = await BillPayment.findById(d.metadata.billPaymentId).catch(() => null);
      if (rec) await settleBill(rec, d);
    }
    if (event?.event === 'charge.success' && d.metadata?.purpose === 'pro_subscription') {
      let user = d.metadata?.userId ? await User.findById(d.metadata.userId).catch(() => null) : null;
      if (!user && d.customer?.email) user = await User.findOne({ email: d.customer.email });
      if (user) await grantProFromCharge(user, d, 'checkout');
    }
    res.sendStatus(200);
  } catch (e) {
    console.error('[paystack/webhook]', e.message);
    res.sendStatus(200);
  }
});

// ── Airtime, data, TV and electricity (behind FEATURE_BILL_PAYMENTS, off by default) ──
// Card pass-through only (lib/billPay): the user pays the exact amount by card through
// Paystack; the server confirms that payment with Paystack, then buys from VTpass. A
// clear decline is refunded through Paystack. An unclear outcome stays "pending" and is
// re-checked by reconcileBillPayments, never refunded blind.
const testOnly = (v) => (process.env.NODE_ENV !== 'production' && v) || '';
const VTPASS_BASE = () => testOnly(process.env.VTPASS_TEST_BASE) || (billPay.config().sandbox ? 'https://sandbox.vtpass.com/api' : 'https://vtpass.com/api');
const PAYSTACK_BASE = () => testOnly(process.env.PAYSTACK_TEST_BASE) || 'https://api.paystack.co';
const vtpassPostHeaders = () => ({ 'api-key': process.env.VTPASS_API_KEY, 'secret-key': process.env.VTPASS_SECRET_KEY, 'Content-Type': 'application/json' });
const vtpassGetHeaders = () => ({ 'api-key': process.env.VTPASS_API_KEY, 'public-key': process.env.VTPASS_PUBLIC_KEY });

const billPaymentSchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  billType:      { type: String, enum: ['airtime', 'data', 'tv', 'electricity'], required: true },
  serviceID:     { type: String, required: true },
  provider:      { type: String, default: '' },
  phone:         { type: String, default: '' },
  billersCode:   { type: String, default: '' },
  variationCode: { type: String, default: '' },
  planName:      { type: String, default: '' },
  meterType:     { type: String, default: '' },
  amount:        { type: Number, required: true },  // naira bought from VTpass
  chargeNaira:   { type: Number, required: true },  // naira charged to the card (amount + fee)
  requestId:     { type: String, required: true, unique: true }, // VTpass
  paystackRef:   { type: String, default: '', index: true },
  status:        { type: String, enum: ['awaiting_payment', 'paying', 'pending', 'completed', 'refund_pending', 'refunded', 'expired'], default: 'awaiting_payment', index: true },
  token:         { type: String, default: '' },     // electricity token
  providerRef:   { type: String, default: '' },
  message:       { type: String, default: '' },
}, { timestamps: true });
const BillPayment = mongoose.model('BillPayment', billPaymentSchema);

const billOut = (b) => ({
  id: b._id, billType: b.billType, provider: b.provider, description: billPay.label(b), amount: b.amount, chargeNaira: b.chargeNaira,
  status: b.status, token: b.token || undefined, createdAt: b.createdAt,
});
const billPayOn = (req, res, next) => (billPay.config().enabled ? next() : res.status(404).json({ message: 'Not available.' }));

// Plans and bouquets from VTpass, cached briefly (they change rarely).
const variationCache = new Map();
async function vtpassVariations(serviceID) {
  const hit = variationCache.get(serviceID);
  if (hit && hit.at > Date.now() - 10 * 60000) return hit.list;
  const r = await axios.get(`${VTPASS_BASE()}/service-variations`, { headers: vtpassGetHeaders(), params: { serviceID }, timeout: 20000 });
  const raw = r.data?.content?.varations || r.data?.content?.variations || [];
  const list = raw.map((v) => ({ code: v.variation_code, name: v.name, amount: Number(v.variation_amount) || 0 }));
  variationCache.set(serviceID, { at: Date.now(), list });
  return list;
}

// Give the card payment back through Paystack. If Paystack can't take the refund now,
// it stays refund_pending and the next check tries again.
async function refundBill(rec, why) {
  try {
    await axios.post(`${PAYSTACK_BASE()}/refund`, { transaction: rec.paystackRef }, { headers: paystackHeaders(), timeout: 20000 });
    const r = await BillPayment.findOneAndUpdate({ _id: rec._id, status: { $in: ['paying', 'pending', 'refund_pending'] } }, { $set: { status: 'refunded', message: why } }, { new: true });
    if (r) await createNotification(r.userId, { type: 'info', title: 'Payment refunded', message: `${billPay.label(r)} didn’t go through, so your card payment is being refunded.`, dedupeKey: `billpay-refund:${r._id}` }).catch(() => {});
    return r || BillPayment.findById(rec._id);
  } catch (e) {
    console.error('[billpay/refund]', e.response?.status || e.message);
    await BillPayment.updateOne({ _id: rec._id }, { $set: { status: 'refund_pending', message: why } });
    return BillPayment.findById(rec._id);
  }
}

// The outcome of a VTpass purchase, applied once. Delivered: recorded as spending;
// failed: refunded to the card; anything else: pending, re-checked later.
async function applyBillOutcome(rec, outcome, data) {
  const t = data?.content?.transactions || {};
  if (outcome === 'delivered') {
    const done = await BillPayment.findOneAndUpdate({ _id: rec._id, status: { $in: ['paying', 'pending'] } },
      { $set: { status: 'completed', token: String(t.token || data?.token || data?.purchased_code || '').slice(0, 120), providerRef: String(t.transactionId || ''), message: 'Delivered' } }, { new: true });
    if (!done) return BillPayment.findById(rec._id);
    await new Transaction({ userId: done.userId, date: new Date(), description: billPay.label(done), amount: -Math.abs(done.chargeNaira), category: billPay.CATEGORY[done.billType], type: 'expense', source: 'manual', paymentMethod: 'card' }).save().catch(() => {});
    await createNotification(done.userId, { type: 'success', title: 'Payment complete', message: `${billPay.label(done)}${done.token ? `. Token: ${done.token}` : ''}`, dedupeKey: `billpay:${done._id}` }).catch(() => {});
    return done;
  }
  if (outcome === 'failed') return refundBill(rec, String(data?.response_description || 'Declined by the provider').slice(0, 120));
  await BillPayment.updateOne({ _id: rec._id, status: 'paying' }, { $set: { status: 'pending', message: 'Waiting for the provider to confirm' } });
  return BillPayment.findById(rec._id);
}

// A confirmed card payment: buy from VTpass, exactly once (the status claim makes the
// webhook and the app's confirm call race safely).
async function settleBill(rec, tx) {
  if (!rec || rec.status !== 'awaiting_payment') return rec;
  const why = billPay.checkCharge(tx, rec);
  if (why === 'not paid') return rec;
  const claimed = await BillPayment.findOneAndUpdate({ _id: rec._id, status: 'awaiting_payment' }, { $set: { status: 'paying' } }, { new: true });
  if (!claimed) return BillPayment.findById(rec._id);
  // Paid, but not for this exact purchase: give the money back rather than guess.
  if (why) return refundBill(claimed, `Payment did not match (${why})`);
  let data = null;
  try {
    data = (await axios.post(`${VTPASS_BASE()}/pay`, billPay.vtpassPayload(claimed, claimed.requestId), { headers: vtpassPostHeaders(), timeout: 45000 })).data;
  } catch (e) {
    console.error('[billpay/pay]', e.response?.status || e.message);
    // The call may have failed AFTER VTpass delivered: ask before deciding anything.
    try { data = (await axios.post(`${VTPASS_BASE()}/requery`, { request_id: claimed.requestId }, { headers: vtpassPostHeaders(), timeout: 20000 })).data; } catch { data = null; }
  }
  return applyBillOutcome(claimed, billPay.readVtpass(data), data);
}

const paystackVerify = async (reference) => (await axios.get(`${PAYSTACK_BASE()}/transaction/verify/${encodeURIComponent(reference)}`, { headers: paystackHeaders(), timeout: 20000 })).data?.data || null;

// Re-check anything unfinished: pending purchases (requery VTpass), refunds Paystack
// couldn't take yet, purchases stuck mid-call, and card payments the app never
// confirmed (verify with Paystack). Runs every 10 minutes and from the crons.
async function reconcileBillPayments(now = new Date()) {
  if (!billPay.config().enabled) return { skipped: true };
  const ago = (min) => new Date(now.getTime() - min * 60000);
  const out = { checked: 0 };
  const stuck = await BillPayment.find({ $or: [{ status: 'pending', updatedAt: { $lte: ago(5) } }, { status: 'paying', updatedAt: { $lte: ago(15) } }] }).limit(50);
  for (const rec of stuck) {
    out.checked += 1;
    let data = null;
    try { data = (await axios.post(`${VTPASS_BASE()}/requery`, { request_id: rec.requestId }, { headers: vtpassPostHeaders(), timeout: 20000 })).data; } catch { continue; }
    if (rec.status === 'paying') await BillPayment.updateOne({ _id: rec._id, status: 'paying' }, { $set: { status: 'pending' } });
    await applyBillOutcome(rec, billPay.readVtpass(data), data);
  }
  for (const rec of await BillPayment.find({ status: 'refund_pending' }).limit(50)) { out.checked += 1; await refundBill(rec, rec.message); }
  for (const rec of await BillPayment.find({ status: 'awaiting_payment', createdAt: { $lte: ago(10) } }).limit(50)) {
    out.checked += 1;
    let tx = null;
    try { tx = rec.paystackRef ? await paystackVerify(rec.paystackRef) : null; } catch { continue; }
    if (tx?.status === 'success') await settleBill(rec, tx);
    else if (rec.createdAt <= ago(24 * 60)) await BillPayment.updateOne({ _id: rec._id, status: 'awaiting_payment' }, { $set: { status: 'expired', message: 'Not paid' } });
  }
  return out;
}
setInterval(() => { reconcileBillPayments().catch((e) => console.error('[billpay:interval]', e.message)); }, 10 * 60 * 1000);

app.get('/api/billpay/config', auth, (req, res) => {
  const cfg = billPay.config();
  res.json({ enabled: cfg.enabled, providers: billPay.PROVIDERS, feeNaira: cfg.feeNaira, maxNaira: cfg.maxNaira, minNaira: cfg.minNaira });
});

app.get('/api/billpay/variations', auth, billPayOn, async (req, res) => {
  const serviceID = String(req.query.serviceID || '');
  if (![...billPay.PROVIDERS.data, ...billPay.PROVIDERS.tv].some((p) => p.id === serviceID)) return res.status(400).json({ message: 'Choose a provider.' });
  try { res.json({ serviceID, variations: await vtpassVariations(serviceID) }); }
  catch (e) { console.error('[billpay/variations]', e.response?.status || e.message); res.status(502).json({ message: 'Could not load the plans. Try again.' }); }
});

// Check a smartcard or meter number and show whose it is before paying.
app.post('/api/billpay/verify', auth, billPayOn, async (req, res) => {
  const v = billPay.validateOrder({ ...req.body, phone: req.body?.phone || '08030000000', amount: 1000, variationCode: req.body?.variationCode || 'x' });
  if (!v.ok || !['tv', 'electricity'].includes(v.order.billType)) return res.status(400).json({ message: v.message || 'Nothing to check.' });
  try {
    const body = { billersCode: v.order.billersCode, serviceID: v.order.serviceID, ...(v.order.billType === 'electricity' ? { type: v.order.meterType } : {}) };
    const c = (await axios.post(`${VTPASS_BASE()}/merchant-verify`, body, { headers: vtpassPostHeaders(), timeout: 20000 })).data?.content || {};
    if (c.error || c.WrongBillersCode) return res.status(400).json({ message: 'That number wasn’t recognised. Check it and try again.' });
    res.json({ customerName: c.Customer_Name || '', address: c.Address || '' });
  } catch (e) { console.error('[billpay/verify]', e.response?.status || e.message); res.status(502).json({ message: 'Could not check that number. Try again.' }); }
});

// Start a purchase: record it, then open a Paystack card payment for the exact amount.
app.post('/api/billpay/checkout', authLimiter, auth, billPayOn, async (req, res) => {
  try {
    const cfg = billPay.config();
    const v = billPay.validateOrder(req.body, cfg);
    if (!v.ok) return res.status(400).json({ message: v.message });
    const variations = ['data', 'tv'].includes(v.order.billType) ? await vtpassVariations(v.order.serviceID) : [];
    const p = billPay.priceOrder(v.order, variations, cfg);
    if (!p.ok) return res.status(400).json({ message: p.message });
    const rec = await BillPayment.create({ ...p.order, userId: req.user._id, chargeNaira: p.chargeNaira, requestId: billPay.requestId() });
    const r = await axios.post(`${PAYSTACK_BASE()}/transaction/initialize`, {
      email: req.user.email, amount: Math.round(p.chargeNaira * 100), channels: ['card'],
      metadata: { purpose: 'bill', billPaymentId: String(rec._id), userId: String(req.user._id) },
      ...(process.env.BILLS_CALLBACK_URL ? { callback_url: process.env.BILLS_CALLBACK_URL } : {}),
    }, { headers: paystackHeaders(), timeout: 20000 });
    const d = r.data?.data || {};
    rec.paystackRef = d.reference || '';
    await rec.save();
    res.json({ authorization_url: d.authorization_url, reference: d.reference, bill: billOut(rec) });
  } catch (e) { console.error('[billpay/checkout]', e.response?.status || e.message); res.status(502).json({ message: 'Could not start the payment. Try again.' }); }
});

// The app returns from Paystack: confirm the card payment, then buy.
app.post('/api/billpay/confirm', auth, billPayOn, async (req, res) => {
  try {
    const reference = String(req.body?.reference || '');
    const rec = reference ? await BillPayment.findOne({ paystackRef: reference, userId: req.user._id }) : null;
    if (!rec) return res.status(404).json({ message: 'Purchase not found.' });
    const done = rec.status === 'awaiting_payment' ? await settleBill(rec, await paystackVerify(reference)) : rec;
    res.json({ bill: billOut(done) });
  } catch (e) { console.error('[billpay/confirm]', e.response?.status || e.message); res.status(502).json({ message: 'Could not confirm the payment yet. We’ll keep checking.' }); }
});

app.get('/api/billpay/history', auth, async (req, res) => {
  const items = await BillPayment.find({ userId: req.user._id, status: { $ne: 'expired' } }).sort({ createdAt: -1 }).limit(30).lean();
  res.json({ items: items.map(billOut) });
});

app.post('/api/cron/billpay', async (req, res) => {
  if (!cronAuthorized(req)) return res.status(401).json({ message: 'Unauthorized' });
  res.json(await reconcileBillPayments());
});

// ── Automonie Pro subscription (Paystack) ───────────────────────────────────────
// ── Student plan: verification ──────────────────────────────────────────────────
// Three ways in: a code sent to an allow-listed school email; a student ID photo
// (or, for corps members, a state code and call-up letter) checked by an admin; or a
// campaign code handed out at a talk. Verification lasts a year, with a reminder two
// weeks before; a lapsed verification drops a Student plan to Free.
const studentDomainSchema = new mongoose.Schema({
  domain: { type: String, required: true, unique: true, lowercase: true, trim: true },
  institution: { type: String, default: '' },
}, { timestamps: true });
const StudentDomain = mongoose.model('StudentDomain', studentDomainSchema);

// Uploads waiting for an admin. The image is deleted as soon as it's decided.
const studentReviewSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind:        { type: String, enum: ['student_id', 'nysc'], required: true },
  institution: { type: String, default: '' },
  matric:      { type: String, default: '' },
  stateCode:   { type: String, default: '' },
  image:       { type: Buffer, select: false },
  contentType: { type: String, default: '' },
  status:      { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  reason:      { type: String, default: '' },
  decidedBy:   { type: String, default: '' },
  decidedAt:   { type: Date },
}, { timestamps: true });
const StudentReview = mongoose.model('StudentReview', studentReviewSchema);

// Codes handed out at campus or CDS talks, each with a usage limit.
const campaignCodeSchema = new mongoose.Schema({
  code:      { type: String, required: true, unique: true, uppercase: true, trim: true },
  label:     { type: String, default: '' },
  maxUses:   { type: Number, default: 100 },
  uses:      { type: Number, default: 0 },
  expiresAt: { type: Date, default: null },
  active:    { type: Boolean, default: true },
}, { timestamps: true });
const CampaignCode = mongoose.model('CampaignCode', campaignCodeSchema);

// The allow-list lives in the database (editable in admin); seeded from the file
// whenever it's empty.
async function studentDomains() {
  if (!(await StudentDomain.estimatedDocumentCount())) {
    const seed = require('./data/student-domains.json').domains;
    await StudentDomain.insertMany(seed.map((domain) => ({ domain })), { ordered: false }).catch(() => {});
  }
  return (await StudentDomain.find({}, { domain: 1 }).lean()).map((d) => d.domain);
}

const STUDENT_VALID_DAYS = 365;
const hashCode = (c) => crypto.createHash('sha256').update(String(c)).digest('hex');
function markStudentVerified(user, method, extra = {}) {
  const now = new Date();
  user.student = {
    ...(user.student?.toObject ? user.student.toObject() : user.student || {}),
    ...extra,
    status: 'verified', method, verifiedAt: now,
    expiresAt: new Date(now.getTime() + STUDENT_VALID_DAYS * 86400000),
    reminderSentAt: null, rejectReason: '', otpHash: '', otpExpires: null, otpAttempts: 0, pendingEmail: '',
  };
}
const studentOut = (u) => {
  const s = u.student || {};
  return {
    status: s.status || 'none', method: s.method || '', institution: s.institution || '',
    schoolEmail: s.schoolEmail || '', expiresAt: s.expiresAt || null, rejectReason: s.rejectReason || '',
    freeUsed: !!s.freeUsed, pendingEmail: s.pendingEmail || '',
  };
};

app.get('/api/student/status', auth, (req, res) => res.json(studentOut(req.user)));

// 1. School email: send a 6-digit code to an allow-listed address.
app.post('/api/student/email', authLimiter, auth, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const domain = studentLib.schoolDomainFor(email, await studentDomains());
    if (!domain) return res.status(400).json({ message: 'That isn’t a school email we recognise. Use your institution email, or verify with your student ID instead.' });
    if (!emailConfigured()) return res.status(503).json({ message: 'Email isn’t available right now. Try the student ID option.' });
    const code = studentLib.newCode(() => crypto.randomInt(0, 1e6) / 1e6);
    req.user.student = { ...(req.user.student?.toObject?.() || req.user.student || {}), pendingEmail: email, otpHash: hashCode(code), otpExpires: new Date(Date.now() + 15 * 60000), otpAttempts: 0 };
    await req.user.save();
    await sendEmail({
      to: email,
      subject: 'Your Automonie student code',
      text: `Your code is ${code}. It expires in 15 minutes. If you didn't ask for it, ignore this email.`,
      html: `<p style="font-family:Poppins,Arial,sans-serif;font-size:15px">Your Automonie student code is</p><p style="font-family:Poppins,Arial,sans-serif;font-size:28px;font-weight:700;letter-spacing:4px">${code}</p><p style="font-family:Poppins,Arial,sans-serif;font-size:13px;color:#5B6B7A">It expires in 15 minutes. If you didn't ask for it, ignore this email.</p>`,
    });
    res.json({ ok: true, sentTo: email });
  } catch (e) { console.error('[student/email]', e.message); res.status(500).json({ message: 'Could not send the code. Try again.' }); }
});
app.post('/api/student/email/verify', authLimiter, auth, async (req, res) => {
  try {
    const s = req.user.student || {};
    if (!s.otpHash || !s.otpExpires || new Date(s.otpExpires) < new Date()) return res.status(400).json({ message: 'That code has expired. Ask for a new one.' });
    if ((s.otpAttempts || 0) >= 5) return res.status(429).json({ message: 'Too many tries. Ask for a new code.' });
    if (!safeEqual(hashCode(String(req.body?.code || '').trim()), s.otpHash)) {
      req.user.student.otpAttempts = (s.otpAttempts || 0) + 1;
      await req.user.save();
      return res.status(400).json({ message: 'That code doesn’t match.' });
    }
    const email = s.pendingEmail;
    const domain = studentLib.schoolDomainFor(email, await studentDomains());
    const inst = domain ? (await StudentDomain.findOne({ domain }).lean())?.institution || '' : '';
    markStudentVerified(req.user, 'email', { schoolEmail: email, institution: inst || domain || '' });
    await req.user.save();
    res.json(studentOut(req.user));
  } catch (e) { console.error('[student/verify]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// 2. Student ID, or 3. NYSC state code + call-up letter: an admin checks the upload.
const studentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(png|jpe?g|webp|heic)$/.test(file.mimetype) || file.mimetype === 'application/pdf'),
});
async function queueStudentReview(req, res, kind) {
  if (!req.file) return res.status(400).json({ message: kind === 'nysc' ? 'Add a photo of your call-up letter.' : 'Add a photo of your student ID.' });
  const fields = { institution: String(req.body.institution || '').trim().slice(0, 120), matric: String(req.body.matric || '').trim().slice(0, 40) };
  if (kind === 'student_id' && (!fields.institution || !fields.matric)) return res.status(400).json({ message: 'Add your institution and matric number.' });
  let stateCode = '';
  if (kind === 'nysc') {
    stateCode = studentLib.normalizeStateCode(req.body.stateCode);
    if (!stateCode) return res.status(400).json({ message: 'Enter your state code like LA/25A/1234.' });
  }
  await StudentReview.updateMany({ userId: req.user._id, status: 'pending' }, { $set: { status: 'rejected', reason: 'Replaced by a newer upload', decidedAt: new Date() }, $unset: { image: 1 } });
  await StudentReview.create({ userId: req.user._id, kind, ...fields, stateCode, image: req.file.buffer, contentType: req.file.mimetype });
  req.user.student = { ...(req.user.student?.toObject?.() || req.user.student || {}), status: req.user.student?.status === 'verified' ? 'verified' : 'pending', rejectReason: '' };
  await req.user.save();
  res.json(studentOut(req.user));
}
app.post('/api/student/id', auth, (req, res) => studentUpload.single('image')(req, res, (err) => {
  if (err) return res.status(400).json({ message: err.message || 'Upload failed' });
  queueStudentReview(req, res, 'student_id').catch((e) => { console.error('[student/id]', e.message); res.status(500).json({ message: 'Server error' }); });
}));
app.post('/api/student/nysc', auth, (req, res) => studentUpload.single('image')(req, res, (err) => {
  if (err) return res.status(400).json({ message: err.message || 'Upload failed' });
  queueStudentReview(req, res, 'nysc').catch((e) => { console.error('[student/nysc]', e.message); res.status(500).json({ message: 'Server error' }); });
}));

// 4. Campaign code (from a talk): verifies straight away while uses remain.
app.post('/api/student/code', authLimiter, auth, async (req, res) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ message: 'Enter the code.' });
    const now = new Date();
    const hit = await CampaignCode.findOneAndUpdate(
      { code, active: true, $expr: { $lt: ['$uses', '$maxUses'] }, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
      { $inc: { uses: 1 } }, { new: true },
    );
    if (!hit) return res.status(400).json({ message: 'That code isn’t valid, or it has been used up.' });
    markStudentVerified(req.user, 'code', { institution: hit.label || '' });
    await req.user.save();
    res.json(studentOut(req.user));
  } catch (e) { console.error('[student/code]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Start the Student plan: the first time, the free months; after that, checkout.
app.post('/api/student/start', auth, async (req, res) => {
  try {
    if (!plans.studentVerified(req.user, new Date())) return res.status(403).json({ message: 'Verify that you’re a student first.' });
    const cfg = plans.config();
    if (!req.user.student.freeUsed) {
      const base = req.user.plan === 'student' && req.user.planExpiry > new Date() ? req.user.planExpiry : new Date();
      req.user.plan = 'student';
      req.user.planExpiry = new Date(new Date(base).getTime() + cfg.studentFreeDays * 86400000);
      req.user.student.freeUsed = true;
      await req.user.save();
      await createNotification(req.user._id, { type: 'success', title: 'Student plan active', message: `Free until ${req.user.planExpiry.toLocaleDateString('en-NG', { dateStyle: 'medium' })}, then ₦${cfg.studentPrice} a month.` }).catch(() => {});
      return res.json({ ok: true, plan: 'student', planExpiry: req.user.planExpiry, free: true });
    }
    res.json({ ok: false, checkout: true, plan: 'student', priceNaira: cfg.studentPrice });
  } catch (e) { console.error('[student/start]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Admin: the review queue (pattern of the feedback inbox), codes and the domain list.
app.get('/api/admin/student-reviews', auth, superAdminAuth, async (req, res) => {
  try {
    const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
    const rows = await StudentReview.find({ status }).sort({ createdAt: status === 'pending' ? 1 : -1 }).limit(200).populate('userId', 'name email').lean();
    res.json({ items: rows.map((r) => ({ id: r._id, kind: r.kind, institution: r.institution, matric: r.matric, stateCode: r.stateCode, status: r.status, reason: r.reason, createdAt: r.createdAt, decidedAt: r.decidedAt, user: r.userId ? { name: r.userId.name, email: r.userId.email } : null })) });
  } catch (e) { console.error('[admin/student-reviews]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/admin/student-reviews/:id/image', auth, superAdminAuth, async (req, res) => {
  try {
    const r = await StudentReview.findById(req.params.id).select('+image contentType');
    if (!r || !r.image) return res.status(404).end();
    res.set('Content-Type', r.contentType || 'application/octet-stream');
    res.set('Cache-Control', 'no-store');
    res.send(r.image);
  } catch { res.status(404).end(); }
});
app.post('/api/admin/student-reviews/:id/decision', auth, superAdminAuth, async (req, res) => {
  try {
    const approve = req.body?.approve === true;
    const reason = String(req.body?.reason || '').trim().slice(0, 300);
    if (!approve && !reason) return res.status(400).json({ message: 'Give a reason so the student knows what to fix.' });
    const r = await StudentReview.findOneAndUpdate(
      { _id: req.params.id, status: 'pending' },
      { $set: { status: approve ? 'approved' : 'rejected', reason, decidedBy: req.user.email, decidedAt: new Date() }, $unset: { image: 1 } },
      { new: true },
    );
    if (!r) return res.status(404).json({ message: 'Already decided, or not found.' });
    const u = await User.findById(r.userId);
    if (u) {
      if (approve) markStudentVerified(u, r.kind === 'nysc' ? 'nysc' : 'id', { institution: r.kind === 'nysc' ? `NYSC ${r.stateCode}` : r.institution });
      else u.student = { ...(u.student?.toObject?.() || u.student || {}), status: u.student?.status === 'verified' ? 'verified' : 'rejected', rejectReason: reason };
      await u.save();
      await createNotification(u._id, approve
        ? { type: 'success', title: 'You’re verified', message: 'Your Student plan is ready to start in Settings.' }
        : { type: 'info', title: 'We couldn’t verify you yet', message: reason }).catch(() => {});
    }
    res.json({ ok: true });
  } catch (e) { console.error('[admin/student-decision]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.get('/api/admin/campaign-codes', auth, superAdminAuth, async (req, res) => {
  res.json({ items: await CampaignCode.find().sort({ createdAt: -1 }).lean() });
});
app.post('/api/admin/campaign-codes', auth, superAdminAuth, async (req, res) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 30);
    if (code.length < 4) return res.status(400).json({ message: 'Codes need at least 4 letters or digits.' });
    const doc = await CampaignCode.create({
      code, label: String(req.body?.label || '').slice(0, 80),
      maxUses: Math.max(1, Math.min(100000, Number(req.body?.maxUses) || 100)),
      expiresAt: req.body?.expiresAt ? new Date(req.body.expiresAt) : null,
    });
    res.status(201).json(doc);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'That code already exists.' });
    console.error('[admin/campaign-codes]', e.message); res.status(500).json({ message: 'Server error' });
  }
});
app.patch('/api/admin/campaign-codes/:id', auth, superAdminAuth, async (req, res) => {
  const doc = await CampaignCode.findByIdAndUpdate(req.params.id, { $set: { active: req.body?.active !== false } }, { new: true }).catch(() => null);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  res.json(doc);
});
app.get('/api/admin/student-domains', auth, superAdminAuth, async (req, res) => {
  await studentDomains();
  res.json({ items: await StudentDomain.find().sort({ domain: 1 }).lean() });
});
app.post('/api/admin/student-domains', auth, superAdminAuth, async (req, res) => {
  try {
    const domain = String(req.body?.domain || '').trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return res.status(400).json({ message: 'Enter a domain like unilag.edu.ng.' });
    const doc = await StudentDomain.findOneAndUpdate({ domain }, { $set: { domain, institution: String(req.body?.institution || '').slice(0, 120) } }, { upsert: true, new: true });
    res.status(201).json(doc);
  } catch (e) { console.error('[admin/student-domains]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/admin/student-domains/:id', auth, superAdminAuth, async (req, res) => {
  await StudentDomain.deleteOne({ _id: req.params.id }).catch(() => {});
  res.json({ ok: true });
});

// Daily: remind students two weeks before their verification lapses; when it does,
// mark it expired and drop a Student plan to Free. Also tell users once when their
// Plus trial has ended, so it's never a surprise.
async function sweepStudentsAndTrials(now = new Date()) {
  const soon = new Date(now.getTime() + 14 * 86400000);
  const remind = await User.find({ 'student.status': 'verified', 'student.expiresAt': { $gt: now, $lte: soon }, 'student.reminderSentAt': null }).limit(500);
  for (const u of remind) {
    await createNotification(u._id, { type: 'info', title: 'Re-verify your student status', message: `Your verification ends on ${new Date(u.student.expiresAt).toLocaleDateString('en-NG', { dateStyle: 'medium' })}. Re-verify in Settings to keep the Student plan.` }).catch(() => {});
    if (emailConfigured()) {
      await sendEmail({ to: u.email, subject: 'Re-verify your Automonie student status', text: 'Your student verification ends in two weeks. Open Automonie, go to Settings, then Plans, and verify again to keep the Student price.' }).catch(() => {});
    }
    u.student.reminderSentAt = now;
    await u.save();
  }
  const lapsed = await User.find({ 'student.status': 'verified', 'student.expiresAt': { $lte: now } }).limit(500);
  for (const u of lapsed) {
    u.student.status = 'expired';
    if (u.plan === 'student') { u.plan = 'free'; u.planExpiry = null; }
    await u.save();
    await createNotification(u._id, { type: 'info', title: 'Student plan paused', message: 'Your student verification lapsed, so you’re on Free. Verify again in Settings to switch back.' }).catch(() => {});
  }
  const cfg = plans.config();
  const trialCut = new Date(now.getTime() - cfg.trialDays * 86400000);
  const trialsEnded = await User.find({ createdAt: { $lte: trialCut, $gt: new Date(trialCut.getTime() - 7 * 86400000) }, trialEndNotified: { $ne: true }, planEverPaid: { $ne: true } }).select('_id plan planExpiry role createdAt planEverPaid student').limit(1000);
  for (const u of trialsEnded) {
    if (plans.entitlement(u, now).tier !== 'free') continue;
    await createNotification(u._id, { type: 'info', title: 'Your Plus trial has ended', message: 'You’re on Free now: everything you added stays. Plus features like receipt scanning and report exports are in Settings, then Plans.' }).catch(() => {});
    await User.updateOne({ _id: u._id }, { $set: { trialEndNotified: true } });
  }
  return { reminded: remind.length, lapsed: lapsed.length, trialsEnded: trialsEnded.length };
}

// Built but LAUNCH-GATED by proCheckoutReady() (needs PAYSTACK_SECRET_KEY +
// PRO_CHECKOUT_ENABLED=true). checkout → Paystack → verify/webhook grants Pro; a
// saved authorization lets the daily cron renew it. Extends from the later of now /
// current expiry so paying early never loses days.

// Grant (or extend) Pro from a successful Paystack charge. Idempotent on reference.
// kind = 'checkout' (user paid) or 'renewal' (cron charged the saved card).
async function grantProFromCharge(user, data, kind = 'checkout') {
  const reference = data.reference;
  if (!reference) return null;
  if (await ProPayment.findOne({ reference })) return { already: true }; // processed
  const months = Math.max(1, Math.min(12, Number(data.metadata?.months) || 1));
  const amount = koboToNaira(data.amount || 0);
  const base = user.planExpiry && new Date(user.planExpiry) > new Date() ? new Date(user.planExpiry) : new Date();
  const expiry = new Date(base.getTime() + months * 30 * 24 * 60 * 60 * 1000);
  const paidPlan = ['pro', 'student', 'sync', 'power'].includes(data.metadata?.plan) ? data.metadata.plan : 'pro';
  user.plan = paidPlan;
  user.planExpiry = expiry;
  user.planEverPaid = true;
  const authz = data.authorization;
  if (authz && authz.reusable && authz.authorization_code) {
    user.proSub = {
      authorizationCode: authz.authorization_code,
      last4: authz.last4 || '', cardType: authz.card_type || '',
      autoRenew: true, lastReference: reference,
    };
  } else if (user.proSub) {
    user.proSub.lastReference = reference;
  }
  await user.save();
  await new ProPayment({ userId: user._id, reference, amount, months, kind }).save();
  try {
    const planName = (plans.catalog().find((p) => p.code === paidPlan) || {}).name || 'Plus';
    await createNotification(user._id, { type: 'success', title: `Automonie ${planName} active`, message: `You're on ${planName} until ${expiry.toLocaleDateString('en-NG', { dateStyle: 'medium' })}.` });
    await logActivity(user._id, { type: 'pro_subscribed', title: `Automonie ${planName}`, message: kind === 'renewal' ? 'Auto-renewed' : 'Subscribed', amount });
  } catch { /* non-fatal */ }
  return { plan: paidPlan, planExpiry: expiry };
}

// ── Google Play Billing (the Play Store app) ────────────────────────────────────
// The app buys through Google Play and sends the purchase token here; Google's own
// answer decides the plan. Renewals, cancellations and refunds arrive as real-time
// developer notifications (Pub/Sub push) and are looked up the same way.
const playAccountSecret = () => process.env.PLAY_ACCOUNT_SECRET || JWT_SECRET;
async function playAccountIdFor(user) {
  const id = googlePlay.accountIdFor(user._id, playAccountSecret());
  if (user.playAccountId !== id) await User.updateOne({ _id: user._id }, { $set: { playAccountId: id } });
  return id;
}

// Record Google's answer for a token and, when it is the token that sets this user's
// plan (or a new entitled purchase), update the plan. Acknowledges new purchases.
async function applyPlaySubscription(user, token, info, cfg) {
  await PlayPurchase.updateOne({ token }, {
    $set: { userId: user._id, productId: info.productId, plan: info.plan, expiry: info.expiry, entitled: info.entitled, autoRenew: info.autoRenew, test: info.test },
  }, { upsert: true });
  if (info.entitled) {
    user.plan = info.plan;
    user.planExpiry = info.expiry;
    user.planEverPaid = true;
    user.playToken = token;
    if (user.proSub?.autoRenew) user.proSub.autoRenew = false; // Play renews now, not Paystack
    await user.save();
  } else if (user.playToken === token || user.playToken === info.linkedToken) {
    user.planExpiry = info.expiry; // on hold, paused, refunded or expired: access ends
    await user.save();
  }
  if (info.needsAck && !info.pending) await googlePlay.acknowledge(info.productId, token, cfg);
}

app.post('/api/billing/play/verify', auth, async (req, res) => {
  try {
    const cfg = googlePlay.config();
    if (!googlePlay.configured(cfg)) return res.status(503).json({ message: 'Payments aren’t available yet.' });
    const token = String(req.body?.purchaseToken || '').slice(0, 512);
    if (!token) return res.status(400).json({ message: 'Missing purchase' });
    const info = googlePlay.readSubscription(await googlePlay.getSubscription(token, cfg), cfg);
    if (!info) return res.status(400).json({ message: 'We couldn’t find that purchase.' });
    const mine = await playAccountIdFor(req.user);
    const bound = await PlayPurchase.findOne({ token }).select('userId').lean();
    if ((info.accountId && info.accountId !== mine) || (bound && String(bound.userId) !== String(req.user._id))) {
      return res.status(409).json({ message: 'This purchase belongs to another Automonie account.' });
    }
    if (info.pending) return res.status(202).json({ pending: true, message: 'Your payment is pending. Your plan starts as soon as Google confirms it.' });
    await applyPlaySubscription(req.user, token, info, cfg);
    res.json({ isPro: isPro(req.user), plan: req.user.plan, planExpiry: req.user.planExpiry });
  } catch (e) { console.error('[billing/play/verify]', e.message); res.status(502).json({ message: 'We couldn’t confirm the purchase with Google. Try again.' }); }
});

// Pub/Sub push endpoint. The push subscription URL carries ?secret=PLAY_RTDN_SECRET.
// Errors return 500 so Pub/Sub retries; anything not ours is accepted and dropped.
app.post('/api/billing/play/rtdn', async (req, res) => {
  const cfg = googlePlay.config();
  if (!cfg.rtdnSecret || !safeEqual(String(req.query.secret || ''), cfg.rtdnSecret)) return res.status(403).end();
  const token = googlePlay.rtdnToken(req.body);
  if (!token || !googlePlay.configured(cfg)) return res.status(204).end();
  try {
    const info = googlePlay.readSubscription(await googlePlay.getSubscription(token, cfg), cfg);
    if (!info) return res.status(204).end();
    const known = await PlayPurchase.findOne({ token: { $in: [token, info.linkedToken].filter(Boolean) } }).select('userId').lean();
    const user = known ? await User.findById(known.userId) : (info.accountId ? await User.findOne({ playAccountId: info.accountId }) : null);
    if (user) await applyPlaySubscription(user, token, info, cfg);
    res.status(204).end();
  } catch (e) { console.error('[billing/play/rtdn]', e.message); res.status(500).end(); }
});

// Start Pro checkout: returns the Paystack authorization_url to open.
app.post('/api/billing/checkout', auth, async (req, res) => {
  try {
    if (!proCheckoutReady()) return res.status(503).json({ message: 'Checkout is not available yet.' });
    const months = Math.max(1, Math.min(12, Number(req.body.months) || 1));
    const planCode = ['pro', 'student', 'sync', 'power'].includes(req.body.plan) ? req.body.plan : 'pro';
    const plan = plans.catalog().find((p) => p.code === planCode);
    if (!plan.onSale || !(plan.priceNaira > 0)) return res.status(400).json({ message: `${plan.name} isn't on sale yet.` });
    if (planCode === 'student' && !plans.studentVerified(req.user, new Date())) return res.status(403).json({ message: 'Verify that you’re a student first.' });
    const amount = plan.priceNaira * months;
    const payload = {
      email: req.user.email,
      amount: amount * 100,
      metadata: { userId: req.user._id.toString(), purpose: 'pro_subscription', plan: planCode, months },
      channels: ['card'],
    };
    if (process.env.PRO_CALLBACK_URL) payload.callback_url = process.env.PRO_CALLBACK_URL;
    const r = await axios.post('https://api.paystack.co/transaction/initialize', payload, { headers: paystackHeaders(), timeout: 20000 });
    const d = r.data?.data || {};
    res.json({ authorization_url: d.authorization_url, access_code: d.access_code, reference: d.reference, amount, months });
  } catch (err) {
    console.error('[billing/checkout]', err.response?.data || err.message);
    res.status(502).json({ message: 'Could not start checkout. Try again.' });
  }
});

// Verify a Pro checkout by reference (belt-and-suspenders alongside the webhook).
app.post('/api/billing/verify', auth, async (req, res) => {
  try {
    if (!proCheckoutReady()) return res.status(503).json({ message: 'Checkout is not available yet.' });
    const reference = (req.body.reference || '').toString();
    if (!reference) return res.status(400).json({ message: 'reference is required' });
    const r = await axios.get(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: paystackHeaders(), timeout: 20000 });
    const d = r.data?.data || {};
    if (d.status !== 'success') return res.status(402).json({ message: 'Payment not completed.' });
    if (d.metadata?.purpose !== 'pro_subscription') return res.status(400).json({ message: 'Not a plan payment.' });
    await grantProFromCharge(req.user, d, 'checkout');
    const u = await User.findById(req.user._id).select('plan planExpiry proSub');
    res.json({ plan: u.plan, planExpiry: u.planExpiry, isPro: isPro(u), autoRenew: !!u.proSub?.autoRenew });
  } catch (err) {
    console.error('[billing/verify]', err.response?.data || err.message);
    res.status(502).json({ message: 'Could not verify the payment.' });
  }
});

// Turn auto-renew off/on. Off = user keeps Pro until it expires, then lapses to free.
app.post('/api/billing/auto-renew', auth, async (req, res) => {
  try {
    const on = !!req.body.enabled;
    const user = await User.findById(req.user._id);
    if (!user.proSub) user.proSub = {};
    user.proSub.autoRenew = on && !!user.proSub.authorizationCode;
    await user.save();
    res.json({ autoRenew: user.proSub.autoRenew });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Cron: renew Pro for users whose plan expires within ~24h and who have auto-renew +
// a saved card. Charges the saved authorization; grantProFromCharge extends them.
app.post('/api/cron/renew-pro', async (req, res) => {
  try {
    if (!cronAuthorized(req)) return res.sendStatus(401);
    if (!proCheckoutReady()) return res.json({ renewed: 0, skipped: 'not-live' });
    const soon = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const due = await User.find({
      plan: { $in: ['pro', 'student', 'sync', 'power'] }, 'proSub.autoRenew': true,
      'proSub.authorizationCode': { $nin: ['', null] },
      planExpiry: { $lte: soon },
    }).limit(200);
    let renewed = 0, failed = 0;
    for (const user of due) {
      try {
        if (user.plan === 'student' && !plans.studentVerified(user, new Date())) continue;
        const price = (plans.catalog().find((p) => p.code === user.plan) || {}).priceNaira;
        if (!(price > 0)) continue;
        const r = await axios.post('https://api.paystack.co/transaction/charge_authorization',
          { email: user.email, amount: price * 100, authorization_code: user.proSub.authorizationCode,
            metadata: { userId: user._id.toString(), purpose: 'pro_subscription', plan: user.plan, months: 1 } },
          { headers: paystackHeaders(), timeout: 20000 });
        const d = r.data?.data || {};
        if (d.status === 'success') { await grantProFromCharge(user, d, 'renewal'); renewed++; }
        else { failed++; await createNotification(user._id, { type: 'info', title: 'Renewal failed', message: 'We couldn’t charge your card. Update it to keep your plan.' }); }
      } catch (e) { failed++; console.error('[renew-pro]', user._id.toString(), e.response?.data || e.message); }
    }
    res.json({ renewed, failed, considered: due.length });
  } catch (e) { console.error('[renew-pro]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// --------------------------
// Bank linking via Mono (auto-import). Keys-pending: inert until MONO_* env vars
// are set. Public key is exposed to the frontend for the Connect widget; the
// secret key is used server-side to exchange the auth code and pull transactions.
// --------------------------
const MONO_BASE = 'https://api.withmono.com/v2';
const monoConfigured = () => !!(process.env.MONO_SECRET_KEY && process.env.MONO_PUBLIC_KEY);
const monoHeaders = () => ({ 'mono-sec-key': process.env.MONO_SECRET_KEY, 'Content-Type': 'application/json' });

// Config for the frontend widget + current link status.
// All of a user's linked accounts (falls back to the legacy single field).
const userBankAccounts = (user) => {
  if (user.linkedBanks && user.linkedBanks.length) return user.linkedBanks;
  if (user.linkedBank?.accountId) return [user.linkedBank];
  return [];
};
// Move the legacy single linkedBank into the linkedBanks array (once).
const migrateLegacyBank = (user) => {
  if (!user.linkedBanks) user.linkedBanks = [];
  if (!user.linkedBanks.length && user.linkedBank?.accountId) {
    user.linkedBanks.push({
      provider: user.linkedBank.provider || 'mono', accountId: user.linkedBank.accountId,
      institution: user.linkedBank.institution || '', accountName: user.linkedBank.accountName || '',
      lastSynced: user.linkedBank.lastSynced || null,
    });
    user.linkedBank = { provider: '', accountId: '', institution: '', accountName: '', lastSynced: null };
  }
};

app.get('/api/bank/mono-config', auth, async (req, res) => {
  const banks = userBankAccounts(req.user).map((b) => ({
    accountId: b.accountId, institution: b.institution || '', accountName: b.accountName || '', lastSynced: b.lastSynced || null,
  }));
  res.json({
    enabled: monoConfigured(),
    publicKey: process.env.MONO_PUBLIC_KEY || '',
    connected: banks.length > 0,
    banks,
  });
});

// Hosted Mono Connect page for the mobile app. The app opens this in an in-app
// browser (expo-web-browser) passing a `redirect` deep link; the Mono widget
// runs here and, on success, redirects to `redirect?code=...` which the app
// captures. The public key is injected server-side (it is a public value).
// NOTE: confirm the connect.js CDN/global when MONO_* keys are added.
// HTTP→deep-link bridge. Chrome Custom Tabs won't follow a JS navigation to a
// custom scheme, but it follows an HTTP 302 to one - so the Mono page returns
// here and we redirect to the app's deep link, closing the in-app browser.
app.get('/bank/return', (req, res) => {
  const to = String(req.query.to || '');
  if (!/^(finpilot:|exp:|exps:)\/\//i.test(to)) return res.status(400).send('Invalid redirect');
  res.redirect(302, to);
});

app.get('/bank/mono-connect', (req, res) => {
  const redirect = String(req.query.redirect || '');
  if (!redirect) return res.status(400).send('Missing redirect');
  // Only allow the app's own deep links - blocks open-redirect / reflected XSS.
  if (!/^(finpilot:|exp:|exps:)\/\//i.test(redirect)) return res.status(400).send('Invalid redirect');
  const publicKey = process.env.MONO_PUBLIC_KEY || '';
  const sep = redirect.includes('?') ? '&' : '?';
  const htmlEsc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const jsStr = (s) => JSON.stringify(s).replace(/</g, '\\u003c');
  res.set('Content-Type', 'text/html');
  // Override helmet's default CSP for this page so the Mono Connect widget
  // (external script + inline init + its iframe/network calls) can load.
  res.set('Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://connect.mono.co https://*.mono.co; " +
    "style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; " +
    "connect-src https:; frame-src https:;");
  res.send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connect your bank</title>
<style>html,body{height:100%;margin:0;font-family:system-ui,-apple-system,sans-serif;background:#000000;color:#e3e9f2;display:grid;place-items:center;text-align:center}
.box{max-width:340px;padding:24px}.sp{width:38px;height:38px;border:4px solid rgba(255,255,255,.18);border-top-color:#00a862;border-radius:50%;margin:0 auto 16px;animation:s 1s linear infinite}
@keyframes s{to{transform:rotate(360deg)}}a.b{display:inline-block;margin-top:16px;background:#00a862;color:#fff;text-decoration:none;padding:11px 22px;border-radius:10px;font-weight:700}
#dbg{margin-top:16px;font-size:11px;line-height:1.5;color:#7fe9d6;text-align:left;max-height:42vh;overflow:auto;white-space:pre-wrap;word-break:break-word;background:rgba(255,255,255,.04);border-radius:8px;padding:8px}</style></head>
<body><div class="box"><div class="sp"></div><p id="msg">Opening secure bank connection…</p>
<a class="b" id="cancel" href="${htmlEsc(redirect + sep + 'status=closed')}">Back to app</a>
<pre id="dbg"></pre></div>
<script type="module">
  const KEY=${jsStr(publicKey)};
  const REDIRECT=${jsStr(redirect)};
  const SEP=${jsStr(sep)};
  let done=false, loaded=false;
  // Chrome Custom Tabs blocks ALL programmatic navigation to an app deep link
  // (JS location.replace AND a server 302 both silently no-op) - only a real
  // user tap is honored. So every outcome resolves to a one-tap button that
  // carries the result (the auth code, or a status) back into the app.
  const go=(q)=>{
    if(done) return; done=true; clearTimeout(guard);
    const btn=document.getElementById('cancel'), sp=document.querySelector('.sp');
    const success = q.indexOf('code=')===0 && q.length>5;
    if(btn){ btn.setAttribute('href', REDIRECT+SEP+q); btn.textContent = success ? 'Finish - open Automonie' : 'Back to app'; }
    if(msgEl) msgEl.textContent = success ? '✓ Bank linked! Tap Finish to continue.'
      : (q.indexOf('status=timeout')===0 ? 'Timed out - tap to return.' : 'Tap to return to the app.');
    if(sp) sp.style.display='none';
    log(success ? '✓ READY - tap Finish' : 'READY - tap Back to app');
  };
  const msgEl=document.getElementById('msg'), dbgEl=document.getElementById('dbg');
  const log=(m)=>{ if(msgEl) msgEl.textContent=m; if(dbgEl) dbgEl.textContent += m + '\\n'; };
  window.addEventListener('error', (e)=>log('JS ERROR: '+((e&&e.message)||e)));
  window.addEventListener('unhandledrejection', (e)=>log('REJECT: '+((e&&e.reason&&(e.reason.message||e.reason))||'')));
  log('key: '+(KEY ? (KEY.slice(0,8)+'… ('+KEY.length+' chars)') : 'MISSING'));

  // Bounce back only if the widget never became ready (so we don't interrupt a
  // legitimately-open picker).
  const guard=setTimeout(()=>{ if(!loaded && !done){ log('TIMEOUT - widget never opened. Returning…'); setTimeout(()=>go('status=timeout'),1600);} }, 25000);

  async function loadConnect(){
    try{
      log('1) import ESM…');
      const m = await import('https://cdn.jsdelivr.net/npm/@mono.co/connect.js@2.2.0/+esm');
      if(typeof m.default==='function'){ log('   ESM ok (default)'); return m.default; }
      if(typeof m.Connect==='function'){ log('   ESM ok (Connect)'); return m.Connect; }
      log('   ESM loaded, no constructor');
    }catch(e){ log('   ESM failed: '+((e&&e.message)||e)); }
    log('2) load UMD script…');
    await new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@mono.co/connect.js@2.2.0/dist/index.js'; s.onload=res; s.onerror=()=>rej(new Error('UMD blocked/failed')); document.head.appendChild(s); });
    const C = window.Connect || window.MonoConnect;
    log('   UMD '+(typeof C==='function'?'ok':'no constructor'));
    return C;
  }

  if(!KEY){ clearTimeout(guard); log('NOT CONFIGURED - MONO_PUBLIC_KEY is empty on the server.'); }
  else{
    (async()=>{
      try{
        const Connect = await loadConnect();
        if(typeof Connect!=='function') throw new Error('constructor unavailable');
        log('3) new Connect + setup…');
        let opened=false;
        let connect;
        const openOnce=(from)=>{ if(opened||done) return; opened=true; log('4) open() ['+from+']'); try{ connect.open(); }catch(e){ log('open() error: '+((e&&e.message)||e)); } };
        connect = new Connect({
          key: KEY, scope: 'auth',
          onLoad: ()=>{ loaded=true; log('onLoad - widget ready'); openOnce('onLoad'); },
          onSuccess: (res)=>{ log('onSuccess'); const code=(res&&(res.code||(res.getAuthCode&&res.getAuthCode())))||''; go('code='+encodeURIComponent(code)); },
          onClose: ()=>{ log('onClose'); go('status=closed'); },
          onEvent: (ev)=>{ try{ log('event: '+((ev&&(ev.type||ev.eventName))||JSON.stringify(ev))); }catch(_){ } },
        });
        connect.setup();
        setTimeout(()=>openOnce('fallback-3s'), 3000);
      }catch(e){ clearTimeout(guard); log('FATAL: '+((e&&e.message)||'unknown')); setTimeout(()=>go('status=error'),2500); }
    })();
  }
</script></body></html>`);
});

// Exchange the Mono Connect auth code for an account id and link it.
app.post('/api/bank/connect', auth, async (req, res) => {
  if (!monoConfigured()) return res.status(503).json({ message: 'Bank linking is not configured yet.' });
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ message: 'Missing authorization code' });
    const exch = await axios.post(`${MONO_BASE}/accounts/auth`, { code }, { headers: monoHeaders(), timeout: 20000 });
    const accountId = exch.data?.data?.id || exch.data?.id;
    if (!accountId) return res.status(502).json({ message: 'Could not link account (no id returned)' });
    // Pull account metadata (bank name + account holder) for display.
    let institution = '', accountName = '';
    try {
      const info = await axios.get(`${MONO_BASE}/accounts/${accountId}`, { headers: monoHeaders(), timeout: 20000 });
      const acct = info.data?.data?.account || info.data?.account || info.data?.data || {};
      institution = acct.institution?.name || '';
      accountName = acct.name || '';
    } catch { /* metadata is best-effort */ }
    migrateLegacyBank(req.user);
    if (req.user.linkedBanks.some((b) => b.accountId === accountId)) {
      return res.json({ connected: true, institution, accountName, alreadyLinked: true });
    }
    req.user.linkedBanks.push({ provider: 'mono', accountId, institution, accountName, lastSynced: null });
    await req.user.save();
    res.json({ connected: true, institution, accountName });
  } catch (err) {
    console.error('[bank/connect]', err.response?.data || err.message);
    res.status(502).json({ message: err.response?.data?.message || 'Could not link your bank. Try again.' });
  }
});

// --- Sync rate caps (control Mono cost). Mono bills per page of transactions
// returned, and even an "empty" refresh bills. So automatic syncs run only at
// the plan's cadence, and manual syncs have a shorter floor to stop hammering. ---
const _DAY = 24 * 60 * 60 * 1000;
const SYNC_AUTO_MS   = { free: 7 * _DAY,               pro: 1 * _DAY };
const SYNC_MANUAL_MS = { free: 4 * 60 * 60 * 1000,     pro: 1 * 60 * 60 * 1000 };
const planKey = (user) => (user?.plan === 'pro' ? 'pro' : 'free');
function syncDue(acct, plan, manual) {
  const interval = (manual ? SYNC_MANUAL_MS : SYNC_AUTO_MS)[plan] || SYNC_AUTO_MS.free;
  const last = acct.lastSyncAttempt ? new Date(acct.lastSyncAttempt).getTime() : 0;
  return Date.now() - last >= interval;
}

// Pull + import ONLY NEW transactions from one linked Mono account, using a
// per-account cursor (lastTxnDate). We fetch from the cursor forward (with a
// small overlap), so we never re-fetch - and never re-pay for - history we
// already hold. First sync (no cursor) pulls full history once. Idempotent:
// dedupe removes any repeats, so a retried/failed sync never duplicates or
// double-charges.
async function syncMonoAccount(user, acct) {
  if (!acct?.accountId) return { imported: 0, total: 0 };
  acct.lastSyncAttempt = new Date();          // rate-cap clock, set before the call
  const params = { paginate: false };
  if (acct.lastTxnDate) {
    const from = new Date(acct.lastTxnDate);
    from.setDate(from.getDate() - 3);         // 3-day overlap catches late-posting entries
    params.start = from.toISOString().slice(0, 10);
  }
  const r = await axios.get(`${MONO_BASE}/accounts/${acct.accountId}/transactions`, {
    headers: monoHeaders(), params, timeout: 30000,
  });
  const raw = r.data?.data || r.data?.transactions || [];
  // Map Mono txns → our model. Mono amounts are in kobo; debit=expense, credit=income.
  let mapped = raw.map((t) => {
    const amt = Math.abs(Number(t.amount) || 0) / 100;
    const type = (t.type === 'credit') ? 'income' : 'expense';
    const description = (t.narration || t.description || 'Bank transaction').toString().trim();
    const date = new Date(t.date).toISOString().slice(0, 10);
    return { date, description, amount: amt, type, ...catFields(description, type) };
  }).filter((t) => t.amount > 0 && t.date);
  mapped = await applyCategorise(user, mapped); // round 10, A2: this user's own rules too

  // Idempotent dedupe against what the user already has.
  const existing = await Transaction.find({ userId: user._id }, { date: 1, amount: 1, description: 1 }).lean();
  const seen = new Set(existing.map((t) => `${new Date(t.date).toISOString().slice(0, 10)}|${Math.abs(t.amount)}|${t.description}`));
  const importBatch = new mongoose.Types.ObjectId().toString();
  const importedAt = new Date();
  const docs = mapped
    .filter((t) => !seen.has(`${t.date}|${t.amount}|${t.description}`))
    .map((t) => new Transaction({
      userId: user._id, date: new Date(t.date), description: t.description,
      amount: t.type === 'income' ? Math.abs(t.amount) : -Math.abs(t.amount),
      category: t.category, categorySource: t.categorySource || 'default', type: t.type, source: 'import',
      bank: acct.institution || 'Linked bank', importBatch, importedAt,
    }));
  if (docs.length) await Transaction.insertMany(docs, { ordered: false });

  // Advance the cursor to the newest transaction date we saw.
  for (const t of mapped) {
    if (!acct.lastTxnDate || new Date(t.date) > new Date(acct.lastTxnDate)) acct.lastTxnDate = new Date(t.date);
  }
  acct.lastSynced = importedAt;
  acct.dirty = false;
  return { imported: docs.length, total: mapped.length };
}

// Sync a user's linked accounts, honouring rate caps.
//   opts.manual    - use the shorter manual floor instead of the auto cadence
//   opts.dirtyOnly - only sync accounts a webhook flagged (webhook mode)
//   opts.force     - ignore rate caps entirely
async function syncAllMonoForUser(user, opts = {}) {
  migrateLegacyBank(user);
  const plan = planKey(user);
  const accts = userBankAccounts(user);
  let imported = 0, total = 0, skipped = 0;
  for (const a of accts) {
    if (opts.dirtyOnly && !a.dirty) { skipped += 1; continue; }
    if (!opts.force && !syncDue(a, plan, opts.manual)) { skipped += 1; continue; }
    try { const r = await syncMonoAccount(user, a); imported += r.imported; total += r.total; }
    catch (e) { console.error('[mono/sync]', a.accountId, e.response?.data || e.message); }
  }
  await user.save();
  return { imported, total, accounts: accts.length, skipped };
}

// Pull transactions from all linked accounts and import new ones (manual).
app.post('/api/bank/sync', auth, async (req, res) => {
  if (!monoConfigured()) return res.status(503).json({ message: 'Bank linking is not configured yet.' });
  if (!userBankAccounts(req.user).length) return res.status(400).json({ message: 'No bank account linked' });
  try {
    const r = await syncAllMonoForUser(req.user, { manual: true });
    const message = r.imported > 0
      ? `Imported ${r.imported} new transaction(s).`
      : (r.skipped > 0 && r.accounts > 0
          ? 'You are up to date. Automatic sync keeps your transactions current; try a manual refresh again a little later.'
          : 'No new transactions.');
    res.json({ ...r, message });
  } catch (err) {
    console.error('[bank/sync]', err.response?.data || err.message);
    res.status(502).json({ message: 'Could not sync transactions. Try again.' });
  }
});

// Scheduled auto-sync for every linked account. Protected by a shared secret so
// an external scheduler (e.g. cron-job.org / a Render cron job) can trigger it -
// Render's free tier sleeps, so an in-process cron wouldn't fire reliably.
app.post('/api/cron/sync-banks', async (req, res) => {
  if (!cronAuthorized(req)) return res.status(401).json({ message: 'Unauthorized' });
  if (!monoConfigured()) return res.status(503).json({ message: 'Bank linking is not configured yet.' });
  try {
    const users = await User.find({ $or: [
      { 'linkedBanks.0': { $exists: true } },
      { 'linkedBank.accountId': { $nin: [null, ''] } },
    ] });
    // Webhook mode: Mono pushes updates, so only sync accounts it flagged (dirty)
    // - no paying to poll unchanged accounts. Polling mode (no webhook secret):
    // sync every account that's due at the plan cadence.
    const webhookMode = !!process.env.MONO_WEBHOOK_SEC;
    let imported = 0, synced = 0, failed = 0;
    for (const u of users) {
      try { imported += (await syncAllMonoForUser(u, { dirtyOnly: webhookMode })).imported; synced += 1; }
      catch (e) { failed += 1; console.error('[cron/sync-banks]', u._id.toString(), e.response?.data || e.message); }
    }
    res.json({ users: users.length, synced, failed, imported, mode: webhookMode ? 'webhook' : 'polling' });
  } catch (e) {
    console.error('[cron/sync-banks]', e.message);
    res.status(500).json({ message: 'Sync failed' });
  }
});

// ---------------------------------------------------------------------------
// Push notifications (Expo) - spending-insight nudges with local personality.
// ---------------------------------------------------------------------------
const isExpoToken = (t) => /^Expo(nent)?PushToken\[.+\]$/.test(String(t || ''));

// Register a device's Expo push token.
app.post('/api/push/register', auth, async (req, res) => {
  try {
    const token = (req.body.token || '').toString().trim();
    if (!isExpoToken(token)) return res.status(400).json({ message: 'Invalid push token' });
    // A phone belongs to whoever is signed in on it now: take the token off any other account.
    await User.updateMany({ _id: { $ne: req.user._id }, pushTokens: token }, { $pull: { pushTokens: token } });
    await User.updateOne({ _id: req.user._id }, { $addToSet: { pushTokens: token } });
    res.json({ ok: true });
  } catch (e) { console.error('[push/register]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Push settings: one switch per category, and whether amounts may show on the lock
// screen (off by default). Older apps send { insights } which switches all of them.
// Amounts may appear in a push only when the user allows it (on by default) AND the app's
// Hide amounts switch is off. A missing value counts as the default, on.
const pushAmounts = (u) => u.showAmountsInNotifications !== false && !u.hideAmounts;
const NUDGE_CATEGORIES = nudges.CATEGORIES;
const pushSettingsOut = (u) => ({
  categories: Object.fromEntries(NUDGE_CATEGORIES.map((c) => [c, u.nudgePrefs?.[c] !== false])),
  showAmounts: u.showAmountsInNotifications !== false,
  newTransactions: txnNotify.modeOf(u),
  quietFrom: txnNotify.quietOf(u).from,
  quietTo: txnNotify.quietOf(u).to,
  insightDaily: u.insightDaily === true,
  hiddenInsights: insightCalendar.hiddenTypes(u.insightFeedback),
});
app.get('/api/push/settings', auth, (req, res) => res.json(pushSettingsOut(req.user)));
app.post('/api/push/settings', auth, async (req, res) => {
  try {
    const b = req.body || {};
    const set = {};
    if (typeof b.insights === 'boolean') NUDGE_CATEGORIES.forEach((c) => { set[`nudgePrefs.${c}`] = b.insights; });
    if (b.categories && typeof b.categories === 'object') {
      for (const c of NUDGE_CATEGORIES) if (typeof b.categories[c] === 'boolean') set[`nudgePrefs.${c}`] = b.categories[c];
    }
    if (typeof b.showAmounts === 'boolean') { set.showAmountsInNotifications = b.showAmounts; set.notifAmountsChosen = true; }
    if (typeof b.hideAmounts === 'boolean') set.hideAmounts = b.hideAmounts;
    if (typeof b.insightDaily === 'boolean') set.insightDaily = b.insightDaily;
    if (b.newTransactions !== undefined) {
      if (!txnNotify.MODES.includes(b.newTransactions)) return res.status(400).json({ message: 'Choose every time, daily summary or off.' });
      set.newTxnNotify = b.newTransactions;
    }
    if (b.quietFrom !== undefined || b.quietTo !== undefined) {
      const from = b.quietFrom !== undefined ? b.quietFrom : txnNotify.quietOf(req.user).from;
      const to = b.quietTo !== undefined ? b.quietTo : txnNotify.quietOf(req.user).to;
      if (!txnNotify.isHour(from) || !txnNotify.isHour(to)) return res.status(400).json({ message: 'Quiet hours must be whole hours from 0 to 23.' });
      set.notifQuietFrom = from; set.notifQuietTo = to;
    }
    if (!Object.keys(set).length) return res.status(400).json({ message: 'Nothing to change.' });
    const u = await User.findByIdAndUpdate(req.user._id, { $set: set }, { new: true });
    res.json(pushSettingsOut(u));
  } catch (e) { console.error('[push/settings]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Fire-and-forget send via the Expo push service (batched at 100/request).
async function sendExpoPush(tokens, { title, body, data }) {
  if (process.env.PUSH_DISABLED === 'true') return; // off switch (and for tests)
  const messages = (tokens || []).filter(isExpoToken)
    .map((to) => ({ to, sound: 'default', title, body, data: data || {}, channelId: 'alerts', priority: 'high' }));
  for (let i = 0; i < messages.length; i += 100) {
    try {
      const batch = messages.slice(i, i + 100);
      const r = await axios.post('https://exp.host/--/api/v2/push/send', batch,
        { headers: { 'Content-Type': 'application/json' }, timeout: 15000 });
      // A phone that uninstalled the app keeps getting tried forever; forget it.
      const dead = (r.data && r.data.data || []).map((tk, k) => (tk && tk.details && tk.details.error === 'DeviceNotRegistered' ? batch[k].to : null)).filter(Boolean);
      if (dead.length) User.updateMany({ pushTokens: { $in: dead } }, { $pull: { pushTokens: { $in: dead } } }).catch(() => {});
    } catch (e) { console.error('[expo-push]', e.response?.data || e.message); }
  }
}

// ── Nudges: the push rules engine (lib/nudges). Copy is data: data/nudge-copy.json,
// with admin edits from the NudgeCopy collection applied on top.
const NUDGE_BASE_COPY = require('./data/nudge-copy.json');
async function nudgeCopy() {
  const overrides = await NudgeCopy.find({}).lean().catch(() => []);
  return nudges.mergeCopy(NUDGE_BASE_COPY, overrides);
}

// Everything the triggers look at, for one user.
async function nudgeSnapshot(u, now) {
  const since = new Date(now.getTime() - 63 * 86400000);
  const [txns, budgets, bills, subs, goals, lowConf, unnamed] = await Promise.all([
    Transaction.find({ userId: u._id, date: { $gte: since } }, { date: 1, amount: 1, type: 1, category: 1, description: 1 }).lean(),
    Budget.find({ userId: u._id, month: nudges.lagos(now).monthKey }, { category: 1, amount: 1 }).lean(),
    RecurringBill.find({ userId: u._id, status: 'active' }, { name: 1, nextDue: 1 }).lean(),
    Subscription.find({ userId: u._id, status: 'active' }, { name: 1, frequency: 1, cost: 1, remindRenewal: 1, renewalDay: 1, lastCharge: 1 }).lean(),
    Goal.find({ userId: u._id }, { name: 1, target: 1, current: 1, notifiedMilestone: 1 }).lean(),
    Transaction.countDocuments({ userId: u._id, parseConfidence: 'low', reviewedAt: { $exists: false } }),
    Subscription.countDocuments({ userId: u._id, needsName: true, status: { $ne: 'cancelled' } }),
  ]);
  return {
    createdAt: u.createdAt, lastActiveAt: u.lastActiveAt || u.lastLogin || null,
    txns: txns.map((t) => ({ id: String(t._id), date: t.date, amount: t.amount, type: t.type, category: t.category, description: t.description, createdAt: t._id.getTimestamp() })),
    budgets,
    goals: goals.map((g) => ({ id: String(g._id), name: g.name, target: g.target, current: g.current, notifiedMilestone: g.notifiedMilestone || 0 })),
    bills: bills.map((b) => ({ id: String(b._id), name: b.name, nextDue: b.nextDue })),
    // Only subs whose "renews tomorrow" alert is actually on (default: yearly or
    // NGN 5,000+; an explicit user choice overrides it) ever reach a push.
    subs: subs.filter((s) => subscriptionSignals.effectiveRemindRenewal(s))
      .map((s) => ({ id: String(s._id), name: s.name, nextRenewal: computeNextRenewal(s, now) })).filter((s) => s.nextRenewal),
    reviewPending: lowConf + unnamed,
  };
}

const CALENDAR_OWNED = new Set(['weekly_recap', 'month_start', 'payday_detected']);
// One user: pick at most one nudge, send it, log it. Returns the log row or null.
async function nudgeUser(u, copy, now) {
  const log = await NudgeLog.find({ userId: u._id, sentAt: { $gte: new Date(now.getTime() - 45 * 86400000) } }, { trigger: 1, key: 1, sentAt: 1, variantId: 1 }).sort({ sentAt: -1 }).lean();
  const snap = await nudgeSnapshot(u, now);
  // The insight calendar owns the weekly recap, the new-month note and the payday read (one message each, once).
  const chosen = nudges.select(nudges.evaluate(snap, now).filter((c) => !CALENDAR_OWNED.has(c.trigger)), { log, prefs: u.nudgePrefs || {}, copy, now, quiet: txnNotify.quietOf(u) });
  if (!chosen) return null;
  const spec = copy[chosen.trigger];
  const complete = chosen.trigger === 'goal_progress' && chosen.vars.pct === 100;
  const lastVariant = log.find((l) => l.trigger === chosen.trigger)?.variantId;
  const variant = nudges.pickVariant(complete ? spec.completeVariants : spec.variants, lastVariant);
  const body = variant && nudges.render(variant, chosen.vars, { showAmounts: pushAmounts(u) });
  if (!body) return null;
  // One push a day across the app, and never between 10 pm and 8 am.
  if (journey.inQuiet(nudges.lagos(now).hour, null)) return null;
  if (!(await claimPush(u._id, now, `nudge:${chosen.trigger}`))) return null;
  const row = await NudgeLog.create({ userId: u._id, trigger: chosen.trigger, category: spec.category, variantId: variant.id, key: chosen.key, sentAt: now });
  await sendExpoPush(u.pushTokens, { title: spec.title, body, data: { type: 'nudge', nudgeId: String(row._id), nav: spec.nav } });
  await createNotification(u._id, { type: 'info', title: spec.title, message: body }).catch(() => {});
  if (chosen.trigger === 'goal_progress') await Goal.updateOne({ _id: chosen.vars.goalId, userId: u._id }, { $set: { notifiedMilestone: chosen.vars.pct } });
  return row;
}

// ── "New transactions added" ────────────────────────────────────────────────────
// Called when a transaction arrives by itself (never for hand-entered ones). The row
// waits in PendingTxnNotice; a short timer plus a one-minute sweep send it when due.
async function queueNewTxn(userId, t, source) {
  try {
    const u = await User.findById(userId).select('pushTokens newTxnNotify').lean();
    if (!u || !(u.pushTokens || []).length || txnNotify.modeOf(u) === 'off') return;
    const cat = t.category || '';
    await PendingTxnNotice.create({
      userId, description: String(t.description || '').slice(0, 80), amount: t.amount, type: t.type,
      category: cat, needsLook: !cat || cat === 'Other' || cat === 'Other Income' || t.parseConfidence === 'low',
      source, addedAt: new Date(),
    });
    setTimeout(() => { flushTxnNotices().catch(() => {}); }, txnNotify.BATCH_WAIT_MS + 2000).unref();
  } catch (e) { console.error('[txn-notice] queue', e.message); }
}

let flushingNotices = false;
async function flushTxnNotices(now = new Date()) {
  if (flushingNotices) return { skipped: 'already running' };
  flushingNotices = true;
  try {
    const ids = await PendingTxnNotice.distinct('userId');
    let sent = 0;
    for (const id of ids) {
      const u = await User.findById(id).select('email pushTokens newTxnNotify notifQuietFrom notifQuietTo showAmountsInNotifications hideAmounts').lean();
      const mode = txnNotify.modeOf(u);
      if (!u || mode === 'off' || !(u.pushTokens || []).length || txnNotify.isTestAccount(u)) { await PendingTxnNotice.deleteMany({ userId: id }); continue; }
      const pending = await PendingTxnNotice.find({ userId: id }).sort({ addedAt: 1 }).lean();
      if (!txnNotify.dueNow({ mode, pending, now, hour: nudges.lagos(now).hour, quiet: txnNotify.quietOf(u) })) continue;
      const m = txnNotify.describe(pending, { showAmounts: pushAmounts(u) });
      await PendingTxnNotice.deleteMany({ _id: { $in: pending.map((p) => p._id) } });   // before sending: never twice
      await sendExpoPush(u.pushTokens, { title: m.title, body: m.body, data: { type: 'new_txns', nav: m.nav } });
      await createNotification(id, { type: 'info', title: m.title, message: m.body }).catch(() => {});
      sent += 1;
    }
    return { users: ids.length, sent };
  } finally { flushingNotices = false; }
}
setInterval(() => { flushTxnNotices().catch((e) => console.error('[txn-notice] sweep', e.message)); }, 60 * 1000).unref();

// ── The first month (Round 10 Part E) ───────────────────────────────────────────
// One planned moment per user per Lagos day, from the account's created date (lib/journey).
// HOW IT RUNS: on demand. The Home card is decided when the app asks (GET /api/journey/today),
// so it cannot silently stop when a scheduler does. The push is a bonus from the hourly
// job (cron or the in-process stopgap): if that never fires, nobody loses a moment, they
// just see the card when they open the app. A moment has a window (its day plus a few
// grace days), so a person who was away comes back to today's moment, never a backlog.
// Moments are data: data/journey-moments.json with the admin's overrides on top.
const journeyStateSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  momentId: { type: String, required: true },
  claimDay: { type: String },                    // the Lagos day this moment owns; unset once skipped
  status:   { type: String, enum: ['shown', 'tapped', 'dismissed', 'skipped'], default: 'shown' },
  shownAt:  { type: Date, default: Date.now },
  pushedAt: { type: Date, default: null },
  emailedAt: { type: Date, default: null },
}, { timestamps: true });
journeyStateSchema.index({ userId: 1, momentId: 1 }, { unique: true });                       // a moment is served once, ever
journeyStateSchema.index({ userId: 1, claimDay: 1 }, { unique: true, partialFilterExpression: { claimDay: { $type: 'string' } } }); // and a day has one moment
const JourneyState = mongoose.model('JourneyState', journeyStateSchema);

// The app-wide push ledger: one row per person per Lagos day. Anything that sends an
// engagement push claims the day here first, so two features can never both push.
const pushDaySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  day:    { type: String, required: true },
  source: { type: String, default: '' },
  sentAt: { type: Date, default: Date.now, expires: 60 * 86400 },
});
pushDaySchema.index({ userId: 1, day: 1 }, { unique: true });
const PushDay = mongoose.model('PushDay', pushDaySchema);
// true if this push now owns the day, false if another already did.
const pushDayStore = { insert: (row) => PushDay.create(row) };
const claimPush = (userId, now, source) => pushLedger.claim(pushDayStore, userId, nudges.lagosDay(now), source, now);
const pushedToday = async (userId, now) => !!(await PushDay.exists({ userId, day: nudges.lagosDay(now) }));

const journeyConfigSchema = new mongoose.Schema({
  key:        { type: String, default: 'main', unique: true },
  enabled:    { type: Boolean, default: true },
  pushEnabled: { type: Boolean, default: false }, // pushes stay off until the owner turns them on
  journeyDays: { type: Number, default: journey.DEFAULT_JOURNEY_DAYS },
  moments:    { type: mongoose.Schema.Types.Mixed, default: () => ({}) }, // overrides by moment id
  updatedBy:  { type: String, default: '' },
}, { timestamps: true, minimize: false });
const JourneyConfig = mongoose.model('JourneyConfig', journeyConfigSchema);

const JOURNEY_BASE = require('./data/journey-moments.json');
async function journeyConfig() {
  const cfg = (await JourneyConfig.findOne({ key: 'main' }).lean().catch(() => null)) || {};
  return {
    enabled: cfg.enabled !== false, pushEnabled: cfg.pushEnabled === true,
    journeyDays: cfg.journeyDays || JOURNEY_BASE.journeyDays || journey.DEFAULT_JOURNEY_DAYS,
    overrides: cfg.moments || {}, moments: journey.mergeMoments(JOURNEY_BASE.moments, cfg.moments || {}),
  };
}

async function journeySnapshot(u, now) {
  const id = u._id;
  const since = new Date(Math.max(new Date(u.createdAt || 0).getTime(), now.getTime() - 6 * 86400000));
  const [budget, rule, cash, banks, ask, anyTxn, credits] = await Promise.all([
    Budget.exists({ userId: id }),
    MerchantNameRule.exists({ userId: id }),
    Transaction.exists({ userId: id, cashAllocated: true }),
    Transaction.distinct('bank', { userId: id, bank: { $ne: '' } }),
    AiChat.exists({ userId: id, 'messages.0': { $exists: true } }),
    Transaction.exists({ userId: id }),
    Transaction.find({ userId: id, type: 'income', date: { $gte: since } }, { date: 1, amount: 1, type: 1, description: 1 }).lean(),
  ]);
  return {
    createdAt: u.createdAt, audience: u.audience || '', plan: u.plan || 'free', lastActiveAt: u.lastActiveAt || u.lastLogin || null,
    incomeSet: (u.monthlyIncome || 0) > 0, budgetSet: !!budget, ruleMade: !!rule, cashUsed: !!cash,
    bankCount: banks.length, askUsed: !!ask, aiOn: aiConfigured(), hasTxns: !!anyTxn,
    txns: credits.map((t) => ({ id: String(t._id), date: t.date, amount: t.amount, type: t.type, description: t.description })),
  };
}

// The moment for this person today (claims the day for it unless claim is false).
async function journeyToday(u, now, { channel = 'card', claim = true, holdOverlap = false } = {}) {
  const cfg = await journeyConfig();
  if (!cfg.enabled) return null;
  const idx = journey.dayIndex(u.createdAt, now);
  if (idx < 0 || idx > cfg.journeyDays) return null;          // no further queries for established accounts
  const snap = await journeySnapshot(u, now);
  for (let attempt = 0; attempt < 2; attempt++) {
    const served = await JourneyState.find({ userId: u._id }, { momentId: 1, claimDay: 1, status: 1, pushedAt: 1 }).lean();
    const moments = (holdOverlap && await flagOn('r13_week_one', u._id)) ? journey.withoutChecklistOverlap(cfg.moments) : cfg.moments;
    const r = journey.pick({ moments, snap, served, now, channel, journeyDays: cfg.journeyDays });
    if (!r || !r.fresh || !claim) return r;
    try {
      await JourneyState.create({ userId: u._id, momentId: r.moment.id, claimDay: nudges.lagosDay(now), status: 'shown', shownAt: now });
      return r;
    } catch (e) { if (!e || e.code !== 11000) throw e; /* a parallel request claimed the day: read again */ }
  }
  return null;
}

// While a service announcement (outage, maintenance, security, must update) or a
// full-screen notice is waiting for this person, Home shows that alone and the journey
// card is held for the day (not consumed). Product announcements sit in a different slot.
async function announcementHold(user, now) {
  const live = await Announcement.find({ status: 'scheduled', endsAt: { $gt: now }, startsAt: { $lte: now } }).lean();
  if (!live.length) return false;
  const rows = await AnnouncementState.find({ userId: user._id, announcementId: { $in: live.map((a) => a._id) } }).lean();
  const states = Object.fromEntries(rows.map((r) => [String(r.announcementId), r]));
  const card = announcementsLib.pickActiveCard(live, states, user, now);
  if (announcementsLib.pickFullscreen(live, states, user, now).length) return true;
  return !!card && announcementsLib.isServiceKind(card.kind);
}

const journeyCard = (m) => ({ id: m.id, title: m.card.title, body: m.card.body, button: m.card.button, nav: m.card.nav, check: m.check || '' });

app.get('/api/journey/today', auth, async (req, res) => {
  try {
    const now = new Date();
    if (journey.dayIndex(req.user.createdAt, now) < 0) return res.json({ moment: null });
    if (await announcementHold(req.user, now)) return res.json({ moment: null, held: 'announcement' });
    const r = await journeyToday(req.user, now);
    res.json({ moment: r && r.moment.card ? journeyCard(r.moment) : null });
  } catch (e) { console.error('[journey/today]', e.message); res.json({ moment: null }); }
});

// The person acted on today's card: opened it, closed it, or the phone found it not real
// (better_month with no honest win). Skipped frees the day for the next moment.
app.post('/api/journey/:id/:action', auth, async (req, res) => {
  try {
    const { id, action } = req.params;
    if (!/^[a-z0-9_]{3,40}$/.test(id) || !['tap', 'dismiss', 'skip'].includes(action)) return res.status(400).json({ message: 'Bad request' });
    const set = action === 'tap' ? { status: 'tapped' } : action === 'dismiss' ? { status: 'dismissed' } : { status: 'skipped' };
    const update = action === 'skip' ? { $set: set, $unset: { claimDay: '' } } : { $set: set };
    // A tap never undoes a dismiss, and only a moment that carries a client check can be skipped.
    const filter = { userId: req.user._id, momentId: id, ...(action === 'tap' ? { status: 'shown' } : {}) };
    if (action === 'skip') {
      const m = (await journeyConfig()).moments.find((x) => x.id === id);
      if (!m || !m.check) return res.status(400).json({ message: 'Not skippable' });
    }
    await JourneyState.updateOne(filter, update);
    res.json({ ok: true });
  } catch (e) { console.error('[journey/action]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Admin: read and change the moments without a release.
app.get('/api/admin/journey', auth, superAdminAuth, async (req, res) => {
  try {
    const cfg = await journeyConfig();
    res.json({ enabled: cfg.enabled, pushEnabled: cfg.pushEnabled, journeyDays: cfg.journeyDays, overrides: cfg.overrides, defaults: JOURNEY_BASE.moments, moments: cfg.moments });
  } catch (e) { console.error('[admin/journey]', e.message); res.status(500).json({ message: 'Server error' }); }
});
app.put('/api/admin/journey', auth, superAdminAuth, async (req, res) => {
  try {
    const b = req.body || {};
    const set = { updatedBy: req.user.email };
    if (typeof b.enabled === 'boolean') set.enabled = b.enabled;
    if (typeof b.pushEnabled === 'boolean') set.pushEnabled = b.pushEnabled;
    if (b.journeyDays !== undefined) set.journeyDays = Math.max(7, Math.min(90, Math.round(Number(b.journeyDays)) || journey.DEFAULT_JOURNEY_DAYS));
    if (b.moments && typeof b.moments === 'object' && !Array.isArray(b.moments)) {
      const next = {};
      for (const [id, o] of Object.entries(b.moments)) {
        if (!/^[a-z0-9_]{3,40}$/.test(id) || !o || typeof o !== 'object') return res.status(400).json({ message: `Bad moment id ${id}` });
        const base = JOURNEY_BASE.moments.find((m) => m.id === id);
        const check = journey.sanitizeMoment({ ...(base || {}), ...o, card: { ...(base?.card || {}), ...(o.card || {}) }, email: { ...(base?.email || {}), ...(o.email || {}) }, push: { ...(base?.push || {}), ...(o.push || {}) } }, id);
        if (check.error) return res.status(400).json({ message: check.error });
        next[id] = o;
      }
      set.moments = next;
    }
    await JourneyConfig.updateOne({ key: 'main' }, { $set: set }, { upsert: true });
    const cfg = await journeyConfig();
    res.json({ enabled: cfg.enabled, pushEnabled: cfg.pushEnabled, journeyDays: cfg.journeyDays, overrides: cfg.overrides, moments: cfg.moments });
  } catch (e) { console.error('[admin/journey/put]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Hourly: push today's moment to people it applies to. Off until pushEnabled. Claims the
// app-wide day first, so a person who already got any push today gets none from here.
async function runJourneyPush(now = new Date()) {
  const cfg = await journeyConfig();
  if (!cfg.enabled || !cfg.pushEnabled) return { skipped: 'journey push is off' };
  const hr = nudges.lagos(now).hour;
  if (journey.inQuiet(hr, null)) return { skipped: 'quiet hours' };
  const copy = await nudgeCopy();
  const users = await User.find({ 'pushTokens.0': { $exists: true }, createdAt: { $gte: new Date(now.getTime() - (cfg.journeyDays + 1) * journey.DAY) } })
    .select('_id email pushTokens nudgePrefs showAmountsInNotifications hideAmounts notifQuietFrom notifQuietTo createdAt lastActiveAt lastLogin audience plan monthlyIncome').lean();
  let sent = 0;
  for (const u of users) {
    if (txnNotify.isTestAccount(u)) continue;
    try {
      if (journey.inQuiet(hr, txnNotify.quietOf(u))) continue;
      const r = await journeyToday(u, now, { claim: false });
      if (!r || !r.moment.push || r.moment.check || (r.state && r.state.pushedAt)) continue;
      if (!journey.pushNow(r.moment, now, txnNotify.quietOf(u))) continue;
      const msg = journey.pushText(r.moment, { copy, prefs: u.nudgePrefs || {}, showAmounts: pushAmounts(u) });
      if (!msg) continue;
      if (!(await claimPush(u._id, now, `journey:${r.moment.id}`))) continue;
      const day = nudges.lagosDay(now);
      if (r.fresh) {
        try { await JourneyState.create({ userId: u._id, momentId: r.moment.id, claimDay: day, status: 'shown', shownAt: now, pushedAt: now }); }
        catch (e) { if (e && e.code === 11000) continue; throw e; }
      } else await JourneyState.updateOne({ userId: u._id, momentId: r.moment.id }, { $set: { pushedAt: now } });
      await sendExpoPush(u.pushTokens, { title: msg.title, body: msg.body, data: { type: 'journey', momentId: r.moment.id, nav: msg.nav } });
      await createNotification(u._id, { type: 'info', title: msg.title, message: msg.body, dedupeKey: `journey:${r.moment.id}` }).catch(() => {});
      sent += 1;
    } catch (e) { console.error('[journey/push]', String(u._id), e.message); }
  }
  return { users: users.length, sent };
}

// The win-back email (day 14, away for days). Off unless JOURNEY_EMAIL_ENABLED=true, product
// email consent required, at most one announcement-style email a week, one-click unsubscribe.
async function runJourneyEmails(now = new Date()) {
  if (process.env.JOURNEY_EMAIL_ENABLED !== 'true' || !emailConfigured()) return { skipped: 'journey email is off' };
  const cfg = await journeyConfig();
  if (!cfg.enabled) return { skipped: 'journey is off' };
  const hr = nudges.lagos(now).hour;
  if (hr < 10 || hr >= 17) return { skipped: 'outside sending hours' };
  const users = await User.find({ productEmails: true, emailAlerts: { $ne: false }, email: { $exists: true }, createdAt: { $gte: new Date(now.getTime() - (cfg.journeyDays + 1) * journey.DAY) } })
    .select('_id email name createdAt lastActiveAt lastLogin audience plan monthlyIncome lastAnnouncementEmailAt announcementUnsubToken').lean();
  let sent = 0;
  for (const u of users) {
    try {
      if (u.lastAnnouncementEmailAt && now - new Date(u.lastAnnouncementEmailAt) < 7 * journey.DAY) continue;
      const r = await journeyToday(u, now, { channel: 'email', claim: false });
      if (!r || !r.fresh) continue;
      try { await JourneyState.create({ userId: u._id, momentId: r.moment.id, claimDay: nudges.lagosDay(now), status: 'shown', shownAt: now, emailedAt: now }); }
      catch (e) { if (e && e.code === 11000) continue; throw e; }
      const mail = annEmail({ title: r.moment.email.subject, emailBody: r.moment.email.text, buttonLabel: '', buttonLink: '' }, `${PUBLIC_API_URL}/unsubscribe?token=${await annUnsubToken(u)}`);
      await sendNewsletterEmail({ to: u.email, subject: r.moment.email.subject, html: mail.html, text: mail.text });
      await User.updateOne({ _id: u._id }, { $set: { lastAnnouncementEmailAt: now } });
      sent += 1;
    } catch (e) { console.error('[journey/email]', String(u._id), e.message); }
  }
  return { users: users.length, sent };
}

let nudgesRunning = false;
async function runNudgesJob(now = new Date()) {
  if (nudgesRunning) return { skipped: 'already running' };
  nudgesRunning = true;
  try {
    // The planned first-month moment goes first; whoever it pushes has used today's one push.
    await runJourneyPush(now).then((r) => r && r.sent && console.log('[journey/push]', r)).catch((e) => console.error('[journey/push]', e.message));
    // Scheduled insights next (weekly, monthly, mid-month, payday, good day, opt-in daily): the same one-a-day ledger.
    await runInsightCalendarPush(now).then((r) => r && r.sent && console.log('[insight-calendar]', r)).catch((e) => console.error('[insight-calendar]', e.message));
    await runJourneyEmails(now).then((r) => r && r.sent && console.log('[journey/email]', r)).catch((e) => console.error('[journey/email]', e.message));
    const copy = await nudgeCopy();
    const users = await User.find({ 'pushTokens.0': { $exists: true } }).select('_id email pushTokens nudgePrefs showAmountsInNotifications hideAmounts notifQuietFrom notifQuietTo createdAt lastActiveAt lastLogin').lean();
    let sent = 0;
    for (const u of users) {
      if (txnNotify.isTestAccount(u)) continue;   // demo and test accounts never get pushes
      try { if (await nudgeUser(u, copy, now)) sent += 1; } catch (e) { console.error('[nudges] user', String(u._id), e.message); }
    }
    return { users: users.length, sent };
  } finally { nudgesRunning = false; }
}

// Slowest routes since the last restart (superadmin only): count, average, worst, and the 95th percentile of the last 200.
app.get('/api/admin/perf', auth, superAdminAuth, (_req, res) => {
  const rows = [...routeStats.entries()].map(([route, st]) => {
    const sorted = [...st.slow].sort((a, b) => a - b);
    return { route, count: st.count, avgMs: Math.round(st.total / st.count), p95Ms: Math.round(sorted[Math.floor(sorted.length * 0.95)] || 0), maxMs: Math.round(st.max) };
  }).sort((a, b) => b.avgMs * b.count - a.avgMs * a.count);
  res.json({ since: 'last restart', slowThresholdMs: SLOW_MS, routes: rows.slice(0, 40) });
});

// ── Birthday emails ─────────────────────────────────────────────────────────────
// Day and month only. Brevo gets the day and month as one contact attribute (BIRTHDAY_DM,
// "DD-MM") and nothing else new; clearing the birthday or switching the messages off removes it.
async function syncBirthdayToBrevo(u) {
  if (!emailConfigured() || !u.email) return;
  const value = u.birthdayEmails !== false ? birthday.brevoAttribute(u.birthdayDay, u.birthdayMonth) : '';
  await axios.post('https://api.brevo.com/v3/contacts', { email: u.email, attributes: { BIRTHDAY_DM: value }, updateEnabled: true }, {
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' }, timeout: 15000,
  });
}

// 9 am Lagos, once a year per person. The send is claimed first (the year is written
// before sending), so two overlapping runs cannot send it twice; a failed send gives the
// claim back so the next hourly run is not needed, since the 9 o'clock window is one hour.
async function runBirthdayEmails(now = new Date()) {
  if (!emailConfigured()) return { skipped: 'email not configured' };
  const t = birthday.lagosParts(now);
  if (t.hour !== 9) return { skipped: 'not 9 am in Lagos' };
  const candidates = await User.find({ birthdayDay: { $gte: 1 }, birthdayEmails: { $ne: false }, emailAlerts: { $ne: false }, birthdayEmailYear: { $ne: t.year } })
    .select('name email birthdayDay birthdayMonth birthdayEmails emailAlerts birthdayEmailYear').lean();
  let sent = 0;
  for (const u of birthday.dueBirthdayEmails(candidates, now)) {
    try {
      const claimed = await User.updateOne({ _id: u._id, birthdayEmailYear: { $ne: t.year } }, { $set: { birthdayEmailYear: t.year } });
      if (!claimed.modifiedCount) continue;
      const templateId = Number(process.env.BREVO_TEMPLATE_BIRTHDAY) || 0;
      if (templateId) {
        await axios.post('https://api.brevo.com/v3/smtp/email', { to: [{ email: u.email }], templateId, params: { firstName: birthday.firstName(u.name) } }, {
          headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' }, timeout: 15000,
        });
      } else {
        const m = birthday.birthdayEmail(u.name);
        await sendEmail({ to: u.email, subject: m.subject, text: m.text, html: m.html });
      }
      sent++;
    } catch (e) {
      await User.updateOne({ _id: u._id }, { $set: { birthdayEmailYear: 0 } }).catch(() => {});
      console.error('[birthday]', e.response?.data?.message || e.message);
    }
  }
  return { sent };
}

// A hold past its 7-day window with nothing to replace it is dropped silently
// (13.7): it is deleted unseen, never shown, never counted. Run hourly alongside
// the other sweeps - holds are few and this is a cheap scan.
async function expireOldHolds(now = new Date()) {
  const cutoff = new Date(now.getTime() - holds.HOLD_WINDOW_DAYS * 86400000);
  const r = await HoldObservation.deleteMany({ eventTime: { $lt: cutoff } });
  return { dropped: r.deletedCount || 0 };
}

// Hourly, from an external scheduler (cron-job.org / Render cron) holding CRON_SECRET.
// /api/cron/insights is the old daily job's address, kept so an existing schedule works.
app.post(['/api/cron/nudges', '/api/cron/insights'], async (req, res) => {
  if (!cronAuthorized(req)) return res.status(401).json({ message: 'Unauthorized' });
  // Outside production a run can be pinned to a time (?at=ISO) and awaited (?wait=1),
  // so the rules can be tested without waiting for the clock.
  const testing = process.env.NODE_ENV !== 'production';
  const at = testing && req.query.at ? new Date(req.query.at) : new Date();
  if (testing && req.query.wait) return res.json(await runNudgesJob(at));
  res.status(202).json({ ok: true });
  reconcileBillPayments().catch((e) => console.error('[cron/nudges] billpay', e.message));
  runBirthdayEmails(at).then((r) => r && r.sent && console.log('[birthday]', r)).catch((e) => console.error('[birthday]', e.message));
  runNudgesJob(at).then((r) => console.log('[cron/nudges]', r)).catch((e) => console.error('[cron/nudges]', e.message));
  maybeSendWeeklyReport(new Date()).then((r) => r && console.log('[weekly-report]', r)).catch((e) => console.error('[weekly-report]', e.message));
  expireOldHolds(at).then((r) => r.dropped && console.log('[holds/expire]', r)).catch((e) => console.error('[holds/expire]', e.message));
});

// Stopgap in-process run every hour while the server is awake; the limits and the
// per-occasion keys make an extra run harmless. An external hourly cron is better.
setInterval(() => { runNudgesJob().catch((e) => console.error('[nudges:interval]', e.message)); }, 60 * 60 * 1000);

// A nudge was tapped (the app reports it), for the open-rate report.
app.post('/api/nudges/:id/opened', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    await NudgeLog.updateOne({ _id: req.params.id, userId: req.user._id, openedAt: null }, { $set: { openedAt: new Date() } });
    res.json({ ok: true });
  } catch (e) { console.error('[nudges/opened]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Admin: the copy library with sends and opens per line over the last N days (the
// weekly report), and editing a line without a release.
app.get('/api/admin/nudges', auth, superAdminAuth, async (req, res) => {
  try {
    const days = Math.min(90, Math.max(1, parseInt(req.query.days, 10) || 7));
    const since = new Date(Date.now() - days * 86400000);
    const [copy, stats] = await Promise.all([
      nudgeCopy(),
      NudgeLog.aggregate([
        { $match: { sentAt: { $gte: since } } },
        { $group: { _id: { trigger: '$trigger', variantId: '$variantId' }, sent: { $sum: 1 }, opened: { $sum: { $cond: [{ $ifNull: ['$openedAt', false] }, 1, 0] } } } },
      ]),
    ]);
    const byVariant = new Map(stats.map((s) => [`${s._id.trigger}|${s._id.variantId}`, s]));
    const triggers = Object.entries(copy).map(([trigger, t]) => ({
      trigger, title: t.title, category: t.category,
      variants: [...t.variants, ...(t.completeVariants || []).map((v) => ({ ...v, complete: true }))].map((v) => {
        const s = byVariant.get(`${trigger}|${v.id}`) || { sent: 0, opened: 0 };
        return { ...v, active: v.active !== false, sent: s.sent, opened: s.opened, openRate: s.sent ? Math.round((s.opened / s.sent) * 1000) / 10 : null };
      }),
    }));
    res.json({ days, triggers, totals: { sent: stats.reduce((a, s) => a + s.sent, 0), opened: stats.reduce((a, s) => a + s.opened, 0) } });
  } catch (e) { console.error('[admin/nudges]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.put('/api/admin/nudges/:trigger/:variantId', auth, superAdminAuth, async (req, res) => {
  try {
    const { trigger, variantId } = req.params;
    if (!NUDGE_BASE_COPY[trigger] || trigger === '_about') return res.status(404).json({ message: 'Unknown trigger' });
    if (!/^[a-z0-9-]{1,40}$/.test(variantId)) return res.status(400).json({ message: 'Variant ids are lowercase letters, digits and dashes.' });
    const text = (req.body?.text || '').toString().trim().slice(0, 200);
    const withAmount = (req.body?.withAmount || '').toString().trim().slice(0, 200);
    if (!text) return res.status(400).json({ message: 'The line can’t be empty.' });
    // The default line must never put money on the lock screen.
    if (/₦|\bNGN\b|\{(amount|remaining)\}/.test(text)) return res.status(400).json({ message: 'Keep amounts out of the main line; put them in the amount version.' });
    if (/\p{Extended_Pictographic}/u.test(`${text} ${withAmount}`)) return res.status(400).json({ message: 'No emoji in notifications.' });
    await NudgeCopy.updateOne(
      { trigger, variantId },
      { $set: { trigger, variantId, text, withAmount, complete: !!req.body?.complete, active: req.body?.active !== false } },
      { upsert: true },
    );
    res.json({ ok: true });
  } catch (e) { console.error('[admin/nudges/put]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Mono webhook: Mono POSTs here when a linked account's data changes. We verify
// the shared secret, flag the account "dirty", and sync it immediately if it's
// due at the plan cadence; otherwise the cron picks up flagged accounts later.
// This is what lets us stop polling (and stop paying for empty polls).
// Enable by setting MONO_WEBHOOK_SEC to the secret configured in the Mono
// dashboard, and pointing the dashboard webhook at /api/bank/mono-webhook.
// NOTE: confirm Mono's exact event names + payload shape in the dashboard; the
// matching below is deliberately liberal so it works across their variants.
app.post('/api/bank/mono-webhook', async (req, res) => {
  const sec = process.env.MONO_WEBHOOK_SEC;
  if (!sec || !safeEqual(req.get('mono-webhook-secret'), sec)) return res.status(401).json({ status: 'unauthorized' });
  try {
    const event = (req.body?.event || req.body?.type || '').toString();
    const d = req.body?.data || {};
    const accountId = (d?.account?._id || d?.account?.id || d?._id || d?.id || d?.account || '').toString();
    if (!accountId) return res.json({ status: 'ignored' });

    const user = await User.findOne({ 'linkedBanks.accountId': accountId });
    const acct = user?.linkedBanks?.find((b) => b.accountId === accountId);
    if (!user || !acct) return res.json({ status: 'no-account' });

    if (/reauth/i.test(event)) {
      acct.needsReauth = true;
      await user.save();
    } else if (/update|sync|transaction|data\.?status|connected/i.test(event)) {
      acct.dirty = true;                                 // there is new data to pull
      if (monoConfigured() && syncDue(acct, planKey(user), false)) {
        try { await syncMonoAccount(user, acct); }       // pull now if due (else cron gets it)
        catch (e) { console.error('[mono/webhook sync]', e.response?.data || e.message); }
      }
      await user.save();
    }
    return res.json({ status: 'ok' });
  } catch (e) {
    console.error('[mono/webhook]', e.message);
    return res.status(200).json({ status: 'error' });   // 200 so Mono doesn't retry-storm
  }
});

// Unlink the bank account.
// Unlink one account (?accountId=) or all of them.
app.delete('/api/bank/unlink', auth, async (req, res) => {
  try {
    migrateLegacyBank(req.user);
    const accountId = (req.query.accountId || req.body?.accountId || '').toString();
    const toRemove = accountId
      ? req.user.linkedBanks.filter((b) => b.accountId === accountId)
      : [...req.user.linkedBanks];
    if (monoConfigured()) {
      for (const b of toRemove) {
        axios.post(`${MONO_BASE}/accounts/${b.accountId}/unlink`, {}, { headers: monoHeaders(), timeout: 15000 }).catch(() => {});
      }
    }
    req.user.linkedBanks = accountId ? req.user.linkedBanks.filter((b) => b.accountId !== accountId) : [];
    await req.user.save();
    res.json({ connected: req.user.linkedBanks.length > 0, banks: req.user.linkedBanks.length });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// --------------------------
// Cashflow forecast: project the user's money forward from income, bills,
// subscriptions and average day-to-day spend. We can't see a live bank balance, so
// the starting point is what the user enters (?balance=) or, by default, what's left
// of this month's tracked income.
// --------------------------
app.get('/api/cashflow/forecast', auth, async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 90, 7), 180);
    const userId = req.user._id;
    const [txns, bills, subs] = await Promise.all([
      Transaction.find({ userId }).select('date amount type').sort({ date: -1 }).limit(3000).lean(),
      RecurringBill.find({ userId, status: { $ne: 'paused' } }).lean(),
      Subscription.find({ userId, status: 'active' }).lean(),
    ]);

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const sumOf = (rows) => rows.reduce((s, t) => s + Math.abs(t.amount), 0);

    // Typical daily spend over the last 90 days. A plain average let one big one-off
    // (school fees, a deposit on a flat) set the daily rate for the whole forecast and
    // made the chart nosedive, so spending is totalled by week and the heaviest weeks
    // are left out before averaging (lib/cashflowMath).
    const winStart = new Date(today); winStart.setDate(winStart.getDate() - 90);
    const dailyBurn = cashflowMath.typicalDailySpend(txns.filter((t) => t.type === 'expense' && new Date(t.date) >= winStart), today, 90);

    // Monthly income: the stated figure, else the last 90 days' average. Pay day is
    // the most common day-of-month among income rows.
    const incomeTxns = txns.filter((t) => t.type === 'income');
    const monthlyIncome = req.user.monthlyIncome
      || Math.round(sumOf(incomeTxns.filter((t) => new Date(t.date) >= winStart)) / 3);
    let payDay = 28;
    if (incomeTxns.length) {
      const counts = {};
      incomeTxns.forEach((t) => { const d = new Date(t.date).getDate(); counts[d] = (counts[d] || 0) + 1; });
      payDay = Number(Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0]) || 28;
    }

    const entered = Number(req.query.balance);
    const hasEntered = req.query.balance !== undefined && req.query.balance !== '' && Number.isFinite(entered);
    // This month so far: nothing dated in the future (a mis-dated import would otherwise count), and
    // only income and spending, the same rows the Money screen totals.
    const thisMonth = txns.filter((t) => new Date(t.date) >= monthStart && new Date(t.date) <= new Date(today.getTime() + 86400000 - 1));
    const leftThisMonth = sumOf(thisMonth.filter((t) => t.type === 'income')) - sumOf(thisMonth.filter((t) => t.type === 'expense'));
    const start = hasEntered ? entered : leftThisMonth;

    const subDay = (s) => s.renewalDay || (s.nextPayment ? new Date(s.nextPayment).getDate() : 1);
    const dayOutflow = (dom) => {
      let out = 0;
      for (const b of bills) if (b.frequency === 'monthly' && b.dueDate === dom) out += b.amount;
      for (const s of subs) if (s.frequency === 'monthly' && subDay(s) === dom) out += s.cost;
      return out;
    };

    let balance = start;
    // dayString, not toISOString: `today` is a local midnight, and in Lagos that is still yesterday
    // in UTC, which is how the forecast came to name a shortfall date a day before it happens.
    const series = [{ date: dayString(today), balance: Math.round(balance) }];
    let lowest = { date: series[0].date, balance: Math.round(balance) };
    let shortfallDate = null, totalIn = 0, totalOut = 0, nextIncomeIdx = days + 1;

    for (let i = 1; i <= days; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const dom = d.getDate();
      const inflow = (monthlyIncome && dom === payDay) ? monthlyIncome : 0;
      const outflow = dayOutflow(dom) + dailyBurn;
      if (inflow && i < nextIncomeIdx) nextIncomeIdx = i;
      balance += inflow - outflow;
      totalIn += inflow; totalOut += outflow;
      const iso = dayString(d);
      series.push({ date: iso, balance: Math.round(balance) });
      if (balance < lowest.balance) lowest = { date: iso, balance: Math.round(balance) };
      if (shortfallDate === null && balance < 0) shortfallDate = iso;
    }

    // Round 12 Part A: safe to spend, the per-day allowance, days left and the explainer all come from
    // computeSafeToSpend, the same function Home reads, so Plan and Home cannot disagree. This used to
    // be a second formula (actual money left this month minus bills strictly AFTER today, up to a
    // guessed pay day that defaulted to 28), which is how Plan showed 227,326 against Home's 258,326.
    // The one case that stays its own number is a balance the user typed in: that is their own
    // starting figure, so it is that balance minus the same bills window (today to month end).
    const safe = await computeSafeToSpend(req.user, req.query, new Date());
    const fig = safe.summary;
    const figures = hasEntered
      ? (() => {
        const v = safeToSpendFor(monthlyIncome, entered - fig.billsDue);
        return {
          safeToSpend: v, dailyAllowance: v == null ? null : Math.round(v / fig.daysLeft / 50) * 50,
          breakdown: monthlyIncome ? [
            { label: 'Money you have now', amount: Math.round(entered) },
            { label: 'Minus bills and subscriptions still due this month', amount: -Math.round(fig.billsDue) },
            { label: 'Safe to spend', amount: v, isResult: true },
          ] : null,
        };
      })()
      : { safeToSpend: fig.safeToSpend, dailyAllowance: fig.dailyAllowance, breakdown: fig.breakdown };

    res.json({
      days,
      currentBalance: Math.round(start),
      startingFrom: hasEntered ? 'entered' : 'this_month',
      dailyBurn: Math.round(dailyBurn),
      monthlyIncome, payDay, incomeModeled: !!monthlyIncome,
      // With no stated income there is no honest safe-to-spend figure (round 6, B4): null, and the
      // client shows the money on hand instead.
      safeToSpend: figures.safeToSpend,
      dailyAllowance: figures.dailyAllowance,
      daysLeft: fig.daysLeft,
      billsDue: fig.billsDue,
      breakdown: figures.breakdown,
      projectedEnd: series[series.length - 1].balance,
      lowest, shortfallDate,
      totals: { income: Math.round(totalIn), expense: Math.round(totalOut) },
      series,
    });
  } catch (e) {
    console.error('[cashflow/forecast]', e.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// --------------------------
// Home summary: the few numbers the mobile Home hero needs in one call. Safe to
// spend is for the rest of this calendar month, after bills and subscriptions
// still to come (see lib/homeSummary.js). Read-only; nothing here moves money.
// --------------------------
// Round 12 Part A: THE safe-to-spend computation. Home (/api/home/summary) and the forecast
// (/api/cashflow/forecast, which Plan and Cashflow read) both call this, so the figure, the per-day
// allowance, the day count and the bills total can never differ between screens. The window is
// today through the last day of the month, today counted, in Lagos time.
async function computeSafeToSpend(user, query = {}, now = new Date()) {
  const userId = user._id;
  const today = lagosCalendarDate(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  // Irregular income (13.5): last 3 full calendar months' income, used only to
  // decide whether this user's income is irregular and, if so, what to plan on.
  // A window, not a hard cutoff, since months vary in length.
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const [monthTxns, bills, subs, incomeHistory] = await Promise.all([
    // Every row of this month a person would see on a list, not just income and
    // expense: Money counts cash withdrawals and the other kinds too, and Home
    // saying "4 transactions" against Money's "6" is the B3 bug. One query, one
    // definition (lib/periodView.COUNTED_TYPES), both screens.
    Transaction.find({ userId, date: { $gte: monthStart }, type: { $in: COUNTED_TYPES } })
      .select('amount type category date cashAllocated').lean(),
    RecurringBill.find({ userId, status: { $ne: 'paused' } }).lean(),
    Subscription.find({ userId, status: 'active' }).lean(),
    Transaction.find({ userId, type: 'income', date: { $gte: threeMonthsAgo, $lt: monthStart } })
      .select('amount date').lean(),
  ]);
  const sum = (t) => monthTxns.filter((x) => x.type === t).reduce((s, x) => s + Math.abs(x.amount), 0);
  // An expense row the person filed under Savings is money moved, not money spent. It still
  // leaves the account, so it still comes off what is safe to spend, but it belongs on the
  // savings line of the explainer, not the spending line. Insights draw the same line.
  const savingsFiled = monthTxns
    .filter((x) => x.type === 'expense' && x.category === 'Savings')
    .reduce((s, x) => s + Math.abs(x.amount), 0);
  // Group the 3-month window into calendar-month totals for lib/irregularIncome.
  const monthTotals = new Map();
  for (const t of incomeHistory) {
    const key = new Date(t.date).toISOString().slice(0, 7);
    monthTotals.set(key, (monthTotals.get(key) || 0) + Math.abs(t.amount));
  }
  const months = [...monthTotals.entries()].sort().map(([key, total]) => ({ key, total }));
  const incomeIrregular = irregularIncomeLib.isIrregular(months, user.incomeProfile);
  // ?incomeBasis=average|custom&customIncome=N - the one-tap switch off the
  // default "lowest of 3" (13.5). Stateless: the client resends its choice.
  const basisOverride = query.incomeBasis === 'custom' && Number(query.customIncome) > 0
    ? Number(query.customIncome)
    : query.incomeBasis === 'average' ? irregularIncomeLib.averageAmount(months) : null;
  const planning = incomeIrregular ? irregularIncomeLib.planningAmount(months, basisOverride) : null;
  // With no stated income at all AND irregular income with nothing to plan on
  // (basis 'none'), fall through to the honest "no income set" null path -
  // homeSummary already handles monthlyIncome <= 0 that way.
  const effectiveMonthlyIncome = incomeIrregular && planning && planning.amount > 0
    ? planning.amount
    : (user.monthlyIncome || 0);
  const last = null;
  const summary = homeSummary({
    now: today, monthlyIncome: effectiveMonthlyIncome,
    monthIncome: sum('income'), monthExpense: sum('expense') - savingsFiled,
    monthSaved: sum('savings_out') - sum('savings_back') + savingsFiled,
    bills, subs, monthTxnCount: 0, lastSyncAt: last,
  });
  return { summary, monthTxns, sum, incomeIrregular, planning, effectiveMonthlyIncome };
}

app.get('/api/home/summary', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const lagos = birthday.lagosParts(now);
    const budgetMonth = `${lagos.year}-${String(lagos.month).padStart(2, '0')}`;
    const [safe, last, unread, budgets] = await Promise.all([
      computeSafeToSpend(req.user, req.query, now),
      Transaction.findOne({ userId }).sort({ createdAt: -1 }).select('createdAt').lean(),
      // Bell count and this month's budgets ride along, so Home needs one request, not three.
      Notification.countDocuments(centre.unreadFilter(userId, now)),
      Budget.find({ userId, month: budgetMonth }).select('category amount month').lean(),
    ]);
    const { monthTxns, sum, incomeIrregular, planning } = safe;
    // The figures Money shows for the same period, worked out the same way (B2/B3).
    const period = monthRange(now);
    const figures = periodFigures(monthTxns, period);
    // The "N things need a quick look" line comes from the same function the Action
    // Center list uses, so the count and the rows always match.
    const items = await actionCenterItemsCached(userId);
    const counts = items.reduce((m, it) => { m[it.type] = (m[it.type] || 0) + 1; return m; }, {});
    const pick = (t) => items.find((i) => i.type === t) || null;
    // Round 6, Block 4: the line on Home is the CARD queue's own count, not a second
    // tally of a different list. `cards` is how many questions there are, `things` is
    // how many transactions those questions are about (a grouped card standing for
    // six payments counts six), and `line` is the copy itself, built by the same
    // module the screen uses, so the two can never word it differently.
    const queue = await actionCardQueueCached(req.user).catch(() => null);
    const actions = {
      total: items.length, counts,
      cards: queue ? queue.counts.total : 0,
      things: queue ? queue.counts.things : 0,
      urgent: queue ? queue.counts.urgent : 0,
      line: queue ? actionCards.homeLine(queue.counts, period.label) : null,
      sort: queue ? queue.counts.toSort : (pick('sort_categories')?.count || 0),
      // Cash to log is this month's figure, the same one Money shows, and the line
      // says so (B2). The Cash screen still lists every withdrawal waiting.
      cashTotal: figures.cash.total,
      cashCount: figures.cash.count,
      cashPeriod: period.label,
      overdue: pick('overdue_payments')?.count || 0,
    };
    res.json({
      unread, budgets,
      ...safe.summary,
      monthTxnCount: figures.count,
      lastSyncAt: last?.createdAt ? new Date(last.createdAt).toISOString() : null,
      incomeIrregular,
      planningBasis: planning?.basis || null,
      monthIncomeSoFar: incomeIrregular ? Math.round(sum('income')) : null,
      periodLabel: period.label,
      actions,
    });
  } catch (e) {
    console.error('[home/summary]', e.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// Prepaid electricity (13.4): no due date, so Automonie learns the rhythm instead -
// the median interval and amount of the last 6 purchases, once there have been at
// least 3. Tokens themselves never show here (existing rule); this is purely the
// "usually every N days" Coming-up line.
app.get('/api/electricity/rhythm', auth, async (req, res) => {
  try {
    const rows = await Transaction.find({ userId: req.user._id, type: 'expense', category: 'Utilities' })
      .select('amount date description').sort({ date: -1 }).limit(60).lean();
    const purchases = rows
      .filter((t) => matchMerchant(t.description)?.merchant === 'Electricity')
      .map((t) => ({ date: t.date, amount: Math.abs(t.amount) }));
    const rhythm = electricityRhythm(purchases);
    res.json({ rhythm, dueSoon: rhythm ? electricityDueSoon(rhythm) : false, purchaseCount: purchases.length });
  } catch (e) { console.error('[electricity/rhythm]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// --------------------------
// AI Assistant - natural-language Q&A over the user's own finances
// --------------------------
// Runs on Gemini (the shared llmConfig). Off until AI_ASSISTANT_ENABLED=true is set
// on the host, so turning on the key for parsing doesn't also launch the assistant.
// While off, the endpoint returns a friendly "coming soon" reply.
// Saved chat with the assistant, so it is still there when the user comes back. The
// last CHAT_KEEP messages only; deleted with the account or by "New chat".
const CHAT_KEEP = 60;
const aiChatSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  messages: { type: [{ _id: false, role: { type: String, enum: ['user', 'assistant'] }, content: String, actions: { type: mongoose.Schema.Types.Mixed, default: undefined }, at: Date }], default: [] },
}, { timestamps: true });
const AiChat = mongoose.model('AiChat', aiChatSchema);

// The chat assistant: paid Gemini when GEMINI_PAID_API_KEY is set; otherwise the free
// services in order (Gemini free, Grok, Cloudflare, OpenRouter, NVIDIA), the owner's
// choice (Oct 2026). On a free service the snapshot leaves out the user's name and
// strips names and numbers from transaction descriptions (lib/aiStrip).
const assistantChain = () => {
  const paid = llmConfig();
  return paid ? [paid] : aiProviders.strippedChain();
};
const assistantOnFreeTier = () => !llmConfig() && assistantChain().length > 0;
const aiConfigured = () => process.env.AI_ASSISTANT_ENABLED === 'true' && assistantChain().length > 0;
const aiModel = (cfg) => (llmConfig() && process.env.AI_ASSISTANT_MODEL) || (cfg || assistantChain()[0] || {}).model || null;

const naira = (n) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

// Build a compact, structured snapshot of the user's finances for the model.
// We summarise rather than dump every row - keeps token cost down and avoids
// leaking more raw data than needed. NGN throughout.
// `refs` (optional) collects the ids of the numbered recent transactions, so the
// assistant can point at one (#3) when it proposes an edit or a delete.
const buildFinancialContext = async (user, { free = false, refs = null } = {}) => {
  const userId = user._id;
  const desc = (t) => (free ? stripText(t || '') : (t || '')).slice(0, 50);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const since90 = new Date(today); since90.setDate(since90.getDate() - 90);
  const thisMonth = monthKey(today);

  const [txns, budgets, goals, bills, subs] = await Promise.all([
    Transaction.find({ userId }).select('date description amount category type').sort({ date: -1 }).limit(600).lean(),
    Budget.find({ userId, month: thisMonth }).lean(),
    Goal.find({ userId }).lean(),
    RecurringBill.find({ userId, status: { $ne: 'paused' } }).lean(),
    Subscription.find({ userId, status: 'active' }).lean(),
  ]);

  const recent = txns.filter((t) => new Date(t.date) >= since90);
  const sum = (arr) => arr.reduce((s, t) => s + Math.abs(t.amount), 0);
  const income90 = sum(recent.filter((t) => t.type === 'income'));
  const expense90 = sum(recent.filter((t) => t.type === 'expense'));

  // This-month income/expense + per-category expense breakdown.
  const monthTxns = txns.filter((t) => monthKey(new Date(t.date)) === thisMonth);
  const incomeMonth = sum(monthTxns.filter((t) => t.type === 'income'));
  const expenseMonth = sum(monthTxns.filter((t) => t.type === 'expense'));
  const byCat = {};
  monthTxns.filter((t) => t.type === 'expense').forEach((t) => {
    byCat[t.category] = (byCat[t.category] || 0) + Math.abs(t.amount);
  });
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 8);

  // Budgets vs actual this month.
  const budgetLines = budgets.map((b) => {
    const spent = byCat[b.category] || 0;
    return `  - ${b.category}: budget ${naira(b.amount)}, spent ${naira(spent)} (${b.amount ? Math.round((spent / b.amount) * 100) : 0}%)`;
  });

  const lines = [];
  lines.push(`User: ${free ? 'there' : (user.name?.split(' ')[0] || 'there')}`);
  lines.push(`Currency: NGN (Nigerian Naira). Today: ${dayString(today)}.`);
  if (user.monthlyIncome) lines.push(`Stated monthly income: ${naira(user.monthlyIncome)}`);
  if (user.primaryGoal) lines.push(`Primary goal: ${user.primaryGoal}`);
  lines.push('');
  lines.push(`This month (${thisMonth}): income ${naira(incomeMonth)}, expenses ${naira(expenseMonth)}, net ${naira(incomeMonth - expenseMonth)}.`);
  lines.push(`Last 90 days: income ${naira(income90)}, expenses ${naira(expense90)}, avg monthly spend ≈ ${naira(expense90 / 3)}.`);
  if (topCats.length) {
    lines.push('Top expense categories this month:');
    topCats.forEach(([c, v]) => lines.push(`  - ${c}: ${naira(v)}`));
  }
  if (budgetLines.length) { lines.push('Budgets this month:'); lines.push(...budgetLines); }
  if (goals.length) {
    lines.push('Savings goals:');
    goals.forEach((g) => lines.push(
      `  - ${g.name}: ${naira(g.current)} of ${naira(g.target)} (${g.target ? Math.round((g.current / g.target) * 100) : 0}%), due ${new Date(g.deadline).toISOString().slice(0, 10)}`,
    ));
  }
  if (bills.length) {
    lines.push('Recurring bills:');
    bills.slice(0, 12).forEach((b) => lines.push(`  - ${b.name}: ${naira(b.amount)} ${b.frequency || 'monthly'}${b.dueDate ? `, day ${b.dueDate}` : ''}`));
  }
  if (subs.length) {
    lines.push('Subscriptions:');
    subs.slice(0, 12).forEach((s) => lines.push(`  - ${s.name}: ${naira(s.cost)} ${s.frequency || 'monthly'}`));
  }
  // A modest tail of recent transactions for "what did I spend on X" questions.
  lines.push('');
  lines.push('Most recent transactions (newest first, #number to point at one):');
  txns.slice(0, 40).forEach((t, i) => {
    if (refs) refs.push(String(t._id));
    lines.push(`  #${i + 1}  ${new Date(t.date).toISOString().slice(0, 10)}  ${t.type === 'income' ? '+' : '-'}${naira(Math.abs(t.amount))}  ${t.category}  ${desc(t.description)}`);
  });

  return lines.join('\n');
};

const AI_SYSTEM_PROMPT = `You are Automonie's built-in finance assistant for a Nigerian personal-finance app. You help the user understand their money AND take actions in the app on their behalf.

You can do two kinds of things:
1. INSIGHTS & REPORTS - answer questions and produce summaries/reports from the user's financial snapshot (provided in their message). Examples: "where is my money going", "give me a spending report for this month", "am I on track with my budgets".
2. ACTIONS - actually create things in the app using the provided tools: log a transaction, set a budget, create a savings goal, add a subscription to track, or set up a recurring bill.

Rules:
- All amounts are in Nigerian Naira (₦). Format money with the ₦ symbol and thousands separators.
- For insights/reports, use ONLY the snapshot data. Never invent transactions, balances, or numbers. If the data doesn't cover the question, say so and suggest what to track.
- For actions, use the matching tool. If a required detail is missing or ambiguous (e.g. the amount, the goal's target, or a deadline), ASK a short clarifying question instead of guessing. Never fabricate values for an action.
- After performing an action, confirm briefly what you did (the tool result tells you if it succeeded).
- To delete or change one of the user's transactions, find it in the numbered list and call propose_delete_transaction or propose_edit_transaction with its #number. This only PROPOSES the change: the user must tap Confirm in the chat. Never say it is deleted or changed; say it is ready for them to confirm. If you can't tell which transaction they mean, ask.
- You cannot move money, pay bills, contribute to goals, or delete or edit budgets, goals, bills or subscriptions - if asked, explain they can do that from the relevant screen.
- Format for a small chat panel: open with one short sentence that answers the question, then at most 4 short bullet points if more detail helps. Use **bold** only for key figures or names. No headings, tables, emoji or long paragraphs. Never list your own capabilities unless the user asks what you can do; for a greeting, reply in one friendly sentence and suggest one thing to ask.
- Give general budgeting/savings guidance, but no regulated investment, tax, or legal advice; suggest a professional for those. Be encouraging and non-judgmental.
- If the user describes something broken or missing that's specific to their account (e.g. a forwarded email never arrived, a statement won't import, a bank alert is missing) and none of your tools can fix it, say briefly that you can't verify that from here and suggest opening Support from Help, rather than guessing at a cause you can't check.`;

// Tools the assistant can call, scoped to the requesting user. The create_* tools
// write; the propose_* tools write nothing: they return a change for the user to
// confirm in the chat, and the confirm goes through the normal transaction routes.
// Nothing here moves money.
const AI_TOOLS = [
  {
    name: 'propose_delete_transaction',
    description: 'Propose deleting one transaction from the numbered recent list. Nothing is deleted until the user taps Confirm.',
    parameters: {
      type: 'object',
      properties: { ref: { type: 'number', description: 'The #number of the transaction in the snapshot list' } },
      required: ['ref'],
    },
  },
  {
    name: 'propose_edit_transaction',
    description: 'Propose changing one transaction from the numbered recent list (category, amount, description, date or type). Nothing changes until the user taps Confirm. Include only the fields that should change.',
    parameters: {
      type: 'object',
      properties: {
        ref: { type: 'number', description: 'The #number of the transaction in the snapshot list' },
        category: { type: 'string' },
        amount: { type: 'number', description: 'New positive amount in NGN' },
        description: { type: 'string' },
        date: { type: 'string', description: 'New date, YYYY-MM-DD' },
        type: { type: 'string', enum: ['income', 'expense'] },
      },
      required: ['ref'],
    },
  },
  {
    name: 'create_transaction',
    description: 'Log a new income or expense transaction for the user. Use when the user says they earned, received, spent, paid, or bought something.',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['income', 'expense'] },
        amount: { type: 'number', description: 'Positive amount in NGN' },
        category: { type: 'string', description: 'e.g. Food, Transport, Salary, Bills' },
        description: { type: 'string', description: 'Short note, e.g. "Lunch at Chicken Republic"' },
        date: { type: 'string', description: 'YYYY-MM-DD; defaults to today if omitted' },
      },
      required: ['type', 'amount', 'category', 'description'],
    },
  },
  {
    name: 'create_budget',
    description: "Set a monthly spending budget for a category. Use when the user wants to budget or cap spending on something.",
    parameters: {
      type: 'object',
      properties: {
        category: { type: 'string' },
        amount: { type: 'number', description: 'Monthly limit in NGN' },
        month: { type: 'string', description: "YYYY-MM; defaults to the current month" },
      },
      required: ['category', 'amount'],
    },
  },
  {
    name: 'create_goal',
    description: 'Create a savings goal the user is working toward.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        target: { type: 'number', description: 'Target amount in NGN' },
        deadline: { type: 'string', description: 'YYYY-MM-DD target date' },
        category: { type: 'string', description: 'Optional, defaults to General' },
      },
      required: ['name', 'target', 'deadline'],
    },
  },
  {
    name: 'add_subscription',
    description: 'Add a recurring subscription to track (e.g. Netflix, DSTV, gym). Tracking only - it does not auto-pay.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        cost: { type: 'number', description: 'Recurring cost in NGN' },
        frequency: { type: 'string', enum: ['monthly', 'yearly'] },
        category: { type: 'string' },
      },
      required: ['name', 'cost'],
    },
  },
  {
    name: 'create_bill',
    description: 'Set up a recurring bill reminder (e.g. rent, electricity) due on a day of the month. Reminder/tracking only - it does not auto-pay.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        amount: { type: 'number', description: 'Amount in NGN' },
        dueDate: { type: 'number', description: 'Day of month (1-31) the bill is due' },
        frequency: { type: 'string', enum: ['monthly', 'yearly'] },
        category: { type: 'string' },
      },
      required: ['name', 'amount', 'dueDate'],
    },
  },
];
// The same tools in the chat-completions function-calling shape.
const AI_FUNCTIONS = AI_TOOLS.map((t) => ({ type: 'function', function: t }));

// Execute one assistant tool call against the DB, scoped to `user`. Returns a
// { ok, summary } result that is fed back to the model and surfaced to the UI.
const txnLabel = (t) => `${t.type === 'income' ? '+' : '-'}${naira(Math.abs(t.amount))} ${t.category}, ${String(t.description || '').slice(0, 40)}, ${new Date(t.date).toISOString().slice(0, 10)}`;

const executeAiTool = async (name, input, user, { refs = [] } = {}) => {
  const userId = user._id;
  try {
    // Proposals: check the transaction is the user's and the change is valid, then
    // hand it to the chat to confirm. Nothing is written here.
    if (name === 'propose_delete_transaction' || name === 'propose_edit_transaction') {
      const id = refs[(parseInt(input.ref, 10) || 0) - 1];
      const txn = id && await Transaction.findOne({ _id: id, userId }).lean();
      if (!txn) return { ok: false, summary: 'That transaction number is not in the list. Ask the user which one they mean.' };
      const label = txnLabel(txn);
      if (name === 'propose_delete_transaction') {
        return { ok: true, pending: true, kind: 'proposal', summary: `Not done yet: waiting for the user to tap Confirm to delete ${label}.`, proposal: { kind: 'delete', id, label } };
      }
      const changes = {};
      if (typeof input.category === 'string' && input.category.trim()) changes.category = input.category.trim().slice(0, 40);
      if (Number(input.amount) > 0) changes.amount = Math.abs(Number(input.amount));
      if (typeof input.description === 'string' && input.description.trim()) changes.description = input.description.trim().slice(0, 120);
      if (input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date) && !isNaN(Date.parse(input.date))) changes.date = input.date;
      if (['income', 'expense'].includes(input.type)) changes.type = input.type;
      if (!Object.keys(changes).length) return { ok: false, summary: 'No valid change was given. Ask the user what should change.' };
      const what = Object.entries(changes).map(([k, v]) => `${k} to ${k === 'amount' ? naira(v) : v}`).join(', ');
      return { ok: true, pending: true, kind: 'proposal', summary: `Not done yet: waiting for the user to tap Confirm to change ${what} on ${label}.`, proposal: { kind: 'edit', id, label, changes } };
    }

    if (name === 'create_transaction') {
      const { type, category, description } = input;
      const amount = Math.abs(Number(input.amount));
      if (!['income', 'expense'].includes(type) || !amount || !category || !description) {
        return { ok: false, summary: 'Missing required fields for the transaction.' };
      }
      const date = input.date && !isNaN(Date.parse(input.date)) ? new Date(input.date) : new Date();
      const txn = new Transaction({
        userId, date, description: String(description).trim(),
        amount: type === 'expense' ? -amount : amount,
        category: String(category).trim(), type, source: 'manual',
      });
      // Ask can't show chips: use where this category was last paid from, else cash.
      const src = await lastManualSource(userId, txn.category).catch(() => null);
      if (src && src.kind === 'bank') { txn.bank = src.bank; txn.bankCode = src.bankCode; txn.accountMask = src.accountMask; }
      else txn.paymentMethod = 'cash';
      await txn.save();
      rememberCategory(userId, txn.category, type);
      if (type === 'expense') checkBudgetAlert(userId, txn.category, date.toISOString().slice(0, 7));
      return { ok: true, summary: `Logged ${type} of ${naira(amount)} - ${category} (${txn.description}) ${type === 'income' ? 'into' : 'from'} ${txn.bank || 'Cash'}. They can change this on the transaction.`, kind: 'transaction' };
    }

    if (name === 'create_budget') {
      const category = String(input.category || '').trim();
      const amount = Math.abs(Number(input.amount));
      if (!category || !amount) return { ok: false, summary: 'Category and amount are required for a budget.' };
      const month = /^\d{4}-\d{2}$/.test(input.month || '') ? input.month : new Date().toISOString().slice(0, 7);
      if (await Budget.findOne({ userId, category, month })) {
        return { ok: false, summary: `A budget for ${category} already exists for ${month}. They can edit it on the Budget screen.` };
      }
      await new Budget({ userId, category, amount, month }).save();
      rememberCategory(userId, category, 'expense');
      return { ok: true, summary: `Set a ${naira(amount)} budget for ${category} (${month}).`, kind: 'budget' };
    }

    if (name === 'create_goal') {
      const name2 = String(input.name || '').trim();
      const target = Math.abs(Number(input.target));
      if (!name2 || !target || !input.deadline || isNaN(Date.parse(input.deadline))) {
        return { ok: false, summary: 'A name, target amount, and a valid deadline date are required for a goal.' };
      }
      await new Goal({ userId, name: name2, target, current: 0, deadline: new Date(input.deadline), category: input.category || 'General' }).save();
      return { ok: true, summary: `Created goal "${name2}" - target ${naira(target)} by ${new Date(input.deadline).toISOString().slice(0, 10)}.`, kind: 'goal' };
    }

    if (name === 'add_subscription') {
      const name2 = String(input.name || '').trim();
      const cost = Math.abs(Number(input.cost));
      if (!name2 || !cost) return { ok: false, summary: 'A name and cost are required for a subscription.' };
      await new Subscription({
        userId, name: name2, cost, frequency: input.frequency || 'monthly',
        category: input.category || 'Entertainment', status: 'active',
        nextPayment: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      }).save();
      return { ok: true, summary: `Now tracking subscription "${name2}" - ${naira(cost)} ${input.frequency || 'monthly'}.`, kind: 'subscription' };
    }

    if (name === 'create_bill') {
      const name2 = String(input.name || '').trim();
      const amount = Math.abs(Number(input.amount));
      const dueDate = Math.min(Math.max(parseInt(input.dueDate, 10) || 0, 1), 31);
      if (!name2 || !amount || !dueDate) return { ok: false, summary: 'A name, amount, and due day (1-31) are required for a bill.' };
      const now = new Date();
      let nextDue = new Date(now.getFullYear(), now.getMonth(), dueDate);
      if (nextDue < now) nextDue = new Date(now.getFullYear(), now.getMonth() + 1, dueDate);
      await new RecurringBill({
        userId, name: name2, amount, dueDate, frequency: input.frequency || 'monthly',
        category: input.category || 'Bills', nextDue, status: 'active',
      }).save();
      return { ok: true, summary: `Set up bill reminder "${name2}" - ${naira(amount)} due on day ${dueDate} each ${input.frequency === 'yearly' ? 'year' : 'month'}.`, kind: 'bill' };
    }

    return { ok: false, summary: `Unknown action: ${name}.` };
  } catch (e) {
    console.error('[executeAiTool]', name, e.message);
    return { ok: false, summary: 'That action failed to save. Please try again or do it from the relevant screen.' };
  }
};

// Which key-gated features are switched on, so clients can hide what isn't live.
// Feature switches the apps read at start-up. Key-gated ones turn on when their keys
// are set; the rest are plain flags, off unless set to 'true'. Shared Expenses is off:
// its screens are hidden, and the entries people made stay on their devices.
app.get('/api/features', auth, async (req, res) => {
  res.json({
    flags: featureFlags.resolveAll(await flagRows(), req.user._id),
    assistant: aiConfigured(),
    bankLink: monoConfigured(),
    sharedExpenses: process.env.FEATURE_SHARED_EXPENSES === 'true',
    billPay: billPay.config().enabled,
    gmailBankEmails: process.env.FEATURE_GMAIL_BANK_EMAILS === 'true', // round 10 F3 experiment, off until the ship gate is met
    helpCentre: true, // always on: backed by backend/data/help.json until Sanity keys are set
    whatsappSupport: !!process.env.WHATSAPP_SUPPORT_NUMBER,
  });
});

app.get('/api/ai/status', auth, async (req, res) => {
  res.json({ configured: aiConfigured(), model: aiConfigured() ? aiModel() : null, freeTier: aiConfigured() && assistantOnFreeTier(), plan: req.user.plan || 'free' });
});

app.get('/api/ai/history', auth, async (req, res) => {
  try {
    const chat = await AiChat.findOne({ userId: req.user._id }).lean();
    res.json({ messages: (chat?.messages || []).map((m) => ({ role: m.role, content: m.role === 'assistant' ? cleanAiText(m.content) : m.content, actions: m.actions || [], at: m.at })) });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});
app.delete('/api/ai/history', auth, async (req, res) => {
  try { await AiChat.deleteOne({ userId: req.user._id }); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/ai/chat', aiLimiter, auth, async (req, res) => {
  try {
    const message = (req.body?.message || '').toString().trim();
    if (!message) return res.status(400).json({ message: 'Please enter a question.' });
    if (message.length > 2000) return res.status(400).json({ message: 'Message is too long (max 2000 characters).' });

    if (!aiConfigured()) {
      return res.json({
        configured: false,
        reply: "The AI assistant isn't switched on for this account yet - it's coming soon. In the meantime you can explore your Dashboard, Financial Health, and Cashflow for insights into your spending.",
      });
    }

    // "Ask about my money" is a Plus feature (the trial includes it).
    if (!hasFeature(req.user, 'ask-money')) return res.status(402).json(upgradeRequired('ask-money'));

    // Help-first (round9 B2): a clear how-to question gets answered straight from a
    // Help article, with its link, instead of the LLM - deterministic, free, and
    // keeps how-to answers to content an owner has actually reviewed. Anything that
    // doesn't read as a how-to (or has no confident match) falls through to the
    // normal assistant below, unchanged.
    if (helpContent.isHowToQuestion(message)) {
      const match = await helpContent.bestMatch(message);
      if (match) {
        trackEvent('help_article_viewed', { userId: req.user._id, properties: { slug: match.slug, via: 'ask' } });
        const reply = `${helpContent.condensed(match)}\n\nLearn more: /help#${match.slug}`;
        return res.json({ configured: true, freeTier: false, reply, actions: [], changed: false, helpArticle: { slug: match.slug, title: match.title } });
      }
      trackEvent('help_search_no_result', { userId: req.user._id, properties: { query: message.slice(0, 200), via: 'ask' } });
    }

    // Sanitise client-supplied history into a clean alternating turn list.
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
    const priorTurns = history
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .map((m) => ({ role: m.role, content: m.content.toString().slice(0, 4000) }));

    const free = assistantOnFreeTier();
    const refs = [];
    const context = await buildFinancialContext(req.user, { free, refs });

    // Try each service until one answers; then keep using it for the rest of this turn.
    const chain = assistantChain();
    let cfg = null;
    const messages = [
      { role: 'system', content: AI_SYSTEM_PROMPT },
      ...priorTurns,
      {
        role: 'user',
        content: `Here is my current financial snapshot:\n\n${context}\n\n---\n\nMy question/request: ${message}`,
      },
    ];

    // Agentic loop: let the model call CREATE tools, execute them, feed results back,
    // and continue until it produces a final text answer. Capped so a misbehaving
    // turn can't loop forever.
    const actions = [];
    let reply = '';
    const callModel = async (c) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      try {
        const r = await fetch(`${c.baseURL}/chat/completions`, {
          method: 'POST', signal: ctrl.signal,
          headers: { Authorization: `Bearer ${c.apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: aiModel(c), max_tokens: 1024, temperature: 0.3, messages, tools: AI_FUNCTIONS }),
        });
        if (!r.ok) { const err = new Error(`assistant ${c.name} HTTP ${r.status}`); err.status = r.status; throw err; }
        return (await r.json())?.choices?.[0]?.message || {};
      } finally { clearTimeout(timer); }
    };
    for (let step = 0; step < 6; step++) {
      let msg = null, lastErr = null;
      for (const c of (cfg ? [cfg] : chain)) {
        try { msg = await callModel(c); cfg = c; break; }
        catch (e) { lastErr = e; console.error('[ai/chat]', e.message); }
      }
      if (!msg) throw lastErr || new Error('no assistant provider');
      if (typeof msg.content === 'string' && msg.content.trim()) reply = msg.content.trim();

      const calls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
      if (!calls.length) break;

      // Echo the assistant turn (with its tool calls), then answer each call.
      messages.push({ role: 'assistant', content: msg.content || null, tool_calls: calls });
      for (const call of calls) {
        let input = {};
        try { input = JSON.parse(call.function?.arguments || '{}'); } catch { /* empty args */ }
        const result = await executeAiTool(call.function?.name, input, req.user, { refs });
        actions.push({ tool: call.function?.name, ok: result.ok, kind: result.kind, summary: result.summary, ...(result.pending ? { pending: true, proposal: result.proposal } : {}) });
        messages.push({ role: 'tool', tool_call_id: call.id, content: result.summary });
      }
    }

    // Never let the reply claim an action that didn't happen (lib/assistantGuard).
    const finalReply = cleanAiText(guardReply(reply, message, actions));
    const now = new Date();
    await AiChat.updateOne({ userId: req.user._id }, { $push: { messages: { $each: [
      { role: 'user', content: message.slice(0, 4000), at: now },
      { role: 'assistant', content: finalReply.slice(0, 8000), actions: actions.length ? actions : undefined, at: now },
    ], $slice: -CHAT_KEEP } } }, { upsert: true }).catch((e) => console.error('[ai/chat] save', e.message));
    res.json({
      configured: true,
      freeTier: free,
      reply: finalReply,
      actions,
      // True if anything was created - the UI uses this to refresh data views.
      changed: actions.some((a) => a.ok && !a.pending),
    });
  } catch (e) {
    console.error('[ai/chat]', e.status || '', e.message);
    if (e.status === 429) return res.status(429).json({ message: 'The assistant is busy right now. Please try again in a moment.' });
    res.status(500).json({ message: 'The assistant ran into a problem. Please try again.' });
  }
});

// --------------------------
// AI counterparty -> purpose inference (spec 6.1): turn generic "Transfer" rows into
// real purposes (rent / savings / family / salary…). STAGED, keys-pending: the model
// only runs when the Gemini key is set; it PROPOSES, lib/purposeInference validates
// against a closed allow-list, and the user CONFIRMS before anything is written.
// Pro-gated (an AI feature, like the assistant / C6 / C1).
// --------------------------

// The generic-transfer groups worth asking about: deterministic, no model call, so
// the UI can show the work up front. `available` says whether inference is live.
// Tier-1 hint: the category the user has already taught for a counterparty (their
// own LearnedCategory rules). Returned as candidate.key -> category. Global consensus
// isn't consulted here: it already stamps categories at import time, so those rows
// aren't generic candidates any more.
async function purposeHints(userId, candidates) {
  const hints = new Map();
  const rules = await LearnedCategory.find({ userId }).lean();
  if (!rules.length) return hints;
  const learned = new Map(rules.map((r) => [r.key, r.category]));
  for (const c of candidates) {
    const k = deriveCategoryKey(c.counterparty);
    if (k && learned.has(k)) hints.set(c.key, learned.get(k));
  }
  return hints;
}

// Tier-2: send the residual (ambiguous) candidates to Gemini and return validated
// proposals tagged source:'ai'. A failure just means Tier-1's results stand.
async function tier2Propose(residual, cfg) {
  const prompt = purposeInf.buildInferencePrompt(residual, naira);
  const raw = await inferPurposesLLM(prompt, cfg);
  return purposeInf.validateProposals(raw, residual).map((p) => ({ ...p, source: 'ai' }));
}

// Card, POS and web purchases are shops (the merchant suggestions handle those), not
// transfers to ask a purpose for.
const isTransferLike = (t) => !/\b(pos|purchase|web ?pmt|card payment)\b/i.test(t.description || '');

// The generic-transfer groups worth asking about: deterministic, no model call. The
// feature ALWAYS works (Tier-1 is free/on-box); `booster` names the LLM tail provider
// when one is configured, else null.
app.get('/api/ai/purpose/candidates', auth, async (req, res) => {
  try {
    if (!hasFeature(req.user, 'ai-purpose')) return res.status(402).json(upgradeRequired('ai-purpose'));
    const txns = await Transaction.find({ userId: req.user._id, type: { $in: ['income', 'expense'] } })
      .select('description amount category type date').sort({ date: -1 }).limit(1000).lean();
    const candidates = purposeInf.buildCandidates(txns.filter(isTransferLike));
    const cfg = llmConfig();
    res.json({
      available: true,                    // Tier-1 always available
      booster: cfg ? cfg.name : null,     // LLM tail, if configured
      candidates: candidates.map((c) => ({ counterparty: c.counterparty, count: c.count, avgAmount: c.avgAmount, totalAmount: c.totalAmount, direction: c.direction, cadence: c.cadence, txnIds: c.txnIds })),
    });
  } catch (e) { console.error('[ai/purpose/candidates]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Hybrid inference (spec 6.1). Tier-1: free/on-box deterministic classifier (learned-
// category hints + keyword rules + cadence/amount heuristics). Tier-2 (optional): only
// the ambiguous tail Tier-1 couldn't label goes to the configured LLM provider. Both
// tiers are validated against the closed allow-list; the user still confirms. Only
// redacted names/amounts/cadence ever leave the server (no account numbers).
app.post('/api/ai/purpose/infer', auth, async (req, res) => {
  try {
    if (!hasFeature(req.user, 'ai-purpose')) return res.status(402).json(upgradeRequired('ai-purpose'));
    const txns = await Transaction.find({ userId: req.user._id, type: { $in: ['income', 'expense'] } })
      .select('description amount category type date').sort({ date: -1 }).limit(1000).lean();
    const candidates = purposeInf.buildCandidates(txns.filter(isTransferLike));
    if (!candidates.length) return res.json({ available: true, proposals: [], tiers: { rules: 0, ai: 0 } });

    // Tier-1: deterministic, free.
    const hints = await purposeHints(req.user._id, candidates);
    const proposals = [];
    const residual = [];
    for (const c of candidates) {
      const p = proposalFrom(c, classifyPurpose(c, hints.get(c.key) || null));
      if (p) proposals.push(p); else residual.push(c);
    }
    const rulesCount = proposals.length;

    // Tier-2: the ambiguous tail only, if an LLM provider is configured + keyed.
    let aiCount = 0;
    const cfg = llmConfig();
    if (residual.length && cfg) {
      try {
        const aiProps = await tier2Propose(residual, cfg);
        aiCount = aiProps.length;
        proposals.push(...aiProps);
      } catch (e) { console.error('[ai/purpose/tier2]', e.status || '', e.message); } // Tier-1 stands
    }

    res.json({ available: true, proposals, tiers: { rules: rulesCount, ai: aiCount } });
  } catch (e) {
    console.error('[ai/purpose/infer]', e.message);
    res.status(500).json({ message: 'Could not analyse those transactions.' });
  }
});

// Superadmin diagnostic: which AI providers are set up in each group, and a one-shot
// LIVE ping of each, so you can confirm the keys actually work. Not on any hot path.
app.get('/api/admin/ai/providers', auth, superAdminAuth, async (req, res) => {
  const ping = async (cfg) => {
    const started = Date.now();
    try { const t = await aiProviders.chat(cfg, { content: 'Reply with the single word OK', maxTokens: 5, json: false, timeoutMs: 10000 }); return { provider: cfg.name, model: cfg.model, ok: true, ms: Date.now() - started, sample: t.slice(0, 20) }; }
    catch (e) { return { provider: cfg.name, model: cfg.model, ok: false, error: String(e.status || e.message).slice(0, 60) }; }
  };
  const personal = aiProviders.personalConfig();
  res.json({
    personal: personal ? await ping(personal) : { configured: false, note: 'Set GEMINI_PAID_API_KEY (a billed Google project) to switch on the personal-data features.' },
    stripped: await Promise.all(aiProviders.strippedChain().map(ping)),
  });
});

app.get('/api/admin/ai/ping', auth, superAdminAuth, async (req, res) => {
  const cfg = llmConfig();
  if (!cfg) return res.json({ configured: false, provider: null, message: 'No GEMINI_PAID_API_KEY set: personal-data AI is off, rules only.' });
  const started = Date.now();
  try {
    const r = await fetch(`${cfg.baseURL}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: cfg.model, max_tokens: 5, temperature: 0, messages: [{ role: 'user', content: 'Reply with the single word: OK' }] }),
    });
    const body = await r.text();
    if (!r.ok) return res.json({ configured: true, provider: cfg.name, model: cfg.model, ok: false, status: r.status });
    let sample = ''; try { sample = JSON.parse(body)?.choices?.[0]?.message?.content || ''; } catch { /* noop */ }
    return res.json({ configured: true, provider: cfg.name, model: cfg.model, ok: true, ms: Date.now() - started, sample: sample.slice(0, 60) });
  } catch {
    return res.json({ configured: true, provider: cfg.name, model: cfg.model, ok: false });
  }
});

// Apply a confirmed proposal: set the category on the named transactions and LEARN it
// so future transfers from the same counterparty auto-apply. Validates the category
// is one the allow-list produces (a user can't push arbitrary categories through).
// AI categories for "Other" spending (stripped-data chain). Each merchant is asked
// about once and cached for everyone: the cache holds a stripped merchant name and a
// category, nothing about any user.
const aiMerchantCacheSchema = new mongoose.Schema({
  key:      { type: String, required: true, unique: true }, // stripped merchant, lower case
  category: { type: String, required: true },
  provider: { type: String, default: '' },
}, { timestamps: true });
const AiMerchantCache = mongoose.model('AiMerchantCache', aiMerchantCacheSchema);
const MERCHANT_CATEGORIES = [...GLOBAL_ELIGIBLE_CATEGORIES, 'Other'];

app.get('/api/ai/merchants/suggest', aiLimiter, auth, async (req, res) => {
  try {
    if (!hasFeature(req.user, 'ai-purpose')) return res.status(402).json(upgradeRequired('ai-purpose'));
    const txns = await Transaction.find({ userId: req.user._id, type: 'expense', category: { $in: [...merchantSuggest.UNSORTED] } })
      .select('description category type').sort({ date: -1 }).limit(1000).lean();
    const groups = merchantSuggest.merchantGroups(txns);
    const available = aiProviders.strippedChain().length > 0;
    if (!groups.length) return res.json({ available, proposals: [] });
    const cached = new Map((await AiMerchantCache.find({ key: { $in: groups.map((g) => g.key) } }).lean()).map((c) => [c.key, c]));
    const ask = groups.filter((g) => !cached.has(g.key)).map((g) => g.merchant);
    if (ask.length && available) {
      try {
        const r = await aiProviders.runStripped({ system: merchantSuggest.SYSTEM, content: merchantSuggest.buildPrompt(ask, MERCHANT_CATEGORIES), maxTokens: 800 });
        if (r) {
          const found = merchantSuggest.validate(aiProviders.parseJSON(r.text), ask, MERCHANT_CATEGORIES);
          for (const [key, category] of found) {
            cached.set(key, { key, category, provider: r.provider });
            await AiMerchantCache.updateOne({ key }, { $set: { category, provider: r.provider } }, { upsert: true });
          }
        }
      } catch (e) { console.error('[ai/merchants]', e.message); } // no suggestions this time
    }
    const proposals = groups.filter((g) => cached.has(g.key)).map((g) => ({
      merchant: g.merchant, category: cached.get(g.key).category, count: g.count, txnIds: g.txnIds,
    }));
    res.json({ available, proposals });
  } catch (e) { console.error('[ai/merchants/suggest]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/ai/purpose/apply', auth, async (req, res) => {
  try {
    if (!hasFeature(req.user, 'ai-purpose')) return res.status(402).json(upgradeRequired('ai-purpose'));
    const txnIds = Array.isArray(req.body?.txnIds) ? req.body.txnIds.filter((x) => mongoose.isValidObjectId(x)) : [];
    const category = (req.body?.category || '').toString().trim();
    // Transfer purposes and merchant spending categories (both come from Smart Categorise).
    const allowed = new Set([...purposeInf.PURPOSES.map((p) => p.category).filter(Boolean), ...GLOBAL_ELIGIBLE_CATEGORIES]);
    if (!txnIds.length || !allowed.has(category)) return res.status(400).json({ message: 'Nothing to apply.' });

    const result = await Transaction.updateMany(
      { _id: { $in: txnIds }, userId: req.user._id }, { $set: { category } });
    // Learn description -> category from the affected rows so it sticks next time.
    const affected = await Transaction.find({ _id: { $in: txnIds }, userId: req.user._id }).select('description category').lean();
    try { await learnCategories(req.user._id, affected); } catch { /* non-fatal */ }
    res.json({ ok: true, updated: result.modifiedCount ?? result.nModified ?? 0 });
  } catch (e) { console.error('[ai/purpose/apply]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// --------------------------
// Reminders - "needs your attention" items computed from the user's own data.
// Feeds the mobile Home attention card and mirrors actionable items into the
// notification bell (deduped per period, same idempotent pattern as budget
// alerts). Read-only from the client's perspective; nothing here moves money.
// --------------------------
app.get('/api/reminders', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const today = new Date(); today.setHours(0, 0, 0, 0);

    const [bills, subs, lastImport, everImported, lastTxn] = await Promise.all([
      RecurringBill.find({ userId, status: 'active' }).lean(),
      Subscription.find({ userId, status: 'active' }).lean(),
      Transaction.findOne({ userId, source: 'import' }).sort({ importedAt: -1 }).lean(),
      Transaction.exists({ userId, source: 'import' }),
      Transaction.findOne({ userId }).sort({ createdAt: -1 }).lean(),
    ]);

    const reminders = [];

    // 1) Overdue payments (bills + subscriptions past their due date).
    const overdue = bills.filter((b) => b.nextDue && new Date(b.nextDue) < today).length
      + subs.filter((s) => s.nextPayment && new Date(s.nextPayment) < today).length;
    if (overdue > 0) {
      reminders.push({
        id: 'overdue', type: 'payment', severity: 'high', icon: 'alert-circle',
        title: `${overdue} payment${overdue > 1 ? 's' : ''} overdue`,
        message: 'Some bills or subscriptions are past their due date.',
        action: { label: 'Review bills', route: '/bills' },
      });
    }

    // 2) New-month statement upload - only nag users who have imported before.
    if (everImported) {
      const lastDate = lastImport?.importedAt ? new Date(lastImport.importedAt) : null;
      const daysSince = lastDate ? Math.floor((today - lastDate) / 86400000) : 999;
      if (daysSince >= 30) {
        const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const monthName = prev.toLocaleString('en-US', { month: 'long' });
        reminders.push({
          id: 'statement', type: 'statement', severity: 'medium', icon: 'cloud-upload',
          title: `Upload your ${monthName} statement`,
          message: 'Import last month’s bank statement to keep your insights current.',
          action: { label: 'Import statement', route: '/import-statement' },
        });
      }
    }

    // 2b) Quick-log nudge - nothing added in a while. Points at the fast SMS/email
    // paste import (not just the monthly statement upload). Suppressed when the
    // monthly statement nudge is already showing so we don't double-nag.
    const hasStatementNudge = reminders.some((r) => r.id === 'statement');
    if (!hasStatementNudge && lastTxn?.createdAt) {
      const daysQuiet = Math.floor((today - new Date(lastTxn.createdAt)) / 86400000);
      if (daysQuiet >= 14) {
        reminders.push({
          id: 'log-txns', type: 'import', severity: 'medium', icon: 'chatbox-ellipses',
          title: 'Add your recent transactions',
          message: 'Paste your latest bank SMS or email alerts to keep your spending up to date.',
          action: { label: 'Import alerts', route: '/sms-import' },
        });
      }
    }

    // 3) Action Center: things we need the user to decide.
    try {
      const pending = (await actionCenterItemsCached(userId)).length;
      if (pending > 0) {
        reminders.push({
          id: 'actions', type: 'review', severity: 'medium', icon: 'list',
          title: `${pending} thing${pending === 1 ? '' : 's'} to review`,
          message: 'Transactions we weren’t sure about, possible duplicates and unclear names.',
          action: { label: 'Open Action Center', route: '/actions' },
        });
      }
    } catch (e) { console.error('[reminders/actions]', e.message); }

    // 4) Profile completion.
    if (!req.user.monthlyIncome) {
      reminders.push({
        id: 'profile', type: 'profile', severity: 'low', icon: 'person-circle',
        title: 'Finish setting up',
        message: 'Add your monthly income to unlock better forecasts.',
        action: { label: 'Update profile', route: '/settings' },
      });
    }

    // Mirror the important ones into the notification bell, deduped per period
    // (once a month for the statement nudge, once a day for the rest).
    for (const r of reminders) {
      if (r.severity === 'low') continue;
      const period = r.id === 'statement' ? monthKey(today)
        : r.id === 'log-txns' ? `w${Math.floor(today.getTime() / 604800000)}`
        : dayString(today);
      const dedupeKey = `reminder:${r.id}:${period}`;
      // Tapping the bell item should go to the reminder's real destination, not the
      // dedup string. Match legacy rows (link === dedupeKey) too so we don't double-post.
      const navLink = r.action?.route || '/';
      Notification.findOne({ userId, $or: [{ dedupeKey }, { link: dedupeKey }] })
        .then((exists) => { if (!exists) createNotification(userId, { type: 'info', title: r.title, message: r.message, link: navLink, dedupeKey }); })
        .catch(() => {});
    }

    res.json({ reminders });
  } catch (e) {
    console.error('[reminders]', e.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// 404 handler
// (404 catch-all moved below, after the categorizer routes, so it doesn't shadow them.)

// Re-run the categorizer (your own learned rules → shared consensus) over rows
// still sitting in 'Other', so existing transactions benefit as the shared model
// grows. Free - no external calls.
app.post('/api/transactions/recategorize', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const others = await Transaction.find({ userId: uid, category: { $in: ['Other', 'Other Income'] } })
      .select('_id description category type amount').lean();
    if (!others.length) return res.json({ updated: 0, remaining: 0 });
    const mapped = await applyCategorise(req.user, others);
    const isOther = (c) => !c || c === 'Other' || c === 'Other Income';
    const ops = [];
    for (const m of mapped) {
      if (!isOther(m.category)) {
        ops.push({ updateOne: { filter: { _id: m._id, userId: uid }, update: { $set: { category: m.category, categorySource: m.categorySource } } } });
      }
    }
    if (ops.length) await Transaction.bulkWrite(ops, { ordered: false });
    res.json({ updated: ops.length, remaining: others.length - ops.length });
  } catch (e) { console.error('[recategorize]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// List the medium-confidence (55-79) transfer pairs that need the user to confirm
// ("Was this a transfer to your own account?"). Same detection as reconcileTransfers
// but returns the `ask` pairs shaped for the confirm card instead of just a count.
app.get('/api/transactions/pending-transfers', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const [txns, user, routes] = await Promise.all([
      Transaction.find({ userId: uid, type: { $in: ['income', 'expense'] } })
        .select('type amount date bank description reference').lean(),
      User.findById(uid).select('name').lean(),
      TransferRoute.find({ userId: uid }).select('routeKey').lean(),
    ]);
    if (txns.length < 2) return res.json({ pairs: [] });
    const routeKeys = new Set(routes.map((r) => r.routeKey));
    const { ask } = detectTransfers(txns, { userName: user?.name || '', routeKeys });
    const side = (t) => ({
      id: String(t._id), amount: Math.abs(t.amount), date: t.date,
      bank: t.bank || '', description: t.description || '',
    });
    const pairs = ask.map((p) => ({
      debit: side(p.debit), credit: side(p.credit),
      score: p.score, fee: p.fee || 0,
    }));
    res.json({ pairs });
  } catch (e) { console.error('[pending-transfers]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Confirm a self-transfer route ("Yes, that was my own account") + optionally
// reclassify a specific pending pair. Remembers the route so future matches on the
// same two banks auto-classify.
app.post('/api/transactions/confirm-transfer', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const { debitId, creditId } = req.body || {};
    if (!debitId || !creditId) return res.status(400).json({ message: 'debitId and creditId are required' });
    const [d, c] = await Promise.all([
      Transaction.findOne({ _id: debitId, userId: uid }),
      Transaction.findOne({ _id: creditId, userId: uid }),
    ]);
    if (!d || !c) return res.status(404).json({ message: 'Transaction not found' });
    const pairId = new mongoose.Types.ObjectId().toString();
    d.type = 'internal_transfer'; d.transferPairId = pairId;
    c.type = 'internal_transfer'; c.transferPairId = pairId;
    await Promise.all([d.save(), c.save()]);
    const fee = Math.max(0, Math.abs(d.amount) - Math.abs(c.amount));
    if (fee > 0) {
      await new Transaction({ userId: uid, date: d.date, amount: -Math.abs(fee), description: 'Transfer fee', category: 'Bank Charges', type: 'expense', source: 'import', bank: d.bank || '', transferPairId: pairId }).save();
    }
    // Remember this route so future matches on these two banks auto-classify.
    try { await TransferRoute.updateOne({ userId: uid, routeKey: routeKey(d.bank, c.bank) }, { $setOnInsert: { userId: uid, routeKey: routeKey(d.bank, c.bank) } }, { upsert: true }); } catch { /* dup ok */ }
    res.json({ ok: true, transferPairId: pairId, fee });
  } catch (e) { console.error('[confirm-transfer]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Manually mark ONE transaction as a transfer between the user's own accounts
// ("Move between my accounts"): excludes it from spending/income math. This is the
// reliable fallback for self-transfers auto-detection misses: a cross-bank move where
// only one side was imported, or a pair that scored too low (e.g. done across days
// with no bank name in the narration). We still TRY to pair the opposite side when
// it's present, so both sides drop out together; otherwise the single row is excluded
// on its own. The amount sign is preserved so "Undo" can restore the direction.
app.post('/api/transactions/:id/mark-transfer', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const txn = await Transaction.findOne({ _id: req.params.id, userId: uid });
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    if (txn.type === 'internal_transfer') return res.json({ ok: true, already: true, paired: !!txn.transferPairId });

    const isDebit = txn.type === 'expense' || txn.amount < 0;
    const wantType = isDebit ? 'income' : 'expense';
    const winMs = 72 * 3600000;
    const from = new Date(new Date(txn.date).getTime() - winMs);
    const to = new Date(new Date(txn.date).getTime() + winMs);
    // Candidate opposite sides not already tied to a transfer.
    const cands = await Transaction.find({
      userId: uid, type: wantType,
      date: { $gte: from, $lte: to },
      $or: [{ transferPairId: { $exists: false } }, { transferPairId: '' }, { transferPairId: null }],
    }).select('type amount date bank description').lean();

    const user = await User.findById(uid).select('name').lean();
    const self = { type: txn.type === 'expense' ? 'expense' : (txn.amount < 0 ? 'expense' : 'income'), amount: txn.amount, date: txn.date, bank: txn.bank, description: txn.description };
    // Score each candidate as a (debit, credit) pair and keep the best plausible one.
    let best = null, bestScore = 0;
    for (const c of cands) {
      if (String(c._id) === String(txn._id)) continue;
      const debit = isDebit ? self : c;
      const credit = isDebit ? c : self;
      const s = scorePair(debit, credit, { userName: user?.name || '' });
      if (s > bestScore) { bestScore = s; best = c; }
    }

    const pairId = new mongoose.Types.ObjectId().toString();
    txn.type = 'internal_transfer'; txn.transferPairId = pairId; // sign preserved
    await txn.save();

    let paired = false, fee = 0;
    if (best && bestScore >= 40) { // amount matches at least (scorePair floors amount at 30/40)
      await Transaction.updateOne({ _id: best._id, userId: uid }, { $set: { type: 'internal_transfer', transferPairId: pairId } });
      paired = true;
      const da = isDebit ? Math.abs(txn.amount) : Math.abs(best.amount);
      const ca = isDebit ? Math.abs(best.amount) : Math.abs(txn.amount);
      fee = Math.max(0, da - ca);
      if (fee > 0) {
        const feeBank = isDebit ? (txn.bank || '') : (best.bank || '');
        await new Transaction({ userId: uid, date: txn.date, amount: -Math.abs(fee), description: 'Transfer fee', category: 'Bank Charges', type: 'expense', source: 'import', bank: feeBank, transferPairId: pairId }).save();
      }
      try {
        const rk = routeKey(isDebit ? txn.bank : best.bank, isDebit ? best.bank : txn.bank);
        await TransferRoute.updateOne({ userId: uid, routeKey: rk }, { $setOnInsert: { userId: uid, routeKey: rk } }, { upsert: true });
      } catch { /* dup ok */ }
    }
    res.json({ ok: true, paired, fee, transferPairId: pairId });
  } catch (e) { console.error('[mark-transfer]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Undo a manual/auto transfer classification for a single transaction. Restores the
// whole pair (and drops any generated fee row) when it was paired; otherwise just the
// one row, recovering its direction from the preserved amount sign.
app.post('/api/transactions/:id/unmark-transfer', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const txn = await Transaction.findOne({ _id: req.params.id, userId: uid });
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    const restore = async (r) => { r.type = r.amount >= 0 ? 'income' : 'expense'; r.transferPairId = ''; await r.save(); };
    if (txn.transferPairId) {
      const rows = await Transaction.find({ userId: uid, transferPairId: txn.transferPairId });
      for (const r of rows) {
        if (r.description === 'Transfer fee' && r.category === 'Bank Charges') { await r.deleteOne(); continue; }
        await restore(r);
      }
      return res.json({ ok: true, restored: rows.length });
    }
    await restore(txn);
    res.json({ ok: true, restored: 1 });
  } catch (e) { console.error('[unmark-transfer]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// ── Round 6, Block 2b: linking, provenance and undo (brief 3.4 to 3.6) ─────────
//
// Linking ties two transactions together without pretending they are one record:
// a move between the user's own accounts, a reversal, a refund, the bank charge on
// a transfer, or the cash spending broken out of a withdrawal. Every link stores
// who made it and which rule, and every link and every merge can be undone from
// Transaction detail, with the undo written back as a correction so the
// categoriser and the global consensus layer learn from it.

// Both sides of one link share a groupId, so undoing it from either side finds the
// other without a scan.
function linkSides(groupId, kind, a, b, meta) {
  const m = meta || {};
  const base = {
    kind, groupId, createdBy: m.createdBy || 'rule', rule: m.rule || '',
    reason: m.reason || '', label: m.label || '', createdAt: new Date(),
  };
  return {
    onFrom: Object.assign({}, base, { otherId: String(b), side: 'from' }),
    onTo: Object.assign({}, base, { otherId: String(a), side: 'to' }),
  };
}

// Write one detected link onto both of its transactions, and apply the effect the
// link forces (an own move leaves the totals, a reversal cancels, and so on).
// Idempotent: a link already recorded between the same pair and kind is left alone.
async function applyLink(userId, l) {
  const [from, to] = await Promise.all([
    Transaction.findOne({ _id: l.fromId, userId }),
    Transaction.findOne({ _id: l.toId, userId }),
  ]);
  if (!from || !to) return null;
  const already = (from.links || []).some((x) => x.kind === l.kind && String(x.otherId) === String(to._id));
  if (already) return null;

  const groupId = new mongoose.Types.ObjectId().toString();
  const { onFrom, onTo } = linkSides(groupId, l.kind, from._id, to._id, l);
  from.links.push(onFrom);
  to.links.push(onTo);

  const fromEffect = effectOfLink(l.kind, 'from');
  const toEffect = effectOfLink(l.kind, 'to');
  if (fromEffect) Object.assign(from, fromEffect.type ? { type: fromEffect.type } : {}, fromEffect.category ? { category: fromEffect.category } : {});
  if (toEffect) Object.assign(to, toEffect.type ? { type: toEffect.type } : {}, toEffect.category ? { category: toEffect.category } : {});

  // Keep the single-purpose fields the existing views already read, so nothing
  // downstream has to change for a link to show up where it always has.
  if (l.kind === 'ownMove') { from.transferPairId = groupId; to.transferPairId = groupId; }
  if (l.kind === 'reversal') { from.reversalPairId = String(to._id); to.reversalPairId = String(from._id); }
  if (l.kind === 'fee') from.feeFor = String(to._id);
  if (l.kind === 'cash') { from.cashParentId = String(to._id); to.cashAllocated = true; }

  await Promise.all([from.save(), to.save()]);
  return { groupId, kind: l.kind, fromId: String(from._id), toId: String(to._id), rule: l.rule, createdBy: onFrom.createdBy };
}

// Run every linking rule over a window of the user's transactions and save what the
// rules are sure about. The `ask` pairs are returned, not applied: a pair the rules
// cannot vouch for is a question for the Action Center, never a silent decision.
async function detectAndApplyLinks(userId, opts) {
  const o = opts || {};
  const since = o.since || new Date(Date.now() - 120 * 86400000);   // a refund reaches back 90 days
  const [rows, user, routes] = await Promise.all([
    Transaction.find({ userId, type: { $nin: ['ignored', 'split', 'friend_share'] }, splitParentId: { $in: ['', null] }, date: { $gte: since } })
      .select('type amount date bank bankCode accountMask description category reference cashParentId cashAllocated links')
      .lean(),
    User.findById(userId).select('name').lean(),
    TransferRoute.find({ userId }).select('routeKey').lean(),
  ]);
  if (rows.length < 2) return { applied: [], ask: [] };
  const { links, ask } = detectLinks(rows, {
    userName: (user && user.name) || '',
    routeKeys: new Set(routes.map((r) => r.routeKey)),
    feeTable: feeTableFromEnv(process.env),
  });
  const applied = [];
  for (const l of links) {
    try { const r = await applyLink(userId, l); if (r) applied.push(r); }
    catch (e) { console.error('[link-apply]', l.kind, e.message); }
  }
  return { applied, ask };
}

// Everything Transaction detail needs to explain itself: where this came from, what
// was decided for the user and by which rule, and what they can undo.
app.get('/api/transactions/:id/provenance', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const txn = await Transaction.findOne({ _id: req.params.id, userId: uid })
      .select('description category type amount date bank bankCode links mergedFrom source channel feeFor cashParentId notOnStatement addedFromStatement')
      .lean();
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });

    const links = (txn.links || []).map((l) => ({
      id: String(l._id), kind: l.kind, otherId: l.otherId, side: l.side,
      fromId: l.side === 'from' ? String(txn._id) : l.otherId,
      toId: l.side === 'from' ? l.otherId : String(txn._id),
      createdBy: l.createdBy, rule: l.rule, reason: l.reason, label: l.label, createdAt: l.createdAt,
    }));
    const sources = (txn.mergedFrom || []).map((s) => ({
      id: String(s._id), source: s.source, amountKobo: s.amountKobo, direction: s.direction,
      eventTime: s.eventTime, counterpartyRaw: s.counterpartyRaw, reference: s.reference,
      step: s.step, rule: s.rule, createdBy: s.createdBy, addedAt: s.addedAt,
      bank: txn.bank || '', bankCode: txn.bankCode || '',
    }));
    // A row saved before the observation ledger existed still has one honest source:
    // the channel it arrived on. Showing that is better than showing nothing.
    if (!sources.length) {
      sources.push({
        id: '', source: statementRecon.observationSourceOf(txn), amountKobo: Math.round(Math.abs(txn.amount) * 100),
        direction: txn.amount >= 0 ? 'credit' : 'debit', eventTime: txn.date,
        counterpartyRaw: txn.description || '', reference: '', step: null, rule: '',
        createdBy: 'rule', addedAt: txn.date, inferred: true,
      });
    }

    // The other side of every link, so detail can name it rather than show an id.
    const otherIds = [...new Set(links.map((l) => l.otherId).filter(Boolean))];
    const others = otherIds.length
      ? await Transaction.find({ _id: { $in: otherIds }, userId: uid })
        .select('description amount date bank type category').lean()
      : [];
    const otherById = new Map(others.map((o) => [String(o._id), o]));

    // The charges hanging off this one, and the line the brief fixes for them.
    const feeRows = await Transaction.find({ userId: uid, feeFor: String(txn._id) })
      .select('amount description date').lean();
    const charges = feeSummary(txn, feeRows);

    res.json({
      lines: provenanceLines({ sources, links }),
      sources,
      links: links.map((l) => Object.assign({}, l, {
        other: (() => {
          const o = otherById.get(String(l.otherId));
          if (!o) return null;
          return { id: String(o._id), description: o.description || '', amount: Math.abs(o.amount), date: o.date, bank: o.bank || '', type: o.type };
        })(),
        copy: LINK_COPY[l.kind] || null,
      })),
      undo: undoOptions({ txn, links, sources }),
      charges,
      feeRows: feeRows.map((f) => ({ id: String(f._id), amount: Math.abs(f.amount), description: f.description || '', date: f.date })),
      notOnStatement: !!txn.notOnStatement,
      addedFromStatement: !!txn.addedFromStatement,
    });
  } catch (e) { console.error('[provenance]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Link this transaction to another by hand: the user answering a question the rules
// could not. Recorded as createdBy 'user', so detail says so and never claims a rule
// decided it.
app.post('/api/transactions/:id/link', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const { otherId, kind } = req.body || {};
    if (!otherId || !kind) return res.status(400).json({ message: 'otherId and kind are required' });
    if (LINK_KINDS.indexOf(kind) === -1) return res.status(400).json({ message: 'Unknown link type' });
    if (String(otherId) === String(req.params.id)) return res.status(400).json({ message: 'A transaction cannot link to itself' });
    const [a, b] = await Promise.all([
      Transaction.findOne({ _id: req.params.id, userId: uid }).select('_id type amount bank').lean(),
      Transaction.findOne({ _id: otherId, userId: uid }).select('_id type amount bank').lean(),
    ]);
    if (!a || !b) return res.status(404).json({ message: 'Transaction not found' });
    // Orientation matters: a fee, a refund, a reversal and a cash spend all point at
    // their parent, and an own move points from the debit at the credit.
    let from = a, to = b;
    if (kind === 'ownMove') {
      const aDebit = a.type === 'expense' || a.amount < 0;
      if (!aDebit) { from = b; to = a; }
    } else if (kind === 'fee' || kind === 'cash') {
      if (Math.abs(a.amount) > Math.abs(b.amount)) { from = b; to = a; }
    } else if (kind === 'reversal' || kind === 'refund') {
      const aCredit = a.type === 'income' || a.amount >= 0;
      if (!aCredit) { from = b; to = a; }
    }
    const applied = await applyLink(uid, {
      kind, fromId: String(from._id), toId: String(to._id),
      createdBy: 'user', rule: kind + '_confirmed_by_user',
      reason: 'you told us these belong together',
      label: kind === 'ownMove' ? moveLabel(to, from) : '',
    });
    if (!applied) return res.json({ ok: true, already: true });
    // Confirming an own move teaches the route, so the next one needs no question.
    if (kind === 'ownMove') {
      try {
        const rk = routeKeyOf(from.bank, to.bank);
        await TransferRoute.updateOne({ userId: uid, routeKey: rk }, { $setOnInsert: { userId: uid, routeKey: rk } }, { upsert: true });
      } catch { /* a duplicate route is fine */ }
    }
    logCorrection(uid, correctionKindFor(kind), {
      description: (await Transaction.findById(from._id).select('description').lean() || {}).description || '',
      from: 'unlinked', to: kind, madeBy: 'user', undoOf: '',
    });
    res.json({ ok: true, link: applied });
  } catch (e) { console.error('[link]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Undo a link from either side (brief 3.6). "Not a move between my accounts"
// restores both rows to the direction their amounts always carried; every kind has
// its own restore, and every undo writes a correction.
app.post('/api/transactions/:id/unlink', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const txn = await Transaction.findOne({ _id: req.params.id, userId: uid });
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    const { linkId, kind } = req.body || {};
    const stored = (txn.links || []).find((l) => (linkId ? String(l._id) === String(linkId) : l.kind === kind));
    if (!stored) return res.status(404).json({ message: 'That link is no longer here' });

    const other = stored.otherId
      ? await Transaction.findOne({ _id: stored.otherId, userId: uid })
      : null;
    const link = {
      kind: stored.kind, createdBy: stored.createdBy, rule: stored.rule,
      fromId: stored.side === 'from' ? String(txn._id) : String(stored.otherId),
      toId: stored.side === 'from' ? String(stored.otherId) : String(txn._id),
    };
    // A fee row this app generated for a transfer pair only ever existed because of
    // the link, so it goes with it rather than becoming a charge from nowhere.
    const generated = link.kind === 'ownMove' && stored.groupId
      ? await Transaction.find({ userId: uid, transferPairId: stored.groupId, description: 'Transfer fee', category: 'Bank Charges' }).lean()
      : [];
    const plan = planUnlink({ txn, other, link, generated });

    const byId = new Map();
    byId.set(String(txn._id), txn);
    if (other) byId.set(String(other._id), other);
    for (const u of plan.updates) {
      const doc = byId.get(String(u.id));
      if (!doc) continue;
      if (u.set) Object.assign(doc, u.set);
      if (u.unset) for (const k of Object.keys(u.unset)) doc[k] = u.unset[k];
      if (u.unsetLink) {
        doc.links = (doc.links || []).filter((l) => !(l.groupId && stored.groupId
          ? String(l.groupId) === String(stored.groupId)
          : l.kind === stored.kind && String(l.otherId) === String(l.side === 'from' ? link.toId : link.fromId)));
        if (link.kind === 'ownMove') doc.transferPairId = '';
        if (link.kind === 'reversal') doc.reversalPairId = '';
      }
      await doc.save();
    }
    for (const delId of plan.deletes) {
      await Transaction.deleteOne({ _id: delId, userId: uid });
    }
    // The undo is the correction: the app had decided this, and the user says no.
    logCorrection(uid, plan.correction.kind, plan.correction);
    res.json({ ok: true, undone: link.kind, toast: plan.toast, restored: plan.updates.length, removed: plan.deletes.length });
  } catch (e) { console.error('[unlink]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// "Not the same": split a merge back into the records it was built from (brief 3.6).
// The transaction keeps one source; every other observation becomes its own
// transaction again, carrying what that source actually stated. Nothing is thrown
// away, which is the whole reason the observations are kept.
app.post('/api/transactions/:id/split-merge', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const txn = await Transaction.findOne({ _id: req.params.id, userId: uid });
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });
    const sources = (txn.mergedFrom || []).map((s) => ({
      id: String(s._id), source: s.source, amountKobo: s.amountKobo, direction: s.direction,
      eventTime: s.eventTime, counterpartyRaw: s.counterpartyRaw, reference: s.reference,
      rule: s.rule, step: s.step, createdBy: s.createdBy, addedAt: s.addedAt,
      bank: txn.bank, bankCode: txn.bankCode, accountMask: txn.accountMask,
    }));
    if (sources.length < 2) return res.status(400).json({ message: 'This transaction came from one source, so there is nothing to split.' });

    const plan = planSplit({ txn, sources, keep: (req.body || {}).keep });
    if (plan.noop) return res.json({ ok: true, already: true });

    const created = [];
    for (const r of plan.newRows) {
      const doc = new Transaction({
        userId: uid, date: r.date, description: r.description, amount: r.amount,
        category: r.category, type: r.type, source: r.source === 'statement' ? 'import' : r.source,
        channel: r.source, bank: r.bank, bankCode: r.bankCode, accountMask: r.accountMask,
        reference: r.reference || '',
        mergedFrom: [{
          source: r.source, amountKobo: Math.round(Math.abs(r.amount) * 100),
          direction: r.type === 'income' ? 'credit' : 'debit', eventTime: r.date,
          counterpartyRaw: r.description, reference: r.reference || '',
          step: null, rule: 'split_from_merge', createdBy: 'user', addedAt: new Date(),
        }],
      });
      await doc.save();
      created.push(String(doc._id));
    }
    // What is left keeps only the source the user kept.
    const keptId = plan.keepSource && plan.keepSource.id;
    txn.mergedFrom = (txn.mergedFrom || []).filter((s) => String(s._id) === String(keptId));
    await txn.save();

    logCorrection(uid, plan.correction.kind, plan.correction);
    res.json({ ok: true, split: created.length, created, toast: plan.toast });
  } catch (e) { console.error('[split-merge]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Run the linking rules now and report what they found. Used after an import and by
// the Action Center, which shows the `ask` pairs as questions.
app.post('/api/transactions/relink', auth, async (req, res) => {
  try {
    const r = await detectAndApplyLinks(req.user._id, {});
    res.json({ linked: r.applied.length, applied: r.applied, ask: r.ask });
  } catch (e) { console.error('[relink]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// ── Cash tracking (spec C4) ─────────────────────────────────────────────────────
// Cash withdrawals are excluded from spending (the money left the bank but we don't
// know where it went). This lets the user break a withdrawal down into what the cash
// was actually spent on, turning the biggest blind spot in Nigerian finance into real,
// categorised spending: without double-counting (the withdrawal stays excluded).
app.get('/api/cash/pending', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const rows = await Transaction.find({ userId: uid, type: 'cash_withdrawal', cashAllocated: { $ne: true } })
      .select('amount date description bank').sort({ date: -1 }).limit(50).lean();
    res.json(rows.map((r) => ({ ...r, amount: Math.abs(r.amount) })));
  } catch (e) { console.error('[cash/pending]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/transactions/:id/allocate-cash', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const txn = await Transaction.findOne({ _id: req.params.id, userId: uid });
    if (!txn) return res.status(404).json({ message: 'Not found' });
    if (txn.type !== 'cash_withdrawal') return res.status(400).json({ message: 'Not a cash withdrawal' });
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const clean = items
      .map((i) => ({ category: (i.category || 'Other').toString().trim(), amount: Math.abs(Number(i.amount)) || 0, description: (i.description || '').toString().trim() }))
      .filter((i) => i.amount > 0);
    if (!clean.length) return res.status(400).json({ message: 'Add at least one cash expense.' });
    const total = clean.reduce((s, i) => s + i.amount, 0);
    const cashAmount = Math.abs(txn.amount);
    if (total > cashAmount + 0.5) return res.status(400).json({ message: `That's more than the ₦${cashAmount.toLocaleString()} you withdrew.` });

    const docs = clean.map((i) => new Transaction({
      userId: uid, date: txn.date, description: i.description || `Cash · ${i.category}`,
      amount: -i.amount, category: i.category, type: 'expense',
      source: 'manual', bank: txn.bank || '', cashParentId: String(txn._id),
    }));
    const inserted = await Transaction.insertMany(docs, { ordered: false });
    txn.cashAllocated = true;
    await txn.save();
    await learnCategories(uid, clean); // teach description→category from the allocation
    res.json({ ok: true, created: inserted.length, allocated: total, remaining: Math.round((cashAmount - total) * 100) / 100 });
  } catch (e) { console.error('[allocate-cash]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// "Don't track this one": mark a withdrawal handled so it stops prompting, without
// creating any spending rows.
app.post('/api/transactions/:id/skip-cash', auth, async (req, res) => {
  try {
    const txn = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!txn) return res.status(404).json({ message: 'Not found' });
    txn.cashAllocated = true;
    await txn.save();
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

// Reclassify existing income/expense rows into their non-discretionary KIND
// (cash-out / loan / repayment / reversal / failed) so historical numbers get the
// same exclusions new imports do. Safe to re-run; only moves rows OUT of the
// income/expense buckets, never back in.
app.post('/api/transactions/reclassify-kinds', auth, async (req, res) => {
  try {
    const uid = req.user._id;
    const txns = await Transaction.find({ userId: uid, type: { $in: ['income', 'expense'] } })
      .select('type description category').lean();
    const ops = [];
    for (const t of txns) {
      const kind = classifyKind({ type: t.type, description: t.description, category: t.category });
      if (kind) ops.push({ updateOne: { filter: { _id: t._id, userId: uid }, update: { $set: { type: kind } } } });
    }
    if (ops.length) { try { await Transaction.bulkWrite(ops, { ordered: false }); } catch (e) { console.error('[reclassify-kinds]', e.message); } }

    // Pair each reversal with the original debit it cancels, so both net to zero.
    const [reversals, debits] = await Promise.all([
      Transaction.find({ userId: uid, type: 'reversal' }).select('amount date bank').lean(),
      Transaction.find({ userId: uid, type: 'expense' }).select('amount date bank').lean(),
    ]);
    const pairs = pairReversals(reversals, debits);
    if (pairs.length) {
      const revOps = pairs.map((p) => ({ updateOne: {
        filter: { _id: p.debitId, userId: uid },
        update: { $set: { type: 'reversal', reversalPairId: p.reversalId } },
      } }));
      try { await Transaction.bulkWrite(revOps, { ordered: false }); } catch (e) { console.error('[reclassify-reversals]', e.message); }
    }
    res.json({ reclassified: ops.length, reversalsPaired: pairs.length });
  } catch (e) { console.error('[reclassify-kinds]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Verified income & financial report (spec C6). Aggregates the user's own data into
// a professional summary for visa / rent / loan / japa applications. `?format=html`
// returns a printable document (the mobile app prints it to PDF; web prints it
// directly); otherwise JSON for an in-app preview. `months` = 1..24 (default 6).
app.get('/api/reports/income-summary', auth, async (req, res) => {
  try {
    const months = Math.max(1, Math.min(24, parseInt(req.query.months, 10) || 6));
    const [txns, user] = await Promise.all([
      Transaction.find({ userId: req.user._id }).select('type amount date description category internal').lean(),
      User.findById(req.user._id).select('name').lean(),
    ]);
    const summary = buildIncomeSummary(txns, {
      months,
      userName: user?.name || '',
    });
    if ((req.query.format || '').toLowerCase() === 'html') {
      // The shareable document is the paid deliverable (C6). The JSON preview above
      // is free, so free users still see the value before the paywall.
      if (!hasFeature(req.user, 'report')) return res.status(402).json(upgradeRequired('report'));
      res.set('Content-Type', 'text/html; charset=utf-8');
      return res.send(renderIncomeReportHTML(summary, { brand: 'Automonie' }));
    }
    return res.json({ ...summary, isPro: hasFeature(req.user, 'report') });
  } catch (e) { console.error('[income-summary]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Record a daily check-in and return the current streak. Server-side so the
// streak survives a reinstall / new device. Accepts optional `days` (local
// history) to merge, so a first sync after reinstall restores the run.
// Clarity streak with forgiveness (Gen-Z spec): consecutive check-in days ending
// today, but a single missed day is bridged by a free "freeze": at most one per
// calendar month. Today itself is never frozen (no live streak until you check in).
// Returns { streak, frozen: [YYYY-MM-DD bridged] }. Pure + deterministic from the
// day set, so client and server agree.
function streakWithFreeze(days, today = new Date()) {
  const set = new Set(days);
  const todayKey = dayString(today);
  const usedMonths = new Set();
  const confirmed = [];   // freezes that actually bridged to an earlier check-in
  let pending = [];       // freezes not yet known to bridge anything
  let streak = 0;
  const d = new Date(today);
  for (let i = 0; i < 800; i++) {
    const key = dayString(d);
    if (set.has(key)) {
      streak += 1;
      if (pending.length) { confirmed.push(...pending); pending = []; } // the gap(s) bridged to here
    } else if (key !== todayKey && !usedMonths.has(key.slice(0, 7))) {
      usedMonths.add(key.slice(0, 7)); pending.push(key);               // tentative bridge
    } else {
      break;
    }
    d.setDate(d.getDate() - 1);
  }
  // Trailing pending freezes (before the earliest check-in) bridged nothing: drop them.
  return { streak, frozen: confirmed };
}

app.post('/api/checkin', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('checkinDays');
    if (!user) return res.status(404).json({ message: 'Not found' });
    const set = new Set(user.checkinDays || []);
    set.add(dayString(new Date()));
    if (Array.isArray(req.body?.days)) {
      for (const d of req.body.days) if (/^\d{4}-\d{2}-\d{2}$/.test(d)) set.add(d);
    }
    user.checkinDays = [...set].sort().slice(-400);
    await user.save();
    // Only today counts for XP: the days a client sends in `days` are its own claim.
    await awardXp(req.user._id, 'checkin', xp.keys.checkin(metrics.lagosDay(new Date())));
    const { streak, frozen } = streakWithFreeze(user.checkinDays);
    const thisMonth = new Date().toISOString().slice(0, 7);
    res.json({ streak, days: user.checkinDays, frozen, freezeUsedThisMonth: frozen.some((d) => d.startsWith(thisMonth)) });
  } catch (e) { console.error('[checkin]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// One-time (superadmin): seed the shared consensus from every existing per-user
// correction, so the global pool starts warm instead of empty.
app.post('/api/admin/backfill-global-categories', auth, superAdminAuth, async (req, res) => {
  try {
    const all = await LearnedCategory.find({}).select('key category').lean();
    const tally = new Map(); // key -> Map(category -> votes)
    for (const r of all) {
      if (!globalEligible(r.category)) continue;
      if (!tally.has(r.key)) tally.set(r.key, new Map());
      const m = tally.get(r.key); m.set(r.category, (m.get(r.category) || 0) + 1);
    }
    const ops = [];
    for (const [key, m] of tally) {
      const counts = {}; let total = 0;
      for (const [cat, n] of m) { counts[catSlug(cat)] = n; total += n; }
      ops.push({ updateOne: { filter: { key }, update: { $set: { counts, total, updatedAt: new Date() } }, upsert: true } });
    }
    if (ops.length) await GlobalCategory.bulkWrite(ops, { ordered: false });
    res.json({ seededKeys: ops.length, fromCorrections: all.length });
  } catch (e) { console.error('[backfill-global]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// One-time (superadmin): re-run classification over rows already saved, so the
// transactions the old rules got wrong are corrected in place (round 6, B1 - card
// purchases such as apple.com/bill filed as "cash out, not counted as spending";
// phone check P1/finding 2, 8 Nov 2026 - a row whose own narration names the
// account holder on both sides of a transfer, saved before the parse-time P1 fix
// and never backfilled). lib/reclassify decides each row and refuses to touch a
// user's own category or a row they have confirmed. Answers with what WOULD
// change unless ?apply=1; the own-move count/sample is broken out separately so
// it can be read and decided on its own.
// Current XP, level and progress to the next, for the Profile bar and the Settings gate.
// An empty ledger answers 0 XP at Starter, never an error.
app.get('/api/xp', auth, async (req, res) => {
  try {
    const t = await xpTotals(req.user._id);
    res.json(xp.summary(t.total, t.today));
  } catch (e) { console.error('[xp]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Round 11 Part J: merchant logos. We resolve a merchant to a logo once, keep the image in
// our own database (a 128px webp is about 5 to 15 KB; thousands of merchants stay well
// inside one small collection) and serve it from this API. Clients ask us, never the
// provider. LOGO_DEV_SECRET_KEY switches the provider on; without it only the pinned
// override images in backend/data/logos/ are served and nothing leaves the server.
const merchantLogoSchema = new mongoose.Schema({
  _id: { type: String },            // the cache id from lib/logoService keyFor
  status: { type: String, enum: ['found', 'none', 'error'], required: true },
  contentType: String,
  data: Buffer,
  etag: String,
  domain: String,
  source: String,
  attempts: { type: Number, default: 0 },
  error: String,
  resolvedAt: Date,
  retryAt: Date,
}, { versionKey: false });
const MerchantLogo = mongoose.model('MerchantLogo', merchantLogoSchema);
const logoService = createLogoService({
  provider: createLogoDev({ secretKey: process.env.LOGO_DEV_SECRET_KEY || '' }),
  dailyCap: Number(process.env.LOGO_DAILY_CAP) || 300,
  store: {
    get: async (id) => MerchantLogo.findById(id).select('-data').lean().then((d) => d && { ...d, id: d._id }),
    getMany: async (ids) => {
      const rows = await MerchantLogo.find({ _id: { $in: ids } }).select('-data').lean();
      return Object.fromEntries(rows.map((d) => [d._id, d]));
    },
    getImage: async (id) => MerchantLogo.findById(id).lean(),
    put: async (d) => { const { id, ...rest } = d; await MerchantLogo.replaceOne({ _id: id }, rest, { upsert: true }); },
  },
});

// Signed in: the merchant names on screen -> { name: our logo url | null }. Answers from
// the cache at once; anything not cached yet is queued in the background and shows up on
// a later ask. Bank cards and people are not logo-resolved.
app.post('/api/logos/lookup', auth, async (req, res) => {
  try {
    const names = [...new Set((Array.isArray(req.body && req.body.names) ? req.body.names : [])
      .filter((n) => typeof n === 'string' && n.trim()).map((n) => n.trim().slice(0, 80)))].slice(0, 60);
    const base = (process.env.API_PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const logos = await logoService.lookup(names, (id, v) => `${base}/api/logos/${id}.img?v=${encodeURIComponent(v || '')}`);
    res.json({ logos });
  } catch (e) { console.error('[logos]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Public (an image tag cannot send a token): the stored logo bytes. A logo is a public
// brand image and the id names a brand, never a user, so nothing private is in this URL.
app.get('/api/logos/:id.img', async (req, res) => {
  try {
    const id = String(req.params.id || '').toLowerCase();
    if (!/^[a-z0-9-]{1,60}$/.test(id)) return res.status(404).end();
    const img = await logoService.image(id);
    if (!img) return res.status(404).end();
    res.set({
      'Content-Type': img.contentType,
      'Cache-Control': 'public, max-age=2592000, immutable', // ?v= changes when the logo does
      ETag: `"${img.etag}"`,
      'Cross-Origin-Resource-Policy': 'cross-origin', // the web app loads this from another origin
    });
    if (req.get('If-None-Match') === `"${img.etag}"`) return res.status(304).end();
    res.send(img.data);
  } catch (e) { console.error('[logos]', e.message); res.status(500).end(); }
});

// One-time (superadmin): give existing accounts the XP the server can PROVE from
// history: goals already hit, budgets already set, automatic tracking already on. Not
// the phone's "Sorted" counter (per device), and not check-in days (a client can send
// any). Backfill is limited (lib/xp BACKFILL_MAX), sits outside the daily cap, and uses
// the same ledger keys as live play, so nothing is paid twice and it is safe to run
// again. Answers with what WOULD be written unless ?apply=1, like reclassify-kinds.
app.post('/api/admin/xp-backfill', auth, superAdminAuth, async (req, res) => {
  try {
    const apply = req.query.apply === '1' || req.body?.apply === true;
    const [goals, budgets, trackers, have] = await Promise.all([
      Goal.find({}).select('userId current target').lean(),
      Budget.find({}).select('userId month category createdAt').lean(),
      User.find({ captureKeyHash: { $exists: true, $nin: [null, ''] } }).select('_id').lean(),
      XpEvent.find({}).select('userId key -_id').lean(),
    ]);
    const group = (rows) => { const m = new Map(); for (const r of rows) { const k = String(r.userId); if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return m; };
    const goalsBy = group(goals);
    const budgetsBy = group(budgets);
    const trackingSet = new Set(trackers.map((u) => String(u._id)));
    const haveSet = new Set(have.map((h) => `${h.userId}|${h.key}`));
    const ids = new Set([...goalsBy.keys(), ...budgetsBy.keys(), ...trackingSet]);
    const day = metrics.lagosDay(new Date());
    const docs = [];
    const perUser = new Map();
    for (const uid of ids) {
      const plan = xp.backfillPlan({ goals: goalsBy.get(uid) || [], budgets: budgetsBy.get(uid) || [], trackingOn: trackingSet.has(uid) });
      for (const e of plan) {
        if (haveSet.has(`${uid}|${e.key}`)) continue;
        docs.push({ userId: uid, key: e.key, action: e.action, xp: e.xp, day, source: 'backfill' });
        perUser.set(uid, (perUser.get(uid) || 0) + e.xp);
      }
    }
    const counts = {};
    for (const d of docs) counts[d.action] = (counts[d.action] || 0) + 1;
    // Where those accounts land, counting XP they already hold from live play.
    const existing = await XpEvent.aggregate([{ $group: { _id: '$userId', n: { $sum: '$xp' } } }]);
    const held = new Map(existing.map((r) => [String(r._id), r.n]));
    const landing = {};
    for (const [uid, add] of perUser) { const n = xp.levelFor((held.get(uid) || 0) + add).name; landing[n] = (landing[n] || 0) + 1; }
    let written = 0;
    if (apply && docs.length) {
      try { written = (await XpEvent.insertMany(docs, { ordered: false })).length; }
      catch (e) { if (!e.writeErrors) throw e; written = docs.length - e.writeErrors.length; }
    }
    res.json({ accounts: perUser.size, entries: docs.length, xp: docs.reduce((n, d) => n + d.xp, 0), counts, landing, applied: apply, written, sample: docs.slice(0, 10) });
  } catch (e) { console.error('[xp-backfill]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/admin/reclassify-kinds', auth, superAdminAuth, async (req, res) => {
  try {
    const apply = req.query.apply === '1' || req.body?.apply === true;
    const rows = await Transaction.find({ type: { $in: [...MACHINE_KINDS, 'expense', 'income', 'internal_transfer'] } })
      .select('userId type amount description category reviewedAt cashAllocated cashParentId source categorySource').lean();
    // Phone check P1/finding 2, 8 Nov 2026: the self-transfer case in reclassifyRow
    // needs the row's own account holder's name, which the row itself doesn't carry.
    // One batch lookup for every distinct userId among the scanned rows, not one
    // query per row.
    const userIds = [...new Set(rows.map((r) => String(r.userId)).filter(Boolean))];
    const users = await User.find({ _id: { $in: userIds } }).select('name').lean();
    const nameOf = new Map(users.map((u) => [String(u._id), u.name || '']));
    const ops = [];
    const sample = [];
    const ownMoveSample = [];
    let ownMoveChanged = 0;
    // Round 10, A3: counts per change, so the owner can read exactly what an apply would
    // do before approving it. Retired categories (Transfer, ATM/POS) are moved here too,
    // machine-set rows only (lib/reclassify.retireRow).
    const counts = {};
    for (const row of rows) {
      const userName = nameOf.get(String(row.userId)) || '';
      let set = reclassifyRow(row, { userName });
      const retired = retireRow({ ...row, ...(set || {}) });
      if (set && set.type && set.type !== row.type) { const k = `kind: ${row.type} -> ${set.type}`; counts[k] = (counts[k] || 0) + 1; }
      if (retired) { set = { ...(set || {}), ...retired.set }; counts[retired.change] = (counts[retired.change] || 0) + 1; }
      if (!set) continue;
      ops.push({ updateOne: { filter: { _id: row._id }, update: { $set: set } } });
      const entry = { description: (row.description || '').slice(0, 60), from: { type: row.type, category: row.category }, to: set };
      if (sample.length < 20) sample.push(entry);
      // Called out separately in the response: this is the one case the original
      // B1 backfill never covered (own-move detection from a row's own narration),
      // so the owner can see exactly what it would do before deciding to run it.
      if (set.type === 'internal_transfer') {
        ownMoveChanged += 1;
        if (ownMoveSample.length < 20) ownMoveSample.push(entry);
      }
    }
    if (apply && ops.length) await Transaction.bulkWrite(ops, { ordered: false });
    res.json({ scanned: rows.length, changed: ops.length, applied: apply, counts, sample, ownMoveChanged, ownMoveSample });
  } catch (e) { console.error('[reclassify-kinds]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Re-run the channel-bank migration on demand (it only relabels banks and sets
// channels; nothing is deleted). migrateChannelBanks is defined further down.
app.post('/api/admin/migrate/channel-banks', auth, superAdminAuth, async (req, res) => {
  try {
    await mongoose.connection.collection('migrations').deleteOne({ _id: 'channel-banks-2026-10' });
    await migrateChannelBanks();
    res.json(await mongoose.connection.collection('migrations').findOne({ _id: 'channel-banks-2026-10' }));
  } catch (e) { console.error('[migrate/channel-banks]', e.message); res.status(500).json({ message: 'Server error' }); }
});


// ── Learning: global rules queue, weekly report, parser coverage (Round 3, 3.2 and 3.3) ──
// A merchant -> category rule goes global only after GLOBAL_MIN_VOTES different users
// agree AND an admin approves it here. Until then it only helps the users who taught it.
const globalWinner = (d) => {
  let bestSlug = null, bestN = 0, total = 0;
  for (const [slug, n] of Object.entries(d.counts || {})) { if (n > 0) { total += n; if (n > bestN) { bestN = n; bestSlug = slug; } } }
  const category = bestSlug ? SLUG_TO_CAT.get(bestSlug) : null;
  return { category, votes: bestN, total, ready: !!category && bestN >= GLOBAL_MIN_VOTES && total > 0 && bestN / total >= GLOBAL_MIN_SHARE };
};

// One-time: rules that were already live under the old automatic threshold stay live
// (approved), so nobody's categories change overnight. New ones wait for review.
async function grandfatherGlobalRules() {
  const marks = mongoose.connection.collection('migrations');
  const ID = 'global-rules-review-2026-10';
  if (await marks.findOne({ _id: ID })) return;
  let kept = 0;
  for await (const d of GlobalCategory.find({ status: { $in: [null, 'pending'] } }).lean().cursor()) {
    let bestSlug = null, bestN = 0, total = 0;
    for (const [slug, n] of Object.entries(d.counts || {})) { if (n > 0) { total += n; if (n > bestN) { bestN = n; bestSlug = slug; } } }
    const cat = bestSlug ? SLUG_TO_CAT.get(bestSlug) : null;
    if (cat && bestN >= 4 && bestN / total >= GLOBAL_MIN_SHARE) {
      await GlobalCategory.updateOne({ _id: d._id }, { $set: { status: 'approved', approvedCategory: cat, reviewedBy: 'grandfathered', reviewedAt: new Date() } });
      kept++;
    }
  }
  await marks.insertOne({ _id: ID, at: new Date(), kept });
}
// One-off: amounts in pushes became ON by default. Everyone who never touched the switch (and so holds
// the old stored false) moves to on; anyone who chose is left alone. Safe to run on every start.
mongoose.connection.once('open', () => {
  User.updateMany({ showAmountsInNotifications: false, notifAmountsChosen: { $ne: true } }, { $set: { showAmountsInNotifications: true } })
    .then((r) => r.modifiedCount && console.log(`[migrate] amounts in pushes: ${r.modifiedCount} users moved to the new default`))
    .catch((e) => console.error('[migrate] amounts in pushes', e.message));
});
mongoose.connection.once('open', () => { grandfatherGlobalRules().catch((e) => console.error('[migrate] global rules', e.message)); });

async function pendingGlobalRules(limit = 100) {
  const docs = await GlobalCategory.find({ total: { $gte: GLOBAL_MIN_VOTES }, status: { $ne: 'rejected_all' } }).sort({ total: -1 }).limit(1000).lean();
  return docs.map((d) => ({ d, w: globalWinner(d) }))
    .filter(({ d, w }) => w.ready && !(d.status === 'approved' && d.approvedCategory === w.category) && !(d.status === 'rejected' && d.rejectedCategory === w.category))
    .slice(0, limit)
    .map(({ d, w }) => ({ key: d.key, category: w.category, users: w.votes, totalVotes: w.total, live: d.status === 'approved' ? d.approvedCategory : null, updatedAt: d.updatedAt }));
}

// The weekly learning report. Merchant keys are only shown when at least two different
// users have them, so a person's name in a transfer never appears here.
async function buildLearningReport(days = 7) {
  const since = new Date(Date.now() - days * 86400000);
  const others = await Transaction.find({ createdAt: { $gte: since }, type: 'expense', category: { $in: ['Other', '', null] } })
    .select('userId description').limit(5000).lean();
  const byKey = new Map();
  for (const t of others) {
    const k = deriveCategoryKey(t.description);
    if (!k) continue;
    const e = byKey.get(k) || { key: k, rows: 0, users: new Set() };
    e.rows++; e.users.add(String(t.userId)); byKey.set(k, e);
  }
  const uncategorised = [...byKey.values()].filter((e) => e.users.size >= 2)
    .sort((a, b) => b.users.size - a.users.size || b.rows - a.rows).slice(0, 15)
    .map((e) => ({ key: e.key, users: e.users.size, rows: e.rows }));

  const corr = await CorrectionEvent.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { kind: '$kind', from: '$from', to: '$to' }, n: { $sum: 1 }, users: { $addToSet: '$userId' } } },
    { $sort: { n: -1 } }, { $limit: 60 },
  ]);
  const byKind = {};
  for (const c of corr) byKind[c._id.kind] = (byKind[c._id.kind] || 0) + c.n;
  const topCorrections = corr.filter((c) => c._id.kind === 'category' || c._id.kind === 'direction')
    .slice(0, 15).map((c) => ({ kind: c._id.kind, from: c._id.from, to: c._id.to, times: c.n, users: c.users.length }));

  const parses = await ParseCorrection.aggregate([
    { $match: { createdAt: { $gte: since }, source: { $in: ['sms', 'email'] } } },
    { $group: { _id: { bank: '$bankCode', path: '$parserPath' }, n: { $sum: 1 } } },
  ]);
  const banks = new Map();
  for (const r of parses) {
    const b = banks.get(r._id.bank || 'unknown') || { bank: r._id.bank || 'unknown', total: 0, rules: 0 };
    b.total += r.n; if (r._id.path === 'deterministic') b.rules += r.n;
    banks.set(b.bank, b);
  }
  const ruleOnly = [...banks.values()].sort((a, b) => b.total - a.total).map((b) => ({ ...b, rate: b.total ? Math.round((b.rules / b.total) * 1000) / 10 : null }));
  const allParsed = ruleOnly.reduce((s, b) => s + b.total, 0), allRules = ruleOnly.reduce((s, b) => s + b.rules, 0);

  let corpus = null;
  try { const { coverage } = require('./scripts/parser-coverage'); corpus = coverage().rows; } catch (e) { console.error('[learning] corpus', e.message); }
  const [pendingRules, heldAlerts] = await Promise.all([pendingGlobalRules(50), PendingAlert.countDocuments({})]);
  return {
    days, since,
    uncategorised, topCorrections, corrections: byKind,
    ruleOnlyRate: allParsed ? Math.round((allRules / allParsed) * 1000) / 10 : null, ruleOnlyByBank: ruleOnly,
    corpus, pendingRules, heldAlerts,
  };
}

app.get('/api/admin/learning', auth, superAdminAuth, async (req, res) => {
  try { res.json(await buildLearningReport(Math.min(90, Math.max(1, Number(req.query.days) || 7)))); }
  catch (e) { console.error('[admin/learning]', e.message); res.status(500).json({ message: 'Server error' }); }
});

app.post('/api/admin/global-rules/:key/:decision', auth, superAdminAuth, async (req, res) => {
  try {
    const d = await GlobalCategory.findOne({ key: req.params.key });
    if (!d) return res.status(404).json({ message: 'Rule not found' });
    const w = globalWinner(d.toObject());
    if (req.params.decision === 'approve') {
      const category = GLOBAL_ELIGIBLE_CATEGORIES.has(req.body?.category) ? req.body.category : w.category;
      if (!category) return res.status(400).json({ message: 'No category to approve' });
      Object.assign(d, { status: 'approved', approvedCategory: category, reviewedBy: req.user.email, reviewedAt: new Date() });
    } else if (req.params.decision === 'reject') {
      Object.assign(d, { status: 'rejected', rejectedCategory: w.category || '', approvedCategory: '', reviewedBy: req.user.email, reviewedAt: new Date() });
    } else return res.status(400).json({ message: 'Approve or reject' });
    await d.save();
    res.json({ ok: true, key: d.key, status: d.status, category: d.approvedCategory || null });
  } catch (e) { console.error('[admin/global-rules]', e.message); res.status(500).json({ message: 'Server error' }); }
});

// Weekly report to the superadmins, Monday morning (Lagos), sent by the hourly cron.
async function maybeSendWeeklyReport(at = new Date()) {
  const lagos = new Date(at.getTime() + 3600000);
  if (lagos.getUTCDay() !== 1 || lagos.getUTCHours() < 8) return null;
  const week = `weekly-report-${lagos.toISOString().slice(0, 10)}`;
  const marks = mongoose.connection.collection('migrations');
  try { await marks.insertOne({ _id: week, at: new Date() }); } catch { return null; } // already sent this Monday
  if (!emailConfigured()) return null;
  const r = await buildLearningReport(7);
  const admins = await User.find({ role: 'superadmin' }).select('email').lean();
  const li = (rows, fmt) => (rows.length ? `<ul>${rows.map((x) => `<li>${fmt(x)}</li>`).join('')}</ul>` : '<p>None this week.</p>');
  const html = `<h2>Automonie learning report</h2>
    <p>Rule-only parse rate (SMS and email, last 7 days): <b>${r.ruleOnlyRate == null ? 'no data' : `${r.ruleOnlyRate}%`}</b>. Alerts waiting for users in the review stack: ${r.heldAlerts}.</p>
    <h3>Top uncategorised merchants</h3>${li(r.uncategorised, (x) => `${x.key}: ${x.rows} rows, ${x.users} users`)}
    <h3>Top corrections</h3>${li(r.topCorrections, (x) => `${x.kind}: ${x.from || '(none)'} to ${x.to} (${x.times} times, ${x.users} users)`)}
    <h3>Global rules waiting for review</h3>${li(r.pendingRules.slice(0, 15), (x) => `${x.key} to ${x.category} (${x.users} users)`)}
    <p>Review them in Admin, Learning.</p>`;
  for (const a of admins) await sendEmail({ to: a.email, subject: 'Automonie weekly learning report', text: html.replace(/<[^>]+>/g, ' '), html }).catch((e) => console.error('[weekly-report]', e.message));
  return { sent: admins.length };
}


// Admin setup checklist (Round 3, 6): which keys and settings are present on this
// server. Names and set/missing only; a value is never sent anywhere.
const SETUP_KEYS = [
  { group: 'Payments on the web', keys: [['PAYSTACK_SECRET_KEY', 'Plus checkout, webhook and bill payments']], note: 'Paystack needs only the secret key here; the web app redirects to Paystack, so no public key is used.' },
  { group: 'Google Play Billing', keys: [['GOOGLE_PLAY_SERVICE_ACCOUNT', 'checks every Play purchase with Google'], ['PLAY_RTDN_SECRET', 'Play renewal and cancel notifications'], ['PLAY_ACCOUNT_SECRET', 'ties purchases to accounts (falls back to JWT_SECRET)']] },
  { group: 'Email (Brevo)', keys: [['BREVO_API_KEY', 'all email'], ['BREVO_TEMPLATE_WAITLIST_WELCOME', 'waitlist welcome'], ['BREVO_TEMPLATE_NEWSLETTER_WELCOME', 'newsletter welcome'], ['BREVO_TEMPLATE_BIRTHDAY', 'birthday email (optional; a built-in one is used without it)'], ['WELCOME_HEADER_URL', 'header image in welcome emails']] },
  { group: 'Scheduled jobs', keys: [['CRON_SECRET', 'hourly /api/cron/nudges (header x-cron-secret): reminders, nudges, bill re-checks, weekly report']] },
  { group: 'AI, personal data (paid only)', keys: [['GEMINI_PAID_API_KEY', 'unknown alerts and statements, ask about my money; must be on a billing-enabled Google project']] },
  { group: 'AI, stripped shop names (free tiers)', keys: [['GEMINI_API_KEY', 'Gemini free'], ['XAI_API_KEY', 'Grok (xAI)'], ['CF_ACCOUNT_ID', 'Cloudflare Workers AI'], ['CF_AI_TOKEN', 'Cloudflare Workers AI'], ['OPENROUTER_API_KEY', 'OpenRouter free models'], ['NVIDIA_API_KEY', 'NVIDIA NIM']] },
  { group: 'Email forwarding (inbound)', keys: [['INBOUND_EMAIL_SECRET', 'webhook key the legacy (Postmark/SendGrid/Mailgun) provider sends'], ['INBOUND_CF_SECRET', 'shared secret the Cloudflare Email Worker sends'], ['INBOUND_EMAIL_DOMAIN', 'the forwarding domain'], ['INBOUND_EMAIL_LEGACY_DOMAINS', 'older forwarding domains still accepted during a move (comma-separated)']], note: 'The server only needs the webhook key(s); a Postmark server token is not used by the code.' },
  { group: 'Sign in with Google', keys: [['GOOGLE_CLIENT_IDS', 'web and Android client IDs (or GOOGLE_CLIENT_ID)']] },
  { group: 'Bank linking (Mono)', keys: [['MONO_SECRET_KEY', 'bank sync'], ['MONO_PUBLIC_KEY', 'bank sync'], ['MONO_WEBHOOK_SEC', 'bank sync webhook']] },
  { group: 'Airtime and bills (off by default)', keys: [['FEATURE_BILL_PAYMENTS', 'switch'], ['VTPASS_API_KEY', 'VTpass'], ['VTPASS_SECRET_KEY', 'VTpass'], ['VTPASS_PUBLIC_KEY', 'VTpass'], ['BILLS_CALLBACK_URL', 'where web users return after paying']] },
  { group: 'Push notifications', keys: [], note: 'Expo push needs no server key here. EAS build and project credentials live in your Expo account, not on Render.' },
];
app.get('/api/admin/setup-status', auth, superAdminAuth, (req, res) => {
  const has = (k) => (k === 'GOOGLE_CLIENT_IDS' ? !!(process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID) : !!(process.env[k] && String(process.env[k]).trim()));
  res.json({ groups: SETUP_KEYS.map((g) => ({ group: g.group, note: g.note || '', keys: g.keys.map(([name, use]) => ({ name, use, set: has(name) })) })) });
});

// Unknown routes → 404 (must stay after every real route).
app.use('*', (req, res) => res.status(404).json({ message: 'Route not found' }));

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ message: 'Internal server error', error: process.env.NODE_ENV === 'development' ? error.message : undefined });
});

// One-time fix (Round 3, 2.3): rows saved with a channel as their bank ("SMS",
// "Email", "Share") get the bank that actually sent them, from the bank code, the
// user's sender tag or the registry. Rows nobody can place keep a sender ID so they
// show up in the Action Center's "Which bank sent these?" card. Every row also gets
// its channel. Runs once; the marker lives in the migrations collection.
const UNKNOWN_SENDER = 'UNKNOWNSENDER';
async function migrateChannelBanks() {
  const marks = mongoose.connection.collection('migrations');
  const ID = 'channel-banks-2026-10';
  if (await marks.findOne({ _id: ID })) return;
  const CH = /^\s*(sms|e-?mails?|mail|shared?|texts?|text messages?|(bank )?alerts?|notifications?|push|paste[d]?)\s*$/i;
  const learned = new Map();
  let fixed = 0, unplaced = 0, ops = [];
  const flush = async () => { if (ops.length) { await Transaction.bulkWrite(ops, { ordered: false }); ops = []; } };
  for await (const t of Transaction.find({ bank: CH }).select('_id userId bank bankCode senderKey description source').lean().cursor()) {
    let bankCode = t.bankCode || '';
    let senderKey = t.senderKey || '';
    let bank = (BANK_REGISTRY.find((b) => b.code === bankCode) || {}).name || '';
    if (!bank && senderKey) {
      const k = `${t.userId}|${senderKey}`;
      if (!learned.has(k)) learned.set(k, await learnedBankFor(t.userId, senderKey));
      const l = learned.get(k);
      if (l) { bank = l.name; bankCode = l.code; senderKey = ''; }
    }
    if (!bank) {
      const hit = resolveBankRegistry(t.description || '', senderKey || undefined);
      if (hit && hit.confidence === 'high') { bank = hit.name; bankCode = hit.code; senderKey = ''; }
    }
    if (!bank) { unplaced++; if (!senderKey) senderKey = UNKNOWN_SENDER; }
    ops.push({ updateOne: { filter: { _id: t._id }, update: { $set: { bank, bankCode, senderKey, channel: channelFor({ source: t.source, bank: t.bank }) } } } });
    fixed++;
    if (ops.length >= 500) await flush();
  }
  await flush();
  // Channel for everything else (no bank change).
  await Transaction.updateMany({ source: 'import', channel: { $in: ['', null] } }, { $set: { channel: 'statement' } });
  for (const src of ['sms', 'email', 'share', 'notification', 'receipt', 'manual']) {
    await Transaction.updateMany({ source: src, channel: { $in: ['', null] } }, { $set: { channel: src } });
  }
  let accounts = 0;
  for await (const a of UserAccount.find({ bankName: CH }).select('_id bankCode').lean().cursor()) {
    await UserAccount.updateOne({ _id: a._id }, { $set: { bankName: (BANK_REGISTRY.find((b) => b.code === a.bankCode) || {}).name || '' } });
    accounts++;
  }
  await marks.insertOne({ _id: ID, at: new Date(), fixed, unplaced, accounts });
  console.log(`[migrate] channel banks: ${fixed} rows re-attributed (${unplaced} left for the user to place), ${accounts} accounts renamed`);
}
mongoose.connection.once('open', () => { migrateChannelBanks().catch((e) => console.error('[migrate] channel banks failed:', e.message)); });

// --------------------------
// Start server
// --------------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  // Never log the full connection string: in production it carries the DB password.
  const dbHost = (process.env.MONGODB_URI || 'mongodb://localhost:27017').replace(/\/\/[^@/]*@/, '//***@').split('?')[0];
  console.log(`Server running on port ${PORT} (db: ${dbHost})`);
});