'use strict';
const { displayName, isPersonContact } = require('./peopleFilter');

let failed = 0;
const check = (label, ok) => { if (!ok) { failed += 1; console.log(`FAIL ${label}`); } };
const c = (realName, relationship = 'unknown') => ({ realName, relationship });
const HOLDER = 'Chidumebi Vincent Onukogu';

for (const n of ['FLUMFB', 'ACCESS', 'Access Bank', 'UBA', 'ZBN', 'OPay', 'Chowdeck', 'CHOWDECK', 'FROZO FOOD SUPER STORE', 'Mama Ngozi Ventures', 'Eko Trading Ltd']) {
  check(`${n} is not a person`, !isPersonContact(c(n), HOLDER));
}
check('the holder is not a person', !isPersonContact(c('ONUKOGU CHIDUMEBI VINCENT'), HOLDER));
check('a contact tagged self is not a person', !isPersonContact(c('Ada Okafor', 'self'), HOLDER));
check('a contact tagged business is not a person', !isPersonContact(c('Ada Okafor', 'business'), HOLDER));
check('two-name person is', isPersonContact(c('TUNDE BAKARE'), HOLDER));
check('person tagged family is', isPersonContact(c('Mum', 'family'), HOLDER));

check('ALL CAPS becomes title case', displayName('TUNDE BAKARE') === 'Tunde Bakare');
check('hyphenated names keep the hyphen', displayName('OLUWADAMILARE ADEBAYO-OGUNLEYE') === 'Oluwadamilare Adebayo-Ogunleye');
check('a typed name is kept', displayName('Aunty Ngozi') === 'Aunty Ngozi');

if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('peopleFilter: all checks passed');
