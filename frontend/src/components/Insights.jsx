import React, { useMemo, useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import { fmtNaira } from '../utils/format';
import { prettyMerchant, computeArchetype, buildVoiceLines, getStreak, getStreakInfo, recordCheckin, seasonFor, betterThanLastMonth } from '../lib/insights';
import { shareCardImage, archetypeCard, voiceCard } from '../lib/shareCard';
import ProPaywall from './ProPaywall';
import { verifyPendingPro } from '../lib/pro';
import AccountSwitcher from './AccountSwitcher';
import TopPeopleCard from './TopPeopleCard';
import { useAccountScope, scopeMatches } from '../contexts/AccountScope';
import { FeatureTip } from './FeatureTip';
import { forInsights, selfNameWords, monthCoverage, spotlightFor } from '../lib/moneyMath';

// Palette for category legend dots (categories carry no colour of their own).
const PALETTE = ['#139DA0', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#84cc16', '#ec4899'];

const monthKey = (iso) => String(iso).slice(0, 7);
const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};
const shiftMonth = (key, delta) => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const currentMonth = () => monthKey(new Date().toISOString());

// prettyMerchant now comes from ../lib/insights (shared with the Voice port).

function AreaChart({ values, height = 120 }) {
  const w = 640, pad = 12;
  if (!values || values.length < 2) return <div style={{ height, opacity: 0.4 }} />;
  const min = Math.min(0, ...values), max = Math.max(0, ...values), range = (max - min) || 1, n = values.length;
  const x = (i) => pad + (i / (n - 1)) * (w - pad * 2);
  const y = (v) => height - pad - ((v - min) / range) * (height - pad * 2);
  const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L ${x(n - 1).toFixed(1)} ${height - pad} L ${x(0).toFixed(1)} ${height - pad} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} width="100%" height={height} preserveAspectRatio="none">
      <defs><linearGradient id="ins-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--accent-primary)" stopOpacity="0.28" />
        <stop offset="1" stopColor="var(--accent-primary)" stopOpacity="0.02" />
      </linearGradient></defs>
      {min < 0 && max > 0 && <line x1={pad} y1={y(0)} x2={w - pad} y2={y(0)} stroke="var(--text-faint)" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />}
      <path d={area} fill="url(#ins-fill)" />
      <path d={line} fill="none" stroke="var(--accent-primary)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

const Card = ({ title, right, children }) => (
  <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 16, padding: 18 }}>
    {(title || right) && (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        {title && <strong style={{ color: 'var(--text-primary)', fontSize: 16 }}>{title}</strong>}
        {right}
      </div>
    )}
    {children}
  </div>
);

