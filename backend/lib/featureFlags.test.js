'use strict';
// Run: node backend/lib/featureFlags.test.js
const ff = require('./featureFlags');
const { checkCopy } = require('./copyCheck');
const { hashEntry, verifyChain } = require('./auditLog');
const ann = require('./announcements');
let pass = 0, fail = 0;
const check = (label, cond, extra = '') => { if (cond) pass++; else { fail++; console.log(`FAIL  ${label}`, extra); } };

// ---- copy check
check('plain copy passes', checkCopy({ title: 'Hello', body: 'Keep going.' }).length === 0);
check('emoji blocked', checkCopy({ title: 'Hi \u{1F389}' }).length === 1);
check('emoji in the symbols block blocked', checkCopy({ body: 'Done ✅' }).length === 1);
check('em dash blocked', checkCopy({ body: 'Wait — what' }).length === 1);
check('en dash and hyphen are fine', checkCopy({ body: 'Mon–Fri, two-step' }).length === 0);
check('naira is fine on non-shareable copy', checkCopy({ body: 'Save ₦5,000 today' }).length === 0);
for (const t of ['Save ₦5,000', 'Save NGN 5000', 'Send N5,000 now', 'Put away 5k naira', 'You spent 12,500 naira', 'naira 300']) {
  check(`naira blocked on shareable: ${t}`, checkCopy({ body: t }, { shareable: true }).length === 1, t);
}
check('words like Nigeria and November are not amounts', checkCopy({ body: 'Made in Nigeria. Nov 5, 7 days' }, { shareable: true }).length === 0);
check('every bad field is reported', checkCopy({ title: '—', body: '₦1000' }, { shareable: true }).length === 2);

// ---- announcements use the check, the loader channel and the new-user audience
const base = { title: 'Hello', body: 'Body', kind: 'feature', channels: ['loader'], endsAt: new Date(Date.now() + 86400000) };
check('loader is a channel', ann.CHANNELS.includes('loader') && ann.validate(base).length === 0);
check('loader card needs an end date', ann.validate({ ...base, endsAt: null }).length === 1);
check('validate blocks an emoji', ann.validate({ ...base, title: 'Hi \u{1F600}' }).length === 1);
check('validate blocks naira only when shareable', ann.validate({ ...base, body: '₦5,000 off' }).length === 0
  && ann.validate({ ...base, body: '₦5,000 off', shareable: true }).length === 1);
const now = new Date('2026-11-22T12:00:00Z');
const day = 86400000;
const fresh = { createdAt: new Date(now - 3 * day), plan: 'free' };
const old = { createdAt: new Date(now - 30 * day), plan: 'free' };
const f7 = { newUserDays: 7 };
check('new user within 7 days matches', ann.matchesAudience(fresh, f7, now));
check('older user does not match first-7-days', !ann.matchesAudience(old, f7, now));
check('exactly 7 days still matches', ann.matchesAudience({ createdAt: new Date(now - 7 * day) }, f7, now));
check('no signup date never matches a new-user filter', !ann.matchesAudience({}, f7, now));
check('empty filter still means everyone', ann.matchesAudience(old, {}, now));
const live = { _id: 'a', channels: ['loader'], status: 'scheduled', startsAt: new Date(now - day), endsAt: new Date(now.getTime() + day), kind: 'feature', audience: f7 };
check('loader card picked for a new user', ann.pickLoaderCard([live], {}, fresh, now) === live);
check('loader card not picked for an old user', ann.pickLoaderCard([live], {}, old, now) === null);
check('dismissed loader card is not picked', ann.pickLoaderCard([live], { a: { dismissed: true } }, fresh, now) === null);
check('a loader-only card is not a Home card', ann.pickActiveCard([live], {}, fresh, now) === null);

