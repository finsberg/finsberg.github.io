// One-off: capture every URL of the old Jekyll site, plus legacy publication slugs,
// before the Jekyll sources are removed. Reads frontmatter line-by-line because
// several generated _publications files contain invalid YAML (`authors:':`).
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

const TEMPLATE_PAGES = new Set([
  '/archive-layout-with-content', '/categories', '/tags', '/collection-archive',
  '/page-archive', '/non-menu-page', '/sitemap', '/404.html',
]);

function frontmatter(file) {
  const text = readFileSync(file, 'utf8');
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  const fm = { redirect_from: [] };
  if (!m) return fm;
  let inRedirects = false;
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (kv) {
      inRedirects = kv[1] === 'redirect_from';
      if (!inRedirects) fm[kv[1]] = unquote(kv[2]);
      continue;
    }
    const item = line.match(/^\s*-\s*(.+)$/);
    if (inRedirects && item) fm.redirect_from.push(unquote(item[1]));
  }
  return fm;
}
const unquote = (s) => s.trim().replace(/^(['"])(.*)\1$/, '$2');
const norm = (u) => {
  let p = u.trim();
  if (!p.startsWith('/')) p = '/' + p;
  return p === '/' ? p : p.replace(/\/+$/, '');
};

const urls = new Set();
for (const f of readdirSync('_pages')) {
  const fm = frontmatter(join('_pages', f));
  if (fm.permalink) urls.add(norm(fm.permalink));
  fm.redirect_from.forEach((r) => urls.add(norm(r)));
}
const pubs = [];
for (const col of ['talks', 'teaching', 'publications', 'projects', 'softwares']) {
  const dir = '_' + col;
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) {
    const fm = frontmatter(join(dir, f));
    const url = norm(fm.permalink || `/${col}/${basename(f, extname(f))}`);
    urls.add(url);
    if (col === 'publications') {
      pubs.push({ slug: url.replace(/^\/publication\//, ''), title: fm.title ?? '', date: fm.date ?? '' });
    }
  }
}
for (const f of execSync('git ls-files assets/presentations images', { encoding: 'utf8' }).split('\n').filter(Boolean)) {
  urls.add('/' + f);
}
for (const t of TEMPLATE_PAGES) urls.delete(t);

writeFileSync('tests/fixtures/legacy-urls.txt', [...urls].sort().join('\n') + '\n');
pubs.sort((a, b) => a.slug.localeCompare(b.slug));
writeFileSync('src/data/legacy-publications.json', JSON.stringify(pubs, null, 2) + '\n');
console.log(`${urls.size} urls, ${pubs.length} publications`);
