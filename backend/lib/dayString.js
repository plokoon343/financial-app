'use strict';
// A calendar day as YYYY-MM-DD, in the clock the server is running on.
//
// `new Date().toISOString().slice(0, 10)` is the obvious way to do this and it is wrong whenever the
// Date is a local midnight. The server runs on Africa/Lagos, so midnight on 7 December is 23:00 UTC
// on the 6th, and toISOString then hands back "2026-12-06". The cashflow forecast was built that
// way: every date in its series was labelled a day early, which is how the Plan screen came to say
// "you'll run short around 6 Dec" on the 7th.
//
// This shifts by the offset first, so the string always names the day the clock is on.

const dayString = (d = new Date()) => {
  const t = d instanceof Date ? d : new Date(d);
  return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

module.exports = { dayString };
