import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.tsx')) files.push(p); } };
walk(path.join(root, 'src/app'));
walk(path.join(root, 'src/screens'));
const layout = fs.readFileSync(path.join(root, 'src/app/_layout.tsx'), 'utf8');
const modal = new Set([...layout.matchAll(/name="([^"]+)"\s+options=\{\{[^}]*presentation:\s*'modal'/g)].map((m) => m[1]));
const uniq = (a) => [...new Set(a)];
const out = [];
for (const f of files) {
  const rel = f.slice(root.length + 1).split(path.sep).join('/');
  if (rel.endsWith('_layout.tsx')) continue;
  const s = fs.readFileSync(f, 'utf8');
  const route = rel.replace('src/screens/', 'screen:').replace('src/app/', '').replace(/\.tsx$/, '').replace('(tabs)/', '').replace(/\/index$/, '');
  const titles = [...s.matchAll(/<(Screen|Header|ScreenHeader|SheetHeader)[^>]*?title="([^"]+)"/gs)].map((m) => m[2]);
  const anyTitle = [...s.matchAll(/title="([^"]+)"/g)].map((m) => m[1]);
  const buttons = uniq([...s.matchAll(/<Button[^>]*?title="([^"]+)"/gs)].map((m) => m[1]));
  const empties = [...s.matchAll(/<EmptyState[^>]*?title="([^"]+)"[^>]*?message="([^"]+)"/gs)].map((m) => `${m[1]} / ${m[2]}`);
  const comps = uniq([...s.matchAll(/from '@\/components\/([A-Za-z0-9_]+)'/g)].map((m) => m[1]));
  const libs = uniq([...s.matchAll(/from '@\/lib\/([A-Za-z0-9_]+)'/g)].map((m) => m[1]));
  const api = uniq([...s.matchAll(/api\.(get|post|put|delete)<?[^(]*\(\s*[`'"]([^`'"]+)/g)].map((m) => `${m[1].toUpperCase()} ${m[2]}`));
  const copy = uniq([...s.matchAll(/>\s*([A-Z][^<>{}\n]{18,120}?)\s*</g)].map((m) => m[1].trim()).filter((t) => !t.includes('=')));
  const headings = uniq([...s.matchAll(/styles\.(?:h1|h2|title|sectionTitle|heading|label)[^}]*\}>\s*([^<>{]{3,60})</g)].map((m) => m[1].trim()));
  const firstComment = (s.match(/^\/\/ ([\s\S]{0,500}?)(?:\n(?!\/\/)|$)/m) || [])[1] || '';
  out.push({
    route, file: rel, lines: s.split('\n').length,
    title: titles[0] || anyTitle[0] || '',
    presentation: modal.has(route) ? 'modal' : (rel.includes('(tabs)') ? 'tab' : 'stack'),
    note: firstComment.replace(/\n\/\/ ?/g, ' ').trim().slice(0, 300),
    headings: headings.slice(0, 12), buttons: buttons.slice(0, 12), empties, components: comps, libs: libs.slice(0, 14), api: api.slice(0, 10),
    copy: copy.slice(0, 10),
  });
}
out.sort((a, b) => a.route.localeCompare(b.route));
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log(out.length, 'screens');