export default function Insights({ transactions: allTransactions = [] }) {
  const { scope, inactiveKeys } = useAccountScope();
  // Scope every insight to the selected account (or All).
  // Moves between the user's own accounts and savings pockets are left out, and money
  // sent to people shows as "Sent to people" (lib/moneyMath).
  const nameWords = useMemo(() => { try { return selfNameWords(JSON.parse(localStorage.getItem('user') || '{}')); } catch { return []; } }, []);
  const transactions = useMemo(() => forInsights(allTransactions.filter(t => scopeMatches(t, scope, inactiveKeys)), nameWords), [allTransactions, scope, inactiveKeys, nameWords]);
  const [month, setMonth] = useState(currentMonth());
  const isCurrent = month === currentMonth();
  const [reportBusy, setReportBusy] = useState(false);
  const [isPro, setIsPro] = useState(true); // optimistic; corrected by billing status
  const [paywall, setPaywall] = useState(false);

  // Know whether the report export is unlocked (C6 is a Pro feature), and finalise a
  // Pro checkout the user may just have returned from.
  useEffect(() => {
    const token = localStorage.getItem('token');
    const fetchStatus = () => axios.get(`${API_URL}/api/billing/status`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => setIsPro(!!r.data.isPro)).catch(() => {});
    verifyPendingPro().then((ok) => { if (ok) setIsPro(true); }).finally(fetchStatus);
  }, []);

  // Verified financial report (C6): fetch the server-rendered document and print it
  // (the browser's print dialog lets the user save it as a PDF). Pro-gated.
  const downloadReport = async (months = 6) => {
    if (!isPro) { setPaywall(true); return; }
    setReportBusy(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/reports/income-summary`, {
        params: { months, format: 'html' }, responseType: 'text',
        headers: { Authorization: `Bearer ${token}` }, transformResponse: (r) => r,
      });
      const w = window.open('', '_blank');
      if (!w) { alert('Please allow pop-ups to open your report.'); return; }
      w.document.open(); w.document.write(res.data); w.document.close();
      w.onload = () => setTimeout(() => w.print(), 400);
    } catch (err) {
      if (err.response?.status === 402) { setPaywall(true); return; }
      alert('Could not build your report. Please try again.');
    } finally { setReportBusy(false); }
  };

  const monthWin = useMemo(() => betterThanLastMonth(transactions), [transactions]);

  const inMonth = useMemo(
    () => transactions.filter((t) => monthKey(t.date) === month),
    [transactions, month],
  );

  const bankCharges = useMemo(() => {
    const rows = inMonth.filter((t) => t.type === 'expense' && t.category === 'Bank Charges');
    return { total: rows.reduce((s, t) => s + Math.abs(t.amount), 0), count: rows.length };
  }, [inMonth]);
  const income = useMemo(() => inMonth.filter((t) => t.type === 'income').reduce((s, t) => s + Math.abs(t.amount), 0), [inMonth]);
  const expense = useMemo(() => inMonth.filter((t) => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0), [inMonth]);
  const net = income - expense;
  // Is this month's data complete enough to compare spending with income?
  const coverage = useMemo(() => monthCoverage(transactions, month), [transactions, month]);
  const incomeKnown = coverage.complete && income > 0;
  // A rate beyond ±100% (salary not in yet, say) says nothing useful, so it's hidden.
  const rawRate = incomeKnown ? Math.round((net / income) * 100) : null;
  const savingsRate = rawRate != null && Math.abs(rawRate) <= 100 ? rawRate : null;

  const cats = useMemo(() => {
    const map = new Map();
    inMonth.filter((t) => t.type === 'expense').forEach((t) => map.set(t.category || 'Other', (map.get(t.category || 'Other') || 0) + Math.abs(t.amount)));
    const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 6);
    const otherSum = sorted.slice(6).reduce((s, [, v]) => s + v, 0);
    const rows = top.map(([label, value], i) => ({ label, value, color: PALETTE[i % PALETTE.length] }));
    if (otherSum > 0) rows.push({ label: 'Other', value: otherSum, color: 'var(--text-faint)' });
    return { rows, total: sorted.reduce((s, [, v]) => s + v, 0) };
  }, [inMonth]);

  const merchants = useMemo(() => {
    const map = new Map();
    inMonth.filter((t) => t.type === 'expense').forEach((t) => { const k = prettyMerchant(t.description); map.set(k, (map.get(k) || 0) + Math.abs(t.amount)); });
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [inMonth]);

  // A share of income only when this month's income is complete, above zero and at
  // least what was spent; otherwise say it in words.
  const spotlight = useMemo(() => {
    const m = merchants[0]; const c = cats.rows.filter((r) => r.label !== 'Other')[0];
    const top = m && (!c || m[1] >= c.value) ? { name: m[0], value: m[1] } : c ? { name: c.label, value: c.value } : null;
    const s = spotlightFor({ income, expense, top, coverage });
    if (s?.kind === 'share') {
      s.line = s.pct >= 40 ? 'That is a serious chunk of your income.'
        : s.pct >= 25 ? 'A big slice of what came in this month.'
        : s.pct >= 15 ? 'Worth keeping an eye on.' : 'Your biggest single drain this month.';
    }
    return s;
  }, [income, expense, merchants, cats, coverage]);

  const projection = useMemo(() => {
    if (!isCurrent || expense <= 0) return null;
    const now = new Date(); const day = now.getDate();
    const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    if (day < 3) return null;
    const projected = Math.round((expense / day) * dim);
    return { projected, pctIncome: incomeKnown ? Math.round((projected / income) * 100) : null };
  }, [isCurrent, expense, income, incomeKnown]);

  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => shiftMonth(month, -(5 - i))), [month]);
  const trend = useMemo(() => months.map((mk) => {
    const t = transactions.filter((x) => monthKey(x.date) === mk);
    const inc = t.filter((x) => x.type === 'income').reduce((s, x) => s + Math.abs(x.amount), 0);
    const exp = t.filter((x) => x.type === 'expense').reduce((s, x) => s + Math.abs(x.amount), 0);
    return inc - exp;
  }), [months, transactions]);

  // Identity engine (ported from mobile): the Voice, the Archetype, and the
  // clarity streak. All computed on-device from the user's own transactions.
  const voiceLines = useMemo(
    () => buildVoiceLines(transactions, income, month, fmtNaira),
    [transactions, income, month],
  );
  const archetype = useMemo(
    () => computeArchetype(transactions, income, month),
    [transactions, income, month],
  );

  const [voiceIdx, setVoiceIdx] = useState(0);
  useEffect(() => { setVoiceIdx(0); }, [month]);

  const [streak, setStreak] = useState(0);
  const [freezeSaved, setFreezeSaved] = useState(false);
  useEffect(() => { recordCheckin(); setStreak(getStreak()); setFreezeSaved(getStreakInfo().freezeUsedThisMonth); }, []);

  if (!transactions.length) {
    return <div className="empty-state"><h3>No insights yet</h3><p>Add or import some transactions to see where your money goes.</p></div>;
  }

  const monthNav = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button onClick={() => setMonth((m) => shiftMonth(m, -1))} className="icon-btn" style={btnStyle}>‹</button>
      <span style={{ color: 'var(--text-primary)', fontWeight: 700, minWidth: 140, textAlign: 'center' }}>{monthLabel(month)}</span>
      <button onClick={() => { if (!isCurrent) setMonth((m) => shiftMonth(m, 1)); }} disabled={isCurrent} style={{ ...btnStyle, opacity: isCurrent ? 0.4 : 1 }}>›</button>
    </div>
  );

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, color: 'var(--text-primary)' }}>Insights</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0' }}>Where your money went, and where it's heading.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <AccountSwitcher />
          {monthNav}
        </div>
      </div>

      <FeatureTip tipKey="screen:insights" title="Where your money went">This month by category, how it compares with last month, and who you send money to most. Use the month arrows to look back.</FeatureTip>
      <TopPeopleCard />

      {/* Financial report (C6) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 16, padding: '14px 18px', flexWrap: 'wrap' }}>
        <i className="fas fa-file-lines" style={{ fontSize: 26, color: 'var(--accent-primary)' }} aria-hidden="true"></i>
        <div style={{ flex: 1, minWidth: 200 }}>
          <strong style={{ color: 'var(--text-primary)' }}>Financial report</strong>
          <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>A shareable income &amp; spending summary for visa, rent or loan applications.</div>
        </div>
        <button onClick={() => downloadReport(6)} disabled={reportBusy}
          style={{ padding: '9px 16px', borderRadius: 10, border: 'none', background: 'var(--gradient-primary, var(--accent-primary))', color: '#fff', fontWeight: 700, cursor: reportBusy ? 'wait' : 'pointer' }}>
          {reportBusy ? 'Preparing…' : isPro ? 'Download PDF' : 'Download PDF · Plus'}
        </button>
      </div>

      {/* Better than last month (C5): only when earned */}
      {monthWin && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.4)', borderRadius: 16, padding: '14px 16px' }}>
          <i className="fas fa-arrow-trend-down" style={{ color: '#10b981' }} aria-hidden="true"></i>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>Better than last month</strong>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 2 }}>
              {monthWin.scope === 'category'
                ? `You've spent ${fmtNaira(monthWin.saved)} less on ${monthWin.category} than this time last month. Nice work.`
                : `Your spending is ${fmtNaira(monthWin.saved)} lower than the same stretch last month. Nice work.`}
            </div>
          </div>
        </div>
      )}

      {/* Bank charges this month (5.4) */}
      {bankCharges.total > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(245,158,11,0.09)', border: '1px solid rgba(245,158,11,0.4)', borderRadius: 16, padding: '14px 16px' }}>
          <i className="fas fa-circle-minus" style={{ color: '#f59e0b' }} aria-hidden="true"></i>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>{fmtNaira(bankCharges.total)} in bank charges this month</strong>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 2 }}>
              {bankCharges.count} fee{bankCharges.count === 1 ? '' : 's'}: SMS alerts, transfer charges, stamp duty and the like.
            </div>
          </div>
        </div>
      )}
      <ProPaywall open={paywall} feature="report" onClose={() => setPaywall(false)} />

      {/* Clarity streak + season chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {streak > 0 && (
          <span style={chipStyle}>
            <i className="fas fa-fire" style={{ fontSize: 16, color: '#f97316' }} aria-hidden="true"></i>
            {streak}-day clarity streak
          </span>
        )}
        {freezeSaved && (
          <span style={{ ...chipStyle, color: '#10b981', borderColor: '#10b981' }}>
            <i className="fas fa-snowflake" style={{ fontSize: 16, color: '#10b981' }} aria-hidden="true"></i>
            Streak saved: free freeze used
          </span>
        )}
        <span style={chipStyle}>
          <i className="fas fa-calendar-days" style={{ fontSize: 16, color: 'var(--accent-primary)' }} aria-hidden="true"></i>
          {seasonFor(month)}
        </span>
      </div>

      {/* Spotlight */}
      {spotlight && (
        <div style={{ background: 'color-mix(in srgb, var(--accent-primary) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--accent-primary) 40%, transparent)', borderRadius: 18, padding: 18 }}>
          <div style={{ color: 'var(--accent-primary)', fontSize: 12, fontWeight: 800, letterSpacing: 0.5, textTransform: 'uppercase' }}>Spotlight{isCurrent ? ' · this month' : ''}</div>
          <div style={{ color: 'var(--text-primary)', fontSize: 22, fontWeight: 700, lineHeight: 1.35, marginTop: 6 }}>
            {spotlight.kind === 'share' && <><span style={{ color: 'var(--accent-primary)', fontSize: 26, fontWeight: 900 }}>{spotlight.pct}%</span> of your income went to <span style={{ fontWeight: 900 }}>{spotlight.name}</span></>}
            {spotlight.kind === 'over' && <>You spent <span style={{ fontWeight: 900 }}>{fmtNaira(spotlight.spent)}</span> against <span style={{ fontWeight: 900 }}>{fmtNaira(spotlight.income)}</span> coming in {isCurrent ? 'so far this month' : 'that month'}</>}
            {spotlight.kind === 'spent' && <>Spending {isCurrent ? 'this month' : 'that month'}: <span style={{ fontWeight: 900 }}>{fmtNaira(spotlight.spent)}</span></>}
          </div>
          <div style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
            {spotlight.kind === 'share' && <>{fmtNaira(spotlight.value)} · {spotlight.line}</>}
            {spotlight.kind === 'over' && <>The biggest part went to {spotlight.name} ({fmtNaira(spotlight.value)}).</>}
            {spotlight.kind === 'spent' && <>Most of it went to {spotlight.name} ({fmtNaira(spotlight.value)}).{!coverage.complete ? ' Some days this month have no transactions yet, so we are not comparing it with your income.' : ''}</>}
          </div>
        </div>
      )}

      {/* The Voice - THE AUTOMONIE READ (tap to cycle) */}
      {voiceLines.length > 0 && (
        <div
          onClick={() => setVoiceIdx((i) => (i + 1) % voiceLines.length)}
          title="Tap to cycle"
          style={{ cursor: 'pointer', background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent-primary) 16%, transparent), color-mix(in srgb, var(--accent-primary) 4%, transparent))', border: '1px solid color-mix(in srgb, var(--accent-primary) 35%, transparent)', borderRadius: 18, padding: 18 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ color: 'var(--accent-primary)', fontSize: 12, fontWeight: 800, letterSpacing: 0.5, textTransform: 'uppercase' }}>The Automonie Read</div>
            <span style={{ ...toneChip, color: toneColor(voiceLines[voiceIdx].tone) }}>{voiceLines[voiceIdx].tone}</span>
          </div>
          <div style={{ color: 'var(--text-primary)', fontSize: 19, fontWeight: 650, lineHeight: 1.4, margin: '10px 0 12px' }}>
            {voiceLines[voiceIdx].text}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 5 }}>
              {voiceLines.map((_, i) => (
                <span key={i} style={{ width: i === voiceIdx ? 18 : 6, height: 6, borderRadius: 3, background: i === voiceIdx ? 'var(--accent-primary)' : 'var(--text-faint)', transition: 'width .2s' }} />
              ))}
            </div>
            <button onClick={(e) => { e.stopPropagation(); shareCardBtn(voiceCard(voiceLines[voiceIdx].text, '#139DA0', monthLabel(month)), e.currentTarget); }} style={shareBtn}>
              <i className="fas fa-arrow-up-from-bracket" style={{ fontSize: 16 }} aria-hidden="true"></i> Share
            </button>
          </div>
        </div>
      )}

      {/* Archetype - shareable money personality (no naira shown) */}
      {archetype && (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 16, padding: 18 }}>
          <div style={{ color: 'var(--text-faint)', fontSize: 12, fontWeight: 800, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 14 }}>This month, you are…</div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <span style={{ width: 56, height: 56, borderRadius: 16, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `color-mix(in srgb, ${archetype.archetype.color} 18%, transparent)` }}>
              <i className={`fas ${archetype.archetype.icon}`} style={{ fontSize: 30, color: archetype.archetype.color }} aria-hidden="true"></i>
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: 'var(--text-primary)', fontSize: 20, fontWeight: 800 }}>{archetype.archetype.name}</div>
              <div style={{ color: archetype.archetype.color, fontSize: 13, fontWeight: 600, marginTop: 2 }}>{archetype.archetype.tagline}</div>
            </div>
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5, marginTop: 12 }}>{archetype.archetype.blurb}</div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <button onClick={(e) => shareCardBtn(archetypeCard(archetype.archetype.key, archetype.archetype.color, archetype.signals, new Set(inMonth.map((t) => t.date)).size, monthLabel(month)), e.currentTarget)} style={shareBtn}>
              <i className="fas fa-arrow-up-from-bracket" style={{ fontSize: 16 }} aria-hidden="true"></i> Share
            </button>
          </div>
        </div>
      )}

      {/* Income vs Expense */}
      <Card title="Income vs Expense">
        <Bar label="Income" value={income} max={Math.max(income, expense, 1)} color="var(--income-color)" />
        <Bar label="Expense" value={expense} max={Math.max(income, expense, 1)} color="var(--expense-color)" />
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', marginTop: 12, paddingTop: 12 }}>
          <div><div style={dim}>Net</div><div style={{ ...big, color: net >= 0 ? 'var(--income-color)' : 'var(--expense-color)' }}>{net >= 0 ? '+' : '−'}{fmtNaira(Math.abs(net))}</div></div>
          <div style={{ textAlign: 'right' }}><div style={dim}>Savings rate</div><div style={{ ...big, color: (savingsRate ?? 0) >= 0 ? 'var(--income-color)' : 'var(--expense-color)' }} title={savingsRate == null ? (rawRate != null ? 'You spent more than came in' : 'Shown once this month’s income looks complete') : undefined}>{savingsRate == null ? '–' : `${savingsRate}%`}</div></div>
        </div>
        {projection && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', borderTop: '1px solid var(--border-color)', marginTop: 12, paddingTop: 12, color: 'var(--text-secondary)', fontSize: 14 }}>
            <i className="fas fa-arrow-trend-up" style={{ fontSize: 18 }} aria-hidden="true"></i>
            <span>On track for <strong style={{ color: 'var(--text-primary)' }}>{fmtNaira(projection.projected)}</strong> by month end{projection.pctIncome == null ? '' : projection.pctIncome > 100 ? ' (more than came in)' : ` (${projection.pctIncome}% of income)`}</span>
          </div>
        )}
      </Card>

      {/* Where it went */}
      <Card title="Where it went">
        {cats.rows.length === 0 ? <p style={{ color: 'var(--text-secondary)' }}>No expenses this month.</p> : cats.rows.map((r) => (
          <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0' }}>
            <span style={{ width: 12, height: 12, borderRadius: 4, background: r.color, flex: 'none' }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{r.label}</div>
              {income > 0 && <div style={{ color: 'var(--text-faint)', fontSize: 12 }}>{Math.round((r.value / income) * 100)}% of income</div>}
            </div>
            <div style={{ color: 'var(--text-faint)', fontSize: 13, width: 44, textAlign: 'right' }}>{Math.round((r.value / (cats.total || 1)) * 100)}%</div>
            <div style={{ color: 'var(--text-secondary)', fontWeight: 700, width: 96, textAlign: 'right' }}>{fmtNaira(r.value)}</div>
          </div>
        ))}
      </Card>

      {/* Top merchants */}
      {merchants.length > 0 && (
        <Card title="Top merchants">
          {merchants.map(([name, v], i) => (
            <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '7px 0' }}>
              <span style={{ width: 24, height: 24, borderRadius: 8, background: 'var(--bg-elevated, var(--secondary-bg))', color: 'var(--text-secondary)', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
              <div style={{ flex: 1, color: 'var(--text-primary)', fontWeight: 600 }}>{name}</div>
              {income > 0 && <div style={{ color: 'var(--text-faint)', fontSize: 12 }}>{Math.round((v / income) * 100)}% of income</div>}
              <div style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>{fmtNaira(v)}</div>
            </div>
          ))}
        </Card>
      )}

      {/* Net trend */}
      <Card title="Net trend · last 6 months">
        <AreaChart values={trend} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
          {months.map((mk) => <span key={mk} style={{ color: 'var(--text-faint)', fontSize: 11, flex: 1, textAlign: 'center' }}>{monthLabel(mk).slice(0, 3)}</span>)}
        </div>
      </Card>
    </div>
  );
}