// ---- flags
check('unset flag is on', ff.isOn('r13_week_one', undefined, 'u1'));
check('off is off', !ff.isOn('r13_week_one', { mode: 'off' }, 'u1'));
check('percent 0 is off for everyone', !ff.isOn('r13_week_one', { mode: 'percent', percent: 0 }, 'u1'));
check('percent 100 is on for everyone', ff.isOn('r13_week_one', { mode: 'percent', percent: 100 }, 'u1'));
check('percent with no user id is off', !ff.isOn('r13_week_one', { mode: 'percent', percent: 50 }, ''));
const ids = Array.from({ length: 4000 }, (_, i) => `64f${i.toString(16).padStart(21, '0')}`);
const share = (p, name = 'r13_week_one') => ids.filter((id) => ff.isOn(name, { mode: 'percent', percent: p }, id)).length / ids.length;
check('10% lands near 10%', Math.abs(share(10) - 0.10) < 0.02, share(10));
check('50% lands near 50%', Math.abs(share(50) - 0.50) < 0.03, share(50));
const first = ids.map((id) => ff.isOn('r13_insights_schedule', { mode: 'percent', percent: 37 }, id));
const again = ids.map((id) => ff.isOn('r13_insights_schedule', { mode: 'percent', percent: 37 }, id));
check('same user, same answer every time', first.every((v, i) => v === again[i]));
check('an ObjectId-like object and its string bucket the same', ff.bucketOf('x', { toString: () => 'abc' }) === ff.bucketOf('x', 'abc'));
const at10 = ids.filter((id) => ff.isOn('r13_week_one', { mode: 'percent', percent: 10 }, id));
check('everyone in at 10% is still in at 25%', at10.every((id) => ff.isOn('r13_week_one', { mode: 'percent', percent: 25 }, id)));
const b10 = ids.filter((id) => ff.isOn('r13_avatar_v2', { mode: 'percent', percent: 10 }, id));
check('two flags do not pick the same 10%', at10.filter((id) => b10.includes(id)).length < at10.length * 0.5);
check('every round 13 part has a flag', ['home_cache', 'avatar_v2', 'insights_schedule', 'context_search', 'week_one', 'announce_loader'].every((k) => ff.FLAG_NAMES.includes(`r13_${k}`)));
const all = ff.resolveAll({ r13_week_one: { mode: 'off' } }, 'u1');
check('resolveAll covers every flag', Object.keys(all).length === ff.FLAG_NAMES.length && all.r13_week_one === false && all.r13_avatar_v2 === true);
check('sanitize rejects a bad mode', ff.sanitize({ mode: 'maybe' }) === null);
check('sanitize clamps percent', ff.sanitize({ mode: 'percent', percent: 400 }).percent === 100 && ff.sanitize({ mode: 'percent', percent: -5 }).percent === 0);

// ---- audit chain
const mk = (n) => { const out = []; let prev = ''; for (let i = 0; i < n; i++) { const e = { at: new Date(2026, 10, 22, 9, i), actorId: 'u', actorEmail: 'a@b.c', action: 'flag.set', target: 'x', summary: `s${i}`, detail: null }; e.prevHash = prev; e.hash = hashEntry(prev, e); prev = e.hash; out.push(e); } return out; };
check('a clean chain verifies', verifyChain(mk(5)).ok);
const edited = mk(5); edited[2].summary = 'changed';
check('an edited entry is caught at its index', verifyChain(edited).index === 2);
const cut = mk(5); cut.splice(1, 1);
check('a removed entry is caught', verifyChain(cut).ok === false);

// ---- admin-only access is enforced on the server, route by route (static check of server.js)
const fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'server.js'), 'utf8');
const routeLines = src.split('\n').filter((l) => /^app\.(get|put|post|patch|delete)\('\/api\/admin\/(flags|loader-tips|audit-log)/.test(l));
check('all flag, loader-tip and audit routes were found', routeLines.length === 5, routeLines.length);
check('every one of them requires superAdminAuth', routeLines.every((l) => l.includes('auth, superAdminAuth')));
check('no route can edit or delete the audit log', !/app\.(put|patch|delete|post)\('\/api\/admin\/audit-log/.test(src));
check('the audit model refuses update and delete', /adminAuditSchema\.pre\(op, refuseChange\)/.test(src));
const superAuth = src.slice(src.indexOf('const superAdminAuth'), src.indexOf('const newsletterAuth'));
check("superAdminAuth checks the database user's role, not a client claim", /req\.user\.role !== 'superadmin'/.test(superAuth) && !/req\.(body|headers|query)/.test(superAuth));

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
