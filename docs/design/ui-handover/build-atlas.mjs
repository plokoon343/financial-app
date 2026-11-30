import fs from 'node:fs';
import path from 'node:path';
const SP = decodeURIComponent(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')));
const MOB = 'C:/Users/ChidumebiOnukogu/finpilot-mobile';
const screens = JSON.parse(fs.readFileSync(path.join(SP, 'screens.json'), 'utf8'));
const comps = JSON.parse(fs.readFileSync(path.join(SP, 'components.json'), 'utf8'));
const colorsSrc = fs.readFileSync(path.join(MOB, 'src/constants/colors.ts'), 'utf8');

function palette(name) {
  const i = colorsSrc.indexOf(`export const ${name} = {`);
  if (i < 0) return {};
  const body = colorsSrc.slice(i, colorsSrc.indexOf('\n};', i));
  const out = {};
  for (const m of body.matchAll(/^\s{2}([A-Za-z0-9_]+):\s*'([^']+)'/gm)) out[m[1]] = m[2];
  return out;
}
const themes = { Dark: palette('darkColors'), Light: palette('lightColors'), Teal: palette('tealColors') };
const radius = (colorsSrc.match(/export const radius = \{([^}]+)\}/) || [])[1] || '';

const data = { screens, comps, themes, radius };
const json = JSON.stringify(data);