const dim = { color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600 };
const big = { fontSize: 20, fontWeight: 800, marginTop: 2 };
const btnStyle = { width: 32, height: 32, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--card-bg)', color: 'var(--accent-primary)', cursor: 'pointer', fontSize: 18, lineHeight: 1 };
const chipStyle = { display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 999, padding: '5px 12px', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 };
const toneChip = { fontSize: 11, fontWeight: 800, letterSpacing: 0.5, textTransform: 'uppercase' };
const shareBtn = { display: 'inline-flex', alignItems: 'center', gap: 6, background: 'transparent', border: '1px solid var(--border-color)', borderRadius: 999, padding: '5px 12px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 13, fontWeight: 600 };

const toneColor = (tone) => ({ roast: '#f97316', praise: '#10b981', nudge: '#eab308', observe: 'var(--text-secondary)' }[tone] || 'var(--text-secondary)');

// Share a card as an IMAGE (native sheet on phones, a download on desktop). Never text. A voice line
// that quotes an amount has no card (voiceCard gives null), so nothing is sent.
async function shareCardBtn(card, btnEl) {
  if (!card) { if (btnEl) { const prev = btnEl.textContent; btnEl.textContent = 'This one has an amount, so it stays here'; setTimeout(() => { btnEl.textContent = prev; }, 2200); } return; }
  const prev = btnEl ? btnEl.textContent : '';
  if (btnEl) btnEl.textContent = 'Making your card...';
  const r = await shareCardImage(card, 'automonie-card.png');
  if (btnEl) { btnEl.textContent = r === 'saved' ? 'Card saved' : r === 'failed' ? 'Could not make your card' : prev; setTimeout(() => { btnEl.textContent = prev; }, 2200); }
}

function Bar({ label, value, max, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '6px 0' }}>
      <span style={{ color: 'var(--text-secondary)', fontSize: 13, width: 64 }}>{label}</span>
      <div style={{ flex: 1, height: 10, borderRadius: 6, background: 'var(--secondary-bg)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${(value / max) * 100}%`, background: color, borderRadius: 6 }} />
      </div>
      <span style={{ color, fontSize: 13, fontWeight: 700, width: 96, textAlign: 'right' }}>{fmtNaira(value)}</span>
    </div>
  );
}
