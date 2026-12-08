'use strict';
// Run: node backend/lib/yearWrapped.test.js
const { yearWrapped } = require('./yearWrapped');

let pass = 0, fail = 0;
const check = (label, cond) => { if (cond) pass++; else { fail++; console.log(`FAIL  ${label}`); } };

let id = 0;
const row = (date, amount, type, category, description = '', extra = {}) =>
  ({ _id: String(++id), date: new Date(`${date}T10:00:00Z`), amount: type === 'income' ? amount : -amount, type, category, description, ...extra });

// A year with: two salaries a month, food every few days, one big purchase, savings, a friend.
const txns = [];
for (let m = 1; m <= 12; m++) {
  const mm = String(m).padStart(2, '0');
  txns.push(row(`2026-${mm}-28`, 300000, 'income', 'Salary', 'Salary: Brightpath'));
  for (const d of ['02', '06', '11', '17', '23']) txns.push(row(`2026-${mm}-${d}`, 7000, 'expense', 'Food', 'Chicken Republic'));
  txns.push(row(`2026-${mm}-05`, 15000, 'expense', 'Transport', 'Bolt'));
  txns.push(row(`2026-${mm}-09`, 5000, 'expense', 'Data', 'MTN data'));
  txns.push(row(`2026-${mm}-14`, 20000, 'savings_out', 'Savings', 'To PiggyVest'));
  txns.push(row(`2026-${mm}-20`, 10000, 'expense', 'Sent to people', 'Transfer to Abby', { counterparty: 'Abby Ore' }));
  // own-account move: must never count as spending or income
  txns.push(row(`2026-${mm}-21`, 50000, 'internal_transfer', 'Transfer', 'To my own GTBank'));
}
txns.push(row('2026-08-15', 68500, 'expense', 'Shopping', 'Sneakers'));   // the impulse award
const w = yearWrapped(txns, { year: 2026 });
const card = (id) => w.cards.find((c) => c.id === id);

check('a card set comes back', w.cards.length >= 8);
check('counts report the year', w.counts.months === 12 && w.counts.transactions === txns.length);

const io = card('in-and-out');
check('received is the salaries only', io && io.data.received === 3600000);
// Money sent to people left the account too, so it belongs in "sent"; the own-account move does not.
check('own-account moves are not counted as money out', io && io.data.sent === 12 * (35000 + 15000 + 5000 + 10000) + 68500);
check('the card says own moves are not counted', io && /own accounts not counted/i.test(io.note));

check('top category is Food', card('top-category').data.category === 'Food');
check('top category carries a share', card('top-category').data.share > 0);
check('the roast card lists four categories at most', card('category-roasts').data.categories.length <= 4);

const imp = card('impulse');
check('the impulse award is the biggest single spend', imp && imp.data.amount === 68500);
check('the impulse award names its day', imp && imp.data.weekday === 'Saturday');

check('savings are counted from savings_out', card('total-saved').data.total === 240000);
check('savings are not called spending', !/Savings/.test(JSON.stringify(card('top-category').data)));

const person = card('number-one-person');
check('the person card shows a first name only', person && person.data.name === 'Abby');
check('the share version carries no name', person && person.data.shareLabel === 'Your number one person');

const next = card('next-year');
check('next year is built from three cuts', next && next.data.cuts.length === 3);
check('next year never rounds up', next && next.data.cuts.every((c) => Number.isInteger(c.saves)));
check('next year states its basis', next && /own records/.test(next.data.basis));

// A row with no counterparty never names a person.
const noName = yearWrapped(txns.map((t) => ({ ...t, counterparty: undefined })), { year: 2026 });
check('no counterparty means no person card', !noName.cards.find((c) => c.id === 'number-one-person'));

// The category set the owner designed: a card per category, with the share and the monthly average.
const food = card('category-food');
check('a category gets its own card', !!food);
check('the category card carries its share of spending', food && food.data.share > 0 && food.data.share <= 100);
check('the category card carries a monthly average', food && food.data.perMonth > 0);
check('a category with too little behind it gets no card', !w.cards.find((c) => c.id === 'category-sent-to-people'));

// The green flag and the one-card summary.
const steady = card('consistency');
check('the steady category is a real one', !steady || typeof steady.data.category === 'string');
const sum = card('summary');
check('the summary exists once there is enough to summarise', !!sum);
check('the summary only repeats what the story earned', sum && (sum.data.saved === null || sum.data.saved === card('total-saved').data.total));
check('the summary never invents a red flag', sum && (sum.data.redFlag === null || /%/.test(sum.data.redFlag)));

check('every card carries a gentle line', w.cards.every((c) => c.lines && c.lines.gentle));
check('no card line uses an em dash', !/—/.test(JSON.stringify(w.cards)));

// Too little data: cards are left out rather than guessed.
const thin = yearWrapped([row('2026-03-02', 5000, 'expense', 'Food', 'Buka')], { year: 2026 });
check('a thin year gives no prediction', !thin.cards.find((c) => c.id === 'next-year'));
check('a thin year gives no month cards', !thin.cards.find((c) => c.id === 'wildest-month'));

// Another year's rows never leak in.
check('rows outside the year are ignored', yearWrapped(txns, { year: 2025 }).counts.transactions === 0);

// What a card is allowed to say once it leaves the phone (the owner's card review).
const shared = w.cards.filter((c) => c.share);
check('the shareable cards carry a share block', shared.length >= 4);
check('the brand is spelled one way, everywhere', shared.every((c) => c.share.brand === 'AUTOMONIE'));
check('MOST DISCIPLINED keeps its space', !shared.some((c) => /MOSTDISCIPLINED/.test(c.share.eyebrow)));
check('no shared card carries a naira figure', !shared.some((c) => /₦|N\d|\d{3},\d{3}/.test(`${c.share.big} ${c.share.sub}`)));
const personShare = w.cards.find((c) => c.id === 'number-one-person');
check('the shared person card names nobody', personShare && personShare.share.big === 'Your number one person');
check('the screen version may still show the first name', personShare && personShare.data.name === 'Abby');
check('no share line uses an em dash', !shared.some((c) => /—/.test(JSON.stringify(c.share))));

console.log(`yearWrapped: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
