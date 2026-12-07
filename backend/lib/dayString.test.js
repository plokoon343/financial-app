'use strict';
// Run: node backend/lib/dayString.test.js
process.env.TZ = 'Africa/Lagos';
const { dayString } = require('./dayString');

let pass = 0, fail = 0;
const check = (label, cond) => { if (cond) pass++; else { fail++; console.log(`FAIL  ${label}`); } };

// The case that broke the forecast: a local midnight, east of UTC.
const midnight = new Date(2026, 11, 7); // 7 December 2026, 00:00 Lagos
check('a local midnight names its own day', dayString(midnight) === '2026-12-07');
check('toISOString is what got this wrong', midnight.toISOString().slice(0, 10) === '2026-12-06');

check('midday is the same day', dayString(new Date(2026, 11, 7, 12, 30)) === '2026-12-07');
check('a minute before the next midnight is still today', dayString(new Date(2026, 11, 7, 23, 59)) === '2026-12-07');
check('the first minute of a day is that day', dayString(new Date(2026, 11, 8, 0, 1)) === '2026-12-08');
check('it crosses a month end', dayString(new Date(2026, 11, 31, 23, 0)) === '2026-12-31');
check('it crosses a year end', dayString(new Date(2027, 0, 1)) === '2027-01-01');
check('it takes a timestamp too', dayString(new Date(2026, 11, 7).getTime()) === '2026-12-07');

console.log(`dayString: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