const html = `<title>Automonie Screen Atlas</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;700&display=swap">
<style>
/* Layout: a single reading column for the briefing, then a full-width filterable catalogue. */
:root{
  --ink:#0d1b1a; --ink-soft:#4a5f5d; --ink-faint:#7c908e;
  --paper:#f6f8f7; --panel:#ffffff; --line:#dde5e3;
  --accent:#0f7f7f; --accent-soft:#e3f1ef; --warn:#a56a00; --good:#2e7d55;
  --font-body:'Inter',system-ui,-apple-system,sans-serif;
  --font-display:'Space Grotesk','Inter',system-ui,sans-serif;
  color-scheme:light;
}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){
  --ink:#eaf2f0; --ink-soft:#a3b5b3; --ink-faint:#7b8d8b;
  --paper:#0b1211; --panel:#131d1c; --line:#243130;
  --accent:#4fd1c0; --accent-soft:#17302e; --warn:#e2b25c; --good:#5fd39a; color-scheme:dark;
}}
:root[data-theme="dark"]{
  --ink:#eaf2f0; --ink-soft:#a3b5b3; --ink-faint:#7b8d8b;
  --paper:#0b1211; --panel:#131d1c; --line:#243130;
  --accent:#4fd1c0; --accent-soft:#17302e; --warn:#e2b25c; --good:#5fd39a; color-scheme:dark;
}
*{box-sizing:border-box}
body{background:var(--paper);color:var(--ink);font-family:var(--font-body);line-height:1.55;margin:0}
.wrap{max-width:1100px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:0}
h1,h2,h3{font-family:var(--font-display);text-wrap:balance;margin:0}
h1{font-size:clamp(1.8rem,4vw,2.6rem);letter-spacing:-0.02em}
h2{font-size:1.4rem;letter-spacing:-0.01em;margin-top:3rem}
h3{font-size:1.05rem;margin-top:1.6rem}
p{margin:.7rem 0;max-width:66ch}
ul{max-width:66ch}
li{margin:.3rem 0}
.eyebrow{font-size:.72rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--accent)}
.lede{font-size:1.05rem;color:var(--ink-soft);max-width:62ch}
header.top{padding-block:2.4rem 1.4rem;border-bottom:1px solid var(--line)}
.meta{display:flex;flex-wrap:wrap;gap:.5rem 1.4rem;font-size:.82rem;color:var(--ink-faint);margin-top:1rem}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:1rem 1.1rem}
.grid{display:grid;gap:12px}
.cols{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.sw{display:flex;align-items:center;gap:.6rem;font-size:.78rem;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.chip{width:26px;height:26px;border-radius:7px;border:1px solid var(--line);flex:0 0 auto}
.tabs{display:flex;gap:.4rem;flex-wrap:wrap;margin:.8rem 0}
.tab{font:inherit;font-size:.82rem;padding:.35rem .8rem;border-radius:99px;border:1px solid var(--line);background:transparent;color:var(--ink-soft);cursor:pointer}
.tab[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent);color:var(--ink)}
input[type=search]{font:inherit;width:100%;max-width:420px;padding:.55rem .8rem;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink)}
.cards{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));margin-top:1rem}
.card{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:.9rem 1rem;min-width:0}
.card h4{font-family:var(--font-display);font-size:1rem;margin:0 0 .15rem}
.route{font-family:ui-monospace,Menlo,monospace;font-size:.75rem;color:var(--accent)}
.kind{font-size:.68rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase;padding:.12rem .45rem;border-radius:4px;border:1px solid var(--line);color:var(--ink-faint)}
.kind.tab-k{color:var(--good);border-color:currentColor}
.kind.modal-k{color:var(--warn);border-color:currentColor}
.note{font-size:.84rem;color:var(--ink-soft);margin:.4rem 0}
.row{font-size:.78rem;color:var(--ink-soft);margin:.35rem 0;min-width:0;overflow-wrap:anywhere}
.row b{color:var(--ink);font-weight:600}
.tag{display:inline-block;font-size:.72rem;background:var(--accent-soft);color:var(--ink);border-radius:5px;padding:.1rem .4rem;margin:.1rem .18rem .1rem 0;font-family:ui-monospace,Menlo,monospace}
table{border-collapse:collapse;width:100%;font-size:.85rem}
th,td{text-align:left;padding:.45rem .6rem;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-faint)}
.scroll{overflow-x:auto}
footer{margin:3.5rem 0 2rem;padding-top:1.2rem;border-top:1px solid var(--line);font-size:.85rem;color:var(--ink-faint)}
.count{font-size:.8rem;color:var(--ink-faint)}
@media (prefers-reduced-motion:no-preference){.card{transition:border-color .15s}}
.card:hover{border-color:var(--accent)}
</style>
<div class="wrap">
<header class="top">
  <div class="eyebrow">Handover pack for a UI designer</div>
  <h1>Automonie Screen Atlas</h1>
  <p class="lede">Every screen in the Android app, pulled straight from the code on 30 November 2026: what each one is called, what sits on it, the words it says, the components it leans on and the endpoints behind it. Written so a designer who has never opened the repo can redesign it accurately.</p>
  <div class="meta"><span><b id="n-screens"></b> screens</span><span><b id="n-comps"></b> shared components</span><span>3 themes</span><span>Expo / React Native, Android first</span></div>
</header>

<h2>Read this first</h2>
<p>Automonie is a Nigerian personal finance app. It reads bank alert SMS and email, parses them with deterministic rules, and keeps a ledger the user never has to type into. The design job is not to invent a new product. It is to give the existing screens a system: a spacing scale, a type scale, a way of grouping things, and a button hierarchy. Those four are missing today, which is why the app reads as a stack of cards.</p>
<h3>What this pack contains, and what it does not</h3>
<ul>
  <li><b>Contains:</b> the full screen list with structure and real copy, the live colour tokens for all three themes, the component inventory, and the rules any redesign has to obey.</li>
  <li><b>Does not contain:</b> screenshots. There is no seeded test account on production yet, so nobody can log in and capture the app with real data. Treat the structure here as the source of truth and ask for photos of any specific screen you need to see.</li>
  <li><b>Regenerate it</b> any time from the repo: the extractor script that built this reads <code>src/app</code> and <code>src/screens</code> and emits the same JSON.</li>
</ul>

<h2>Rules a redesign has to obey</h2>
<div class="grid cols">
  <div class="panel"><h3 style="margin-top:0">Words</h3><p class="note">Naija English, short sentences. No emoji. No em dashes. Never the word "Transfer" as a row title. Trust copy has to be true in code: if the screen says the app cannot move money, the code must not be able to.</p></div>
  <div class="panel"><h3 style="margin-top:0">Money on screen</h3><p class="note">Every amount renders through one component, <code>Amount.tsx</code>, which also handles the privacy mode that hides figures. A design that draws an amount any other way breaks hide mode and the screen reader.</p></div>
  <div class="panel"><h3 style="margin-top:0">Three themes</h3><p class="note">Dark, Light and Teal all ship. Every surface needs values in all three, over a textured background. No design may assume a single ground.</p></div>
  <div class="panel"><h3 style="margin-top:0">Accessibility floors</h3><p class="note">Touch targets at least 44 px. Text contrast 4.5:1, non-text 3:1. Reduce motion honoured. TalkBack labels on everything. Colour never carries meaning alone.</p></div>
  <div class="panel"><h3 style="margin-top:0">Reality of the phones</h3><p class="note">Mid-range Android, expensive data, patchy network. The app is offline first: lists paint from cache and writes queue. Designs that need live data to look right will look broken.</p></div>
  <div class="panel"><h3 style="margin-top:0">What the owner wants fixed</h3><p class="note">Home and the You tab read as undifferentiated stacks. The transactions list loses its rhythm when a merchant name wraps. Buttons have no hierarchy, so the main action never stands out. Empty states pile up on a new account.</p></div>
</div>

<h2>Colour tokens, live from the code</h2>
<p>These are the real values the app ships today, not a proposal. The palette is not the problem; the system around it is. Radius tokens: <code id="radius"></code>. Type is Poppins throughout, with no formal scale: sizes are picked per component, mostly 11, 12, 13, 15 and 17.</p>
<div class="tabs" id="theme-tabs"></div>
<div class="grid cols" id="swatches"></div>

<h2>How the app is laid out</h2>
<p>Five tabs: <b>Home</b>, <b>Money</b> (the ledger), a centre <b>add</b> button, <b>Insights</b> and <b>Plan</b>, with the You tab reached from Home. Everything else is a stack screen pushed on top, or a modal sheet. The catalogue below marks which is which.</p>

<h2>The screens</h2>
<p class="count" id="count"></p>
<input type="search" id="q" placeholder="Search a screen, a component, an endpoint or a line of copy" aria-label="Search screens">
<div class="tabs" id="kind-tabs"></div>
<div class="cards" id="cards"></div>

<h2>Shared components</h2>
<p>The pieces the screens are assembled from. A redesign lands fastest when it is expressed as changes to these, because one change reaches every screen that uses it.</p>
<div class="scroll"><table id="comp-table"><thead><tr><th>Component</th><th>Exports</th><th>What it is for</th><th>Lines</th></tr></thead><tbody></tbody></table></div>

<h2>What to send back</h2>
<p>The build side of this is Claude Code working directly in the repo, so the most useful deliverable is a written spec rather than a picture. In order of value:</p>
<ol>
  <li>A <b>spacing scale</b> and a <b>type scale</b> as named tokens, with a rule saying which gap and which size belongs where.</li>
  <li>A <b>section pattern</b>: when a group of rows is a bounded card, when it is a plain region with a heading, and how much air separates two sections.</li>
  <li>A <b>button hierarchy</b>: primary, secondary, tertiary, quiet link and destructive, each with fill, border, height, radius, text weight and pressed state, plus a rule for how many primaries a screen may show.</li>
  <li>Per-screen layout rules for <b>Home</b>, <b>Money</b> and <b>You</b> first, since those carry the complaints.</li>
  <li>Anything visual that cannot be written as a rule: send it as a flat image or a Figma frame and name the screen it replaces.</li>
</ol>
<footer>Generated from the finpilot-mobile repository on 30 November 2026. Screen notes are the code's own comments. Copy lines are the exact strings the app renders.</footer>
</div>
<script id="atlas-data" type="application/json">${json.replace(/</g, '\\u003c')}</script>
<script>
(function(){
  var D = JSON.parse(document.getElementById('atlas-data').textContent);
  document.getElementById('n-screens').textContent = D.screens.length;
  document.getElementById('n-comps').textContent = D.comps.length;
  document.getElementById('radius').textContent = D.radius.replace(/\\s+/g,' ').trim();

  var names = Object.keys(D.themes), active = names[0];
  var tabs = document.getElementById('theme-tabs');
  names.forEach(function(n){
    var b = document.createElement('button');
    b.className='tab'; b.type='button'; b.textContent=n; b.setAttribute('aria-pressed', String(n===active));
    b.onclick=function(){ active=n; [].forEach.call(tabs.children,function(c){c.setAttribute('aria-pressed',String(c.textContent===n));}); paintSwatches(); };
    tabs.appendChild(b);
  });
  function paintSwatches(){
    var host = document.getElementById('swatches'); host.innerHTML='';
    var p = D.themes[active];
    Object.keys(p).forEach(function(k){
      var d = document.createElement('div'); d.className='sw';
      var c = document.createElement('span'); c.className='chip'; c.style.background = p[k];
      var t = document.createElement('span'); t.textContent = k + '  ' + p[k];
      d.appendChild(c); d.appendChild(t); host.appendChild(d);
    });
  }
  paintSwatches();

  var kinds = ['all','tab','stack','modal'], kind='all', q='';
  var ktabs = document.getElementById('kind-tabs');
  kinds.forEach(function(k){
    var b=document.createElement('button'); b.className='tab'; b.type='button';
    b.textContent = k==='all' ? 'All' : k==='tab' ? 'Tabs' : k==='stack' ? 'Stack screens' : 'Modal sheets';
    b.setAttribute('aria-pressed', String(k===kind));
    b.onclick=function(){ kind=k; [].forEach.call(ktabs.children,function(c,i){c.setAttribute('aria-pressed',String(kinds[i]===k));}); render(); };
    ktabs.appendChild(b);
  });
  document.getElementById('q').addEventListener('input', function(e){ q = e.target.value.toLowerCase(); render(); });

  function list(label, arr, mono){
    if(!arr || !arr.length) return '';
    var body = mono ? arr.map(function(x){ return '<span class="tag">'+esc(x)+'</span>'; }).join('') : esc(arr.join(' · '));
    return '<div class="row"><b>'+label+'</b> '+body+'</div>';
  }
  function esc(s){ return String(s).replace(/[&<>]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; }); }

  function render(){
    var host = document.getElementById('cards'); host.innerHTML='';
    var shown = D.screens.filter(function(s){
      if (kind!=='all' && s.presentation!==kind) return false;
      if (!q) return true;
      return JSON.stringify(s).toLowerCase().indexOf(q) > -1;
    });
    document.getElementById('count').textContent = shown.length + ' of ' + D.screens.length + ' screens shown.';
    shown.forEach(function(s){
      var d = document.createElement('div'); d.className='card';
      var k = s.presentation==='tab' ? 'tab-k' : s.presentation==='modal' ? 'modal-k' : '';
      d.innerHTML =
        '<div style="display:flex;justify-content:space-between;gap:.5rem;align-items:baseline"><h4>'+esc(s.title || s.route)+'</h4><span class="kind '+k+'">'+esc(s.presentation)+'</span></div>'+
        '<div class="route">'+esc(s.route)+'  ·  '+esc(s.file)+'  ·  '+s.lines+' lines</div>'+
        (s.note ? '<p class="note">'+esc(s.note)+'</p>' : '') +
        list('Headings', s.headings) +
        list('Buttons', s.buttons) +
        (s.empties && s.empties.length ? '<div class="row"><b>Empty state</b> '+esc(s.empties.join(' | '))+'</div>' : '') +
        (s.copy && s.copy.length ? '<div class="row"><b>Copy</b> '+esc(s.copy.slice(0,4).join(' | '))+'</div>' : '') +
        list('Components', s.components, true) +
        list('Endpoints', s.api, true);
      host.appendChild(d);
    });
  }
  render();

  var tb = document.querySelector('#comp-table tbody');
  D.comps.slice().sort(function(a,b){ return a.file.localeCompare(b.file); }).forEach(function(c){
    var tr = document.createElement('tr');
    tr.innerHTML = '<td><code>'+esc(c.file)+'</code></td><td>'+esc((c.exports||[]).join(', '))+'</td><td>'+esc(c.note||'')+'</td><td>'+c.lines+'</td>';
    tb.appendChild(tr);
  });
})();
</script>`;

fs.writeFileSync(path.join(SP, 'atlas.html'), html);
console.log('wrote atlas.html', (html.length / 1024).toFixed(0) + 'KB', 'screens', screens.length, 'themes', Object.keys(themes).map((t) => t + ':' + Object.keys(themes[t]).length).join(' '));
