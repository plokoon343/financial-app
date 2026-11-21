// Web share cards. Mirrors finpilot-mobile/src/lib/shareCardCopy.ts: keep the copy in step.
// Every share is an IMAGE card, never text, and never carries a naira amount or anything one
// can be derived from (no totals, no axes): a name, one line, one percentage or count, days
// tracked, a period label. The web card has no illustration (those assets live in the app).

export const ARCHETYPE_CARD = {
  ghost: { title: 'The Ghost Spender', line: 'Money came in and moved on fast. Not much of it left a trail you can follow.' },
  detonator: { title: 'The Last-Week Detonator', line: 'Three calm weeks, then the last week said, hold my drink.' },
  subs: { title: 'The Subscription Collector', line: 'A few small charges keep coming back. You are funding apps you forgot you joined.' },
  ajo: { title: 'The Ajo Loyalist', line: 'You pay yourself first, the moment payday lands, and you build small small, consistently.' },
  softlife: { title: 'The Soft-Life Economist', line: 'You enjoy the finer things and still finish the month in the green.' },
  sapa: { title: 'The Sapa Survivor', line: 'You stretched what came in and kept going. Strategy over struggle.' },
  detty: { title: 'The Detty Prophet', line: 'You planned to save, then life happened. No regrets, prophet.' },
  steady: { title: 'The Steady Hand', line: 'No drama, no chaos. A balanced month, quietly won.' },
};
export const RECAP_CARD = {
  day: { eyebrow: 'MY DAY, TRACKED', title: 'Today, tracked', line: 'Every spend noted. That is how it starts.' },
  week: { eyebrow: 'MY WEEK, TRACKED', title: 'A week, tracked', line: 'Seven days of knowing where it went.' },
  month: { eyebrow: 'MY MONTH, TRACKED', title: 'A month, tracked', line: 'A full month of knowing where it went.' },
  year: { eyebrow: 'MY YEAR, TRACKED', title: 'A year, tracked', line: 'A whole year of knowing where it went.' },
};
export const AMOUNT_RE = /₦|\bNGN\b|\bnaira\b|\bN\s?\d|\d{1,3}(,\d{3})+|(?!(?:19|20)\d\d\b)\b\d{4,}|\b\d+(\.\d+)?\s?[kKmM]\b/;
export const hasAmount = (s) => AMOUNT_RE.test(s);

const pct = (n) => Math.round(n * 100);
const hero = (n, label) => (n >= 1 && n <= 999 ? { value: `${n}%`, label } : null);
// The web archetype only exposes these signals; ghost, subs and steady have no safe stat here, so days tracked only.
export function heroFor(key, s) {
  if (!s) return null;
  switch (key) {
    case 'detonator': return hero(pct(s.lastWeekShare), 'landed in the last 7 days');
    case 'ajo': return s.savingsRate >= 0.25 ? hero(pct(s.savingsRate), 'of income kept') : null;
    case 'softlife': return hero(pct(s.lifestyleShare), 'on the good life');
    case 'sapa': case 'detty': return s.expenseToIncome > 0 && s.expenseToIncome < 9.99 ? hero(pct(s.expenseToIncome), 'of income spent') : null;
    default: return null;
  }
}
export const archetypeCard = (key, color, signals, daysTracked, period, eyebrow = 'MY MONEY PERSONALITY') => {
  const c = ARCHETYPE_CARD[key] || { title: 'My money personality', line: 'Tracking my money, small small.' };
  return { eyebrow, title: c.title, line: c.line, color, hero: heroFor(key, signals), days: daysTracked, period };
};
export const recapCard = (win, color, daysTracked, period) => {
  const c = RECAP_CARD[win] || RECAP_CARD.month;
  return { eyebrow: c.eyebrow, title: c.title, line: c.line, color, hero: null, days: daysTracked, period };
};
export const voiceCard = (text, color, period) => (!text || hasAmount(text) ? null
  : { eyebrow: 'MY MONTH, READ BY AUTOMONIE', title: text, line: '', color, hero: null, days: 0, period, quote: true });

const wrap = (ctx, text, x, y, maxW, lineH) => {
  const words = text.split(' '); let line = ''; const lines = [];
  for (const w of words) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  return y + lines.length * lineH;
};

// 1080 x 1350 (4:5) PNG. Fixed dark card on any theme, so it looks the same everywhere.
export async function renderShareCard(card) {
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch { /* noop */ } }
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); const F = 'Poppins, Arial, sans-serif';
  x.fillStyle = '#0B6E71'; x.fillRect(0, 0, W, H);
  x.fillStyle = card.color; x.fillRect(0, 0, W, 18);
  x.fillStyle = '#04130d'; x.beginPath(); x.roundRect(36, 54, W - 72, H - 90, 56); x.fill();
  x.textAlign = 'center';
  x.fillStyle = '#1DD3A8'; x.font = `700 38px ${F}`; x.fillText(card.eyebrow, W / 2, 160);
  x.fillStyle = '#ffffff';
  let y;
  if (card.quote) { x.font = `700 70px ${F}`; y = wrap(x, card.title, W / 2, 380, W - 220, 92); }
  else {
    x.beginPath(); x.arc(W / 2, 330, 120, 0, 7); x.fillStyle = card.color; x.globalAlpha = 0.3; x.fill(); x.globalAlpha = 1;
    x.lineWidth = 6; x.strokeStyle = card.color; x.stroke();
    x.fillStyle = '#ffffff'; x.font = `800 84px ${F}`; y = wrap(x, card.title, W / 2, 560, W - 200, 98);
    x.fillStyle = 'rgba(255,255,255,0.86)'; x.font = `500 44px ${F}`; y = wrap(x, card.line, W / 2, y + 28, W - 240, 62);
  }
  y = Math.max(y + 50, 900);
  const figs = [card.hero ? { v: card.hero.value, l: card.hero.label, big: true } : null, card.days > 0 ? { v: String(card.days), l: card.days === 1 ? 'day tracked' : 'days tracked', big: !card.hero } : null].filter(Boolean);
  const gap = W / (figs.length + 1);
  figs.forEach((f, i) => {
    const cx = gap * (i + 1);
    x.fillStyle = '#ffffff'; x.font = `800 ${f.big ? 108 : 72}px ${F}`; x.fillText(f.v, cx, y + 100);
    x.fillStyle = 'rgba(255,255,255,0.86)'; x.font = `600 34px ${F}`; wrap(x, f.l, cx, y + 156, gap - 30, 42);
  });
  x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 2; x.beginPath(); x.moveTo(96, H - 190); x.lineTo(W - 96, H - 190); x.stroke();
  x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.font = `700 46px ${F}`; x.fillText('automonie', 96, H - 110);
  x.textAlign = 'right'; x.font = `600 34px ${F}`; x.fillStyle = 'rgba(255,255,255,0.86)';
  if (card.period) x.fillText(card.period, W - 96, H - 128);
  x.fillText('automonie.com', W - 96, H - 82);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png', 0.95));
}

// Share the image with the system sheet where files are supported, otherwise download it.
// Returns 'shared' | 'saved' | 'failed'. There is no text fallback by design.
export async function shareCardImage(card, filename = 'automonie-card.png') {
  try {
    const blob = await renderShareCard(card);
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Automonie' }); } catch { /* closed */ }
      return 'shared';
    }
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return 'saved';
  } catch { return 'failed'; }
}
