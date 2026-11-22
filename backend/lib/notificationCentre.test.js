'use strict';
const assert = require('assert');
const c = require('./notificationCentre');

let n = 0;
const ok = (name, fn) => { fn(); n++; };
const NOW = new Date('2026-11-22T10:00:00Z');
const hex = (k) => String(k).repeat(24).slice(0, 24);
const SUB = hex('a');
const row = (o) => ({ _id: hex(Math.floor(Math.random() * 9)), type: 'info', title: 't', message: 'm', read: false, createdAt: new Date('2026-11-22T08:00:00Z'), ...o });
const renewal = (o = {}) => row({ section: 'todo', actionLabel: 'Keep or cancel', ref: SUB, dedupeKey: `sub_renewal:${SUB}:2026-11-22`, ...o });
const subs = (o) => new Map([[SUB, { status: 'active', keptAt: null, ...o }]]);

ok('retention is 90 days and the cutoff is exact', () => {
  assert.strictEqual(c.RETENTION_DAYS, 90);
  assert.strictEqual(c.cutoff(NOW).toISOString(), '2026-08-24T10:00:00.000Z');
});

ok('unread filter looks only at unread, not done, inside 90 days', () => {
  const f = c.unreadFilter('u1', NOW);
  assert.strictEqual(f.read, false);
  assert.strictEqual(f.doneAt, null);
  assert.deepStrictEqual(f.createdAt, { $gte: c.cutoff(NOW) });
});

ok('unread count counts unread entries only', () => {
  const rows = c.present([row({}), row({ read: true }), row({ title: 'x' })], {}, NOW);
  assert.strictEqual(c.unreadCount(rows), 2);
});

ok('the live Quick look row never counts as unread', () => {
  const live = c.quickLookRow({ total: 3, things: 5 }, NOW);
  assert.strictEqual(c.unreadCount([live]), 0);
  assert.strictEqual(live.title, '5 things need a quick look');
  assert.strictEqual(live.action.label, 'Sort now');
});

ok('the Quick look row is absent when the queue is empty (answered there, gone here)', () => {
  assert.strictEqual(c.quickLookRow({ total: 0, things: 0 }, NOW), null);
  assert.strictEqual(c.quickLookRow(null, NOW), null);
  assert.strictEqual(c.quickLookRow({ total: 1, things: 1 }, NOW).title, '1 thing needs a quick look');
});

ok('an open renewal has its Keep or cancel button and counts unread', () => {
  const [r] = c.present([renewal()], { subs: subs({}) }, NOW);
  assert.strictEqual(r.state, 'open');
  assert.deepStrictEqual(r.action, { label: 'Keep or cancel', route: '/subscriptions' });
  assert.strictEqual(c.unreadCount([r]), 1);
});

ok('answered elsewhere: kept the subscription, the button goes and it stops counting unread', () => {
  const [r] = c.present([renewal()], { subs: subs({ keptAt: new Date('2026-11-22T09:00:00Z') }) }, NOW);
  assert.strictEqual(r.state, 'done');
  assert.strictEqual(r.action, null);
  assert.strictEqual(r.note, 'You kept it.');
  assert.strictEqual(c.unreadCount([r]), 0);
});

ok('answered elsewhere: a keep from before the reminder does not answer it', () => {
  const [r] = c.present([renewal()], { subs: subs({ keptAt: new Date('2026-10-01T09:00:00Z') }) }, NOW);
  assert.strictEqual(r.state, 'open');
});

ok('answered elsewhere: cancelled, cancelling, stopped and deleted are all done', () => {
  for (const status of ['cancelled', 'cancelling', 'stopped']) {
    const [r] = c.present([renewal()], { subs: subs({ status }) }, NOW);
    assert.strictEqual(r.state, 'done', status);
    assert.strictEqual(r.action, null, status);
  }
  const [gone] = c.present([renewal()], { subs: new Map() }, NOW);
  assert.strictEqual(gone.state, 'done');
  assert.strictEqual(gone.action, null);
});

