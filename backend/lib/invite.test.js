'use strict';
// Run: node backend/lib/invite.test.js
const inv = require('./invite');
let pass = 0, fail = 0;
const check = (label, cond) => { if (cond) pass += 1; else { fail += 1; console.log(`FAIL  ${label}`); } };

const codes = new Set();
for (let i = 0; i < 500; i += 1) codes.add(inv.generate());
check('codes are 8 characters from the safe alphabet', [...codes].every((c) => c.length === 8 && [...c].every((ch) => inv.ALPHABET.includes(ch))));
check('no look-alike characters', [...codes].every((c) => !/[01OIL]/.test(c)));
check('500 codes, no repeats', codes.size === 500);

const c = inv.generate();
check('typed in lower case with spaces and dashes still matches', inv.normalise(` ${c.slice(0, 4).toLowerCase()}-${c.slice(4)} `) === c);
check('wrong length is no code', inv.normalise('ABC') === '' && inv.normalise(`${c}X`) === '');
check('look-alike characters are no code', inv.normalise('ABCDEFG0') === '' && inv.normalise('ABCDEFGO') === '');
check('empty, null and numbers are no code', inv.normalise('') === '' && inv.normalise(null) === '' && inv.normalise(12345678) === '');

check('a stranger can use the code', inv.canAttach({ code: c, ownerEmail: 'a@x.test', newEmail: 'b@x.test' }));
check('you cannot invite yourself', !inv.canAttach({ code: c, ownerEmail: 'A@x.test ', newEmail: 'a@X.test' }));
check('no owner means no attach', !inv.canAttach({ code: c, ownerEmail: '', newEmail: 'b@x.test' }));
check('no code means no attach', !inv.canAttach({ code: '', ownerEmail: 'a@x.test', newEmail: 'b@x.test' }));

const k = (o) => inv.openKey({ code: c, ip: '1.2.3.4', ua: 'UA', day: '2026-11-22', salt: 's', ...o });
check('same visitor, same day: same key (a refresh is not a second open)', k({}) === k({}));
check('another day counts again', k({}) !== k({ day: '2026-11-23' }));
check('another visitor counts', k({}) !== k({ ip: '5.6.7.8' }));
check('the raw address is not in the key', !k({}).includes('1.2.3.4'));
check('day stamp is a plain date', /^\d{4}-\d\d-\d\d$/.test(inv.dayStamp(new Date('2026-11-22T10:00:00Z'))));

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
