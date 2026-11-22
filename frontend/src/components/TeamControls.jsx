import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

// Admin, Round 13 Part F: announcements, feature flags, loader tips and the audit log in one
// place. Every call here is checked on the server (superadmin only); this page is only the form.
const AnnouncementComposer = lazy(() => import('./AnnouncementComposer'));
const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
const muted = { color: 'var(--text-secondary)', fontSize: '0.9rem' };
const input = { padding: '0.5rem 0.7rem', border: '1px solid var(--border-color, #cbd5e0)', borderRadius: 8, background: 'var(--bg-primary, transparent)', color: 'var(--text-primary)', font: 'inherit' };
const btn = { padding: '0.5rem 1rem', border: 'none', borderRadius: 8, background: 'var(--gradient-primary)', color: 'white', fontWeight: 600, cursor: 'pointer', minHeight: 44 };

function Flags({ flash }) {
  const [flags, setFlags] = useState(null);
  const load = useCallback(() => axios.get(`${API_URL}/api/admin/flags`, auth()).then((r) => setFlags(r.data.flags)).catch(() => flash('Could not load the flags.', 'error')), [flash]);
  useEffect(() => { load(); }, [load]);
  const save = async (f, patch) => {
    const next = { mode: f.mode, percent: f.percent, ...patch };
    try { await axios.put(`${API_URL}/api/admin/flags/${f.name}`, next, auth()); flash(`Saved ${f.name}. Phones pick it up the next time they open.`); load(); }
    catch (e) { flash(e.response?.data?.message || 'Could not save.', 'error'); }
  };
  if (!flags) return <p style={muted}>Loading...</p>;
  return (
    <div>
      <p style={muted}>Switch any Round 13 part off without a release. A percentage rollout uses a fixed bucket per person, so nobody flips in and out between app opens. Raising the percentage only adds people.</p>
      {flags.map((f) => (
        <div key={f.name} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', padding: '0.6rem 0', borderTop: '1px solid var(--border-color, #e2e8f0)' }}>
          <div style={{ flex: '1 1 260px' }}><b style={{ color: 'var(--text-primary)' }}>{f.name}</b><div style={muted}>{f.label}</div></div>
          <select aria-label={`${f.name} mode`} style={input} value={f.mode} onChange={(e) => save(f, { mode: e.target.value, percent: e.target.value === 'percent' ? (f.percent > 0 && f.percent < 100 ? f.percent : 10) : f.percent })}>
            <option value="on">On for everyone</option><option value="off">Off</option><option value="percent">On for a percentage</option>
          </select>
          {f.mode === 'percent' && (
            <label style={muted}>% <input type="number" min="0" max="100" style={{ ...input, width: 80 }} defaultValue={f.percent} onBlur={(e) => Number(e.target.value) !== f.percent && save(f, { percent: Number(e.target.value) })} /></label>
          )}
        </div>
      ))}
    </div>
  );
}

function Tips({ flash }) {
  const [tips, setTips] = useState(null);
  const [text, setText] = useState('');
  useEffect(() => { axios.get(`${API_URL}/api/admin/loader-tips`, auth()).then((r) => setTips(r.data.tips)).catch(() => flash('Could not load the tips.', 'error')); }, [flash]);
  const save = async (list) => {
    try { await axios.put(`${API_URL}/api/admin/loader-tips`, { tips: list }, auth()); setTips(list); flash('Saved. Phones use the new tips the next time they open.'); }
    catch (e) { flash(e.response?.data?.message || 'Could not save.', 'error'); }
  };
  if (tips === null) return (
    <div>
      <p style={muted}>No edited list yet, so phones use the 30 tips built into the app. To start editing, paste the tips you want, one per line. Keep at least 10, each under 120 characters, with no emoji, em dash or naira amount.</p>
      <textarea style={{ ...input, width: '100%', minHeight: 160 }} value={text} onChange={(e) => setText(e.target.value)} />
      <button style={{ ...btn, marginTop: 8 }} onClick={() => save(text.split('\n').map((t) => t.trim()).filter(Boolean).map((t, i) => ({ id: `e${String(i + 1).padStart(2, '0')}`, text: t, active: true })))}>Save as the tip list</button>
    </div>
  );
  return (
    <div>
      <p style={muted}>{tips.filter((t) => t.active !== false).length} active tips. A retired tip keeps its id.</p>
      {tips.map((t, i) => (
        <div key={t.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
          <input aria-label={`Tip ${t.id}`} style={{ ...input, flex: 1, opacity: t.active === false ? 0.5 : 1 }} value={t.text} maxLength={120} onChange={(e) => setTips(tips.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
          <label style={muted}><input type="checkbox" checked={t.active !== false} onChange={(e) => setTips(tips.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)))} /> Active</label>
        </div>
      ))}
      <button style={{ ...btn, background: 'transparent', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', marginRight: 8 }} onClick={() => setTips([...tips, { id: `n${Date.now().toString(36)}`, text: '', active: true }])}>Add a tip</button>
      <button style={btn} onClick={() => save(tips)}>Save tips</button>
    </div>
  );
}

function SavingsApps({ flash }) {
  const [list, setList] = useState(null);
  const [custom, setCustom] = useState(false);
  const load = useCallback(() => axios.get(`${API_URL}/api/admin/savings-apps`, auth()).then((r) => {
    setList(r.data.apps.map((a) => ({ ...a, namesText: (a.names || []).join(', '), sendersText: (a.senders || []).join(', ') }))); setCustom(!!r.data.custom);
  }).catch(() => flash('Could not load the list.', 'error')), [flash]);
  useEffect(() => { load(); }, [load]);
  const set = (i, patch) => setList(list.map((a, j) => (j === i ? { ...a, ...patch } : a)));
  const save = async () => {
    try {
      await axios.put(`${API_URL}/api/admin/savings-apps`, { apps: list.map((a) => ({ id: a.id, name: a.name, group: a.group, dollar: !!a.dollar, offersLoans: !!a.offersLoans, active: a.active !== false, names: a.namesText, senders: a.sendersText })) }, auth());
      flash('Saved. New alerts use the list within a minute. Rows already saved keep their kind until a rescan.'); load();
    } catch (e) { flash(e.response?.data?.message || 'Could not save.', 'error'); }
  };
  const reset = async () => {
    try { await axios.put(`${API_URL}/api/admin/savings-apps`, { apps: null }, auth()); flash('Back to the starting list.'); load(); }
    catch (e) { flash(e.response?.data?.message || 'Could not reset.', 'error'); }
  };
  if (!list) return <p style={muted}>Loading...</p>;
  return (
    <div>
      <p style={muted}>Money moved to these apps is not spending and money back is not income. Type the names as they appear in bank alerts, separated by commas (4 to 40 characters each; case and spaces do not matter). Apps that also lend, like Kuda, OPay and Palmpay, should list only their savings product names, never the bare brand. A credit that reads like a loan is never treated as savings. {custom ? 'You are using your own edited list.' : 'This is the starting list.'}</p>
      {list.map((a, i) => (
        <div key={a.id || i} style={{ padding: '0.6rem 0', borderTop: '1px solid var(--border-color, #e2e8f0)', opacity: a.active === false ? 0.55 : 1 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input aria-label="App name" style={{ ...input, flex: '1 1 160px' }} value={a.name} maxLength={40} onChange={(e) => set(i, { name: e.target.value })} />
            <select aria-label={`${a.name} group`} style={input} value={a.group} onChange={(e) => set(i, { group: e.target.value })}><option value="savings">Savings</option><option value="investment">Investment</option></select>
            <label style={muted}><input type="checkbox" checked={!!a.dollar} onChange={(e) => set(i, { dollar: e.target.checked })} /> Dollar platform</label>
            <label style={muted}><input type="checkbox" checked={!!a.offersLoans} onChange={(e) => set(i, { offersLoans: e.target.checked })} /> Also lends</label>
            <label style={muted}><input type="checkbox" checked={a.active !== false} onChange={(e) => set(i, { active: e.target.checked })} /> Active</label>
            <button style={{ ...btn, background: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color, #cbd5e0)' }} onClick={() => setList(list.filter((_, j) => j !== i))}>Remove</button>
          </div>
          <input aria-label={`${a.name} payment names`} placeholder="Payment names, comma separated" style={{ ...input, width: '100%', marginTop: 6 }} value={a.namesText} onChange={(e) => set(i, { namesText: e.target.value })} />
          <input aria-label={`${a.name} sender IDs`} placeholder="SMS or email sender IDs, comma separated" style={{ ...input, width: '100%', marginTop: 6 }} value={a.sendersText} onChange={(e) => set(i, { sendersText: e.target.value })} />
        </div>
      ))}
      <button style={{ ...btn, background: 'transparent', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', marginRight: 8 }} onClick={() => setList([...list, { id: '', name: '', group: 'savings', dollar: false, offersLoans: false, active: true, namesText: '', sendersText: '' }])}>Add an app</button>
      <button style={{ ...btn, marginRight: 8 }} onClick={save}>Save list</button>
      {custom && <button style={{ ...btn, background: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color, #cbd5e0)' }} onClick={reset}>Use the starting list</button>}
    </div>
  );
}

function Audit({ flash }) {
  const [data, setData] = useState(null);
  const load = useCallback((verify) => axios.get(`${API_URL}/api/admin/audit-log?limit=200${verify ? '&verify=1' : ''}`, auth()).then((r) => setData(r.data)).catch(() => flash('Could not load the log.', 'error')), [flash]);
  useEffect(() => { load(false); }, [load]);
  if (!data) return <p style={muted}>Loading...</p>;
  return (
    <div>
      <p style={muted}>Every announcement, flag and tip change, with who and when. Read only: nothing in the app edits or deletes an entry, and each entry is chained to the one before it.{' '}
        <button style={{ ...btn, minHeight: 36, padding: '0.25rem 0.75rem' }} onClick={() => load(true)}>Check the chain</button>
        {data.chain && <b style={{ marginLeft: 8, color: data.chain.ok ? 'var(--success, #38a169)' : 'var(--danger, #e53e3e)' }}>{data.chain.ok ? 'Chain intact.' : `Broken at entry ${data.chain.index + 1}: ${data.chain.reason}.`}</b>}
      </p>
      {data.items.length === 0 && <p style={muted}>Nothing logged yet.</p>}
      {data.items.map((e) => (
        <div key={e.id} style={{ padding: '0.5rem 0', borderTop: '1px solid var(--border-color, #e2e8f0)' }}>
          <div style={{ color: 'var(--text-primary)' }}>{e.summary || e.action}</div>
          <div style={muted}>{new Date(e.at).toLocaleString()} by {e.actorEmail || 'unknown'} ({e.action})</div>
        </div>
      ))}
    </div>
  );
}

export default function TeamControls() {
  const [sub, setSub] = useState('announcements');
  const [msg, setMsg] = useState(null);
  const flash = useCallback((text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000); }, []);
  return (
    <div>
      {msg && <div className={`message ${msg.type}`}>{msg.text}</div>}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {[['announcements', 'Announcements'], ['flags', 'Feature flags'], ['tips', 'Loader tips'], ['savings', 'Savings apps'], ['audit', 'Audit log']].map(([k, l]) => (
          <button key={k} onClick={() => setSub(k)} style={{ ...btn, background: sub === k ? 'var(--gradient-primary)' : 'transparent', color: sub === k ? 'white' : 'var(--text-primary)', border: sub === k ? 'none' : '1px solid var(--border-color, #cbd5e0)' }}>{l}</button>
        ))}
      </div>
      {sub === 'announcements' && <Suspense fallback={<p style={muted}>Loading...</p>}><AnnouncementComposer embedded /></Suspense>}
      {sub === 'flags' && <Flags flash={flash} />}
      {sub === 'tips' && <Tips flash={flash} />}
      {sub === 'savings' && <SavingsApps flash={flash} />}
      {sub === 'audit' && <Audit flash={flash} />}
    </div>
  );
}