ok('a renewal whose date has passed is history, not a to do', () => {
  const [r] = c.present([renewal({ dedupeKey: `sub_renewal:${SUB}:2026-11-10` })], { subs: subs({}) }, NOW);
  assert.strictEqual(r.state, 'done');
  assert.strictEqual(r.action, null);
});

ok('a row marked done in storage never shows an action and never counts', () => {
  const [r] = c.present([renewal({ doneAt: NOW })], { subs: subs({}) }, NOW);
  assert.strictEqual(r.state, 'done');
  assert.strictEqual(r.action, null);
  assert.strictEqual(c.unreadCount([r]), 0);
});

ok('legacy renewal rows (key in link) are still understood and are not routes', () => {
  const [r] = c.present([row({ link: `sub_renewal_${SUB}_2026-11-22` })], { subs: subs({}) }, NOW);
  assert.strictEqual(r.section, 'todo');
  assert.strictEqual(r.route, '');
  assert.strictEqual(r.action.label, 'Keep or cancel');
});

ok('an announcement under News keeps its button until the button was tapped or it was dismissed', () => {
  const aid = hex('b');
  const a = row({ section: 'news', dedupeKey: `announcement:${aid}`, actionLabel: 'Add an app', link: '/accounts?add=1' });
  const [open] = c.present([a], { annStates: new Map() }, NOW);
  assert.strictEqual(open.section, 'news');
  assert.deepStrictEqual(open.action, { label: 'Add an app', route: '/accounts?add=1' });
  const [tapped] = c.present([a], { annStates: new Map([[aid, { tapped: true }]]) }, NOW);
  assert.strictEqual(tapped.action, null);
  assert.strictEqual(tapped.state, 'done');
  const [dismissed] = c.present([a], { annStates: new Map([[aid, { dismissed: true }]]) }, NOW);
  assert.strictEqual(dismissed.action, null);
});

ok('an announcement with no route has no button', () => {
  const [r] = c.present([row({ section: 'news', dedupeKey: `announcement:${hex('c')}`, actionLabel: 'Open', link: '' })], {}, NOW);
  assert.strictEqual(r.action, null);
});

ok('sections come from the row, then from the key, else only All', () => {
  assert.strictEqual(c.sectionOf({ section: 'insights' }), 'insights');
  assert.strictEqual(c.sectionOf({ dedupeKey: `announcement:${hex('d')}` }), 'news');
  assert.strictEqual(c.sectionOf({ dedupeKey: 'insight:weekly:2026-W47' }), 'insights');
  assert.strictEqual(c.sectionOf({ title: 'Payment complete' }), 'other');
  const rows = c.present([row({ section: 'insights' }), row({ title: 'Payment complete' })], {}, NOW);
  assert.strictEqual(rows.filter((r) => c.matches(r, 'all')).length, 2);
  assert.strictEqual(rows.filter((r) => c.matches(r, 'insights')).length, 1);
  assert.strictEqual(rows.filter((r) => c.matches(r, 'todo')).length, 0);
  assert.strictEqual(rows.filter((r) => c.matches(r, 'news')).length, 0);
});

ok('the bell dot is on for unread rows or for the Insights tab dot, so they never contradict', () => {
  assert.strictEqual(c.bellDot(0, false), false);
  assert.strictEqual(c.bellDot(2, false), true);
  assert.strictEqual(c.bellDot(0, true), true);
});

ok('insight rows share the push job key, so one insight is one row', () => {
  const i = { type: 'weekly', periodKey: '2026-W47', title: 'Your week', body: 'Food is up', route: '/insights' };
  const f = c.insightRowFields(i);
  assert.strictEqual(f.dedupeKey, 'insight:weekly:2026-W47');
  assert.strictEqual(f.section, 'insights');
});

ok('once-only rows are kept past 90 days so their promise holds', () => {
  assert.strictEqual(c.keepForever({ dedupeKey: 'bank-suggest:u:058' }), true);
  assert.strictEqual(c.keepForever({ dedupeKey: 'non-bank-email-once:u1' }), true);
  assert.strictEqual(c.keepForever({ dedupeKey: 'insight:weekly:2026-W47' }), false);
  assert.strictEqual(c.keepForever({}), false);
});

console.log(`${n} checks passed`);
