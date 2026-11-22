'use strict';
// The app-wide "one engagement push a day" rule, as one small function the server and the
// tests share. The store is any object with insert({ userId, day, source, sentAt }) that
// rejects with { code: 11000 } when that person already has a row for that Lagos day (in
// production: the PushDay collection and its unique index on userId + day). Because the
// rule lives in the database's unique index, two features, two server processes or two
// overlapping hourly runs can never both win the day.
//
// Every engagement push claims the day here BEFORE it sends: the first-month journey, the
// nudge engine, and the insight calendar. Nothing in this app keeps a second counter.

async function claim(store, userId, day, source, now = new Date()) {
  try { await store.insert({ userId, day, source, sentAt: now }); return true; }
  catch (e) { if (e && e.code === 11000) return false; throw e; }
}

// An in-memory store with the same unique-key behaviour, for tests.
function memoryStore() {
  const rows = new Map();
  return {
    rows,
    async insert(r) {
      const k = `${r.userId}|${r.day}`;
      if (rows.has(k)) { const e = new Error('duplicate'); e.code = 11000; throw e; }
      rows.set(k, r);
    },
  };
}

module.exports = { claim, memoryStore };
