'use strict';
// Run: node backend/lib/rowIdentity.test.js
const assert = require('assert');
const { identityOf, stampIdentity } = require('./rowIdentity');
let n = 0;
const eq = (a, b, l) => { assert.strictEqual(a, b, l); n += 1; };

// Spelling variants are one merchant
const a = identityOf({ type: 'expense', description: 'NETFLIX.COM LAGOS NG' });
const b = identityOf({ type: 'expense', description: 'POSWEB PURCHASE N FLX AMSTERDAM' });
eq(a.merchantKey, b.merchantKey, 'Netflix variants share a key');
eq(a.merchantName, 'Netflix', 'name');
const c = identityOf({ type: 'expense', description: 'CHOWDECK LAGOS' });
const d = identityOf({ type: 'expense', description: 'Paystack*Chowdeck' });
eq(c.merchantKey, d.merchantKey, 'Chowdeck variants share a key');
eq(c.merchantName, 'Chowdeck', 'catalogue name');

// People: a person is a person, a bank or a shop is not
const p = identityOf({ type: 'expense', description: 'Transfer to ADEBAYO OGUNLEYE' });
eq(p.personName, 'Adebayo Ogunleye', 'a person');
eq(p.merchantKey, '', 'a person is not a merchant');
for (const bank of ['Transfer to ACCESS', 'Transfer to UBA', 'Transfer to FROZO FOOD SUPER STORE']) {
  eq(identityOf({ type: 'expense', description: bank }).personName, '', `${bank} is not a person`);
}
// Own accounts and failed rows carry nothing
eq(identityOf({ type: 'internal_transfer', description: 'CHOWDECK' }).merchantKey, '', 'internal');
eq(identityOf({ type: 'expense', description: 'Transfer from CHIDUMEBI ONUKOGU' }, 'Chidumebi Onukogu').personName, '', 'the holder is never a person');

const rows = stampIdentity([{ type: 'expense', description: 'CHOWDECK' }, { type: 'expense', description: 'CHOWDECK' }]);
eq(rows[0].merchantKey, rows[1].merchantKey, 'stamped');
console.log(`\n${n} passed, 0 failed`);
