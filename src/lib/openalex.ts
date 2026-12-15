// Publications from OpenAlex (by ORCID), normalized for the site.
// Pipeline: fetch (cached) → normalizeWork → dedupePreprints → assignSlugs → applyOverrides → sort.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load as yamlLoad } from 'js-yaml';
import { overridesFileSchema, type Overrides, PUB_KINDS } from '../content/schemas';
import { readCache, withCache } from './cache';

export type PubKind = (typeof PUB_KINDS)[number];
export type Publication = {
  id: string; doi: string | null; title: string; date: string; year: number; kind: PubKind;
  venue: string | null; authors: { name: string; isMe: boolean }[]; pdf: string | null; preprintUrl: string | null;
  citations: number; abstract: string | null; slug: string; featured: boolean; projects: string[]; code: string | null; url: string;
};
type Unslugged = Omit<Publication, 'slug'>;
export type { Overrides };

export const ME = { orcid: '0000-0003-3766-2393', authorIds: ['A5089294420'] };

const KIND: Record<string, PubKind> = {
  article: 'journal', 'software-paper': 'journal', review: 'journal', letter: 'journal',
  preprint: 'preprint', book: 'book', 'book-chapter': 'book',
  'conference-paper': 'conference', 'conference-abstract': 'conference', dissertation: 'thesis',
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function stripTags(s: string): string {
  return s
    .replace(/<\/?[a-z][\w:.-]*(?:\s[^<>]*)?\/?>/gi, '') // only real tags: "< 2 mm … > 97%" must survive
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export function rebuildAbstract(inv: Record<string, number[]> | null | undefined): string | null {
  if (!inv) return null;
  const words: string[] = [];
  for (const [word, positions] of Object.entries(inv)) for (const p of positions) words[p] = word;
  const text = words.filter((w) => w !== undefined).join(' ').trim();
  return text ? stripTags(text) : null;
}

const tail = (s: string | null | undefined) => (s ?? '').split('/').pop() ?? '';
const bareDoi = (doi: string | null | undefined) => (doi ? doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '') : null);

export function normalizeWork(w: any, me = ME): Unslugged | null {
  const kind = KIND[w?.type];
  if (!kind || !w.title) return null;
  const id = tail(w.id);
  const doi = bareDoi(w.doi);
  const date: string = w.publication_date ?? `${w.publication_year ?? 1970}-01-01`;
  const authors = (w.authorships ?? []).map((a: any) => ({
    name: stripTags(a.author?.display_name ?? ''),
    isMe: me.authorIds.includes(tail(a.author?.id)) || tail(a.author?.orcid) === me.orcid,
  })).filter((a: { name: string }) => a.name);
  return {
    id, doi, title: stripTags(w.title), date, year: Number(date.slice(0, 4)), kind,
    venue: w.primary_location?.source?.display_name ?? null,
    authors,
    pdf: w.best_oa_location?.pdf_url ?? null,
    preprintUrl: null,
    citations: w.cited_by_count ?? 0,
    abstract: rebuildAbstract(w.abstract_inverted_index),
    featured: false, projects: [], code: null,
    url: doi ? `https://doi.org/${doi}` : `https://openalex.org/${id}`,
  };
}

const words = (title: string) => new Set(title.toLowerCase().normalize('NFKC').split(/[^\p{L}\p{N}]+/u).filter(Boolean));
function similarity(a: string, b: string): number {
  const A = words(a), B = words(b);
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : inter / union;
}
const SAME = 0.9;

/** Fold each preprint into its published version (if any): published stays, gains `preprintUrl`. */
export function dedupePreprints<T extends Unslugged>(pubs: T[]): T[] {
  const published = pubs.filter((p) => p.kind !== 'preprint');
  const drop = new Set<T>();
  for (const pre of pubs.filter((p) => p.kind === 'preprint')) {
    const match = published.find((p) => similarity(p.title, pre.title) >= SAME);
    if (match) {
      match.preprintUrl ??= pre.url;
      match.citations = Math.max(match.citations, pre.citations);
      drop.add(pre);
    }
  }
  return pubs.filter((p) => !drop.has(p));
}

/** First three words (split on spaces and ASCII hyphens), lowercased; unique within `taken`. */
export function slugify(title: string, taken: Set<string>): string {
  const parts = title.toLowerCase().split(/[\s-]+/).map((w) => w.replace(/[^\p{L}\p{N}‐]/gu, '')).filter(Boolean);
  const base = parts.slice(0, 3).join('-') || 'publication';
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  taken.add(slug);
  return slug;
}

type Legacy = { slug: string; title: string; date?: string };

/** The old site's slug style: first three words (split on spaces/hyphens), punctuation dropped for comparison. */
const legacyKey = (s: string) => s.toLowerCase().split(/[\s-]+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).slice(0, 3).join('-');

function prefixMatch(p: Unslugged, l: Legacy): boolean {
  if (!l.date) return false;
  return Math.abs(p.year - Number(l.date.slice(0, 4))) <= 1 && legacyKey(p.title) === legacyKey(l.slug.replace(/-/g, ' '));
}

export function assignSlugs(pubs: Unslugged[], legacy: Legacy[], log: (m: string) => void = () => {}): Publication[] {
  const taken = new Set(legacy.map((l) => l.slug));
  const unused = new Set(legacy);
  const pinned = new Map<Unslugged, string>();
  // Pass 1: near-identical titles. Pass 2: same first three words within a year (titles edited between Scholar and OpenAlex).
  for (const p of pubs) {
    let best: Legacy | null = null;
    let score = SAME;
    for (const l of unused) {
      const s = similarity(p.title, l.title);
      if (s >= score) { best = l; score = s; }
    }
    if (best) { pinned.set(p, best.slug); unused.delete(best); }
  }
  for (const p of pubs) {
    if (pinned.has(p)) continue;
    const l = [...unused].find((l) => prefixMatch(p, l));
    if (l) { pinned.set(p, l.slug); unused.delete(l); }
  }
  for (const l of unused) log(`[publications] legacy slug not matched: ${l.slug}`);
  // New slugs are assigned oldest-first (then by id), so an existing paper keeps its URL when a newer one
  // with the same first three words appears, whatever order the API returns.
  const fresh = new Map<Unslugged, string>();
  [...pubs].filter((p) => !pinned.has(p))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .forEach((p) => fresh.set(p, slugify(p.title, taken)));
  return pubs.map((p) => ({ ...p, slug: pinned.get(p) ?? fresh.get(p)! }));
}

const overrideKey = (k: string) => (bareDoi(k) ?? k).toLowerCase();

export function applyOverrides(pubs: Publication[], { overrides, extra }: Overrides): Publication[] {
  const ov = new Map(Object.entries(overrides).map(([k, v]) => [overrideKey(k), v]));
  const taken = new Set(pubs.map((p) => p.slug));
  const all: Publication[] = [
    ...pubs,
    ...extra.map((e) => ({ ...e, year: Number(e.date.slice(0, 4)), slug: slugify(e.title, taken) })),
  ];
  const out: Publication[] = [];
  for (const p of all) {
    const o = ov.get(p.id.toLowerCase()) ?? (p.doi ? ov.get(p.doi.toLowerCase()) : undefined);
    if (o?.hide) continue;
    out.push({
      ...p,
      featured: o?.featured ?? p.featured,
      projects: o?.projects ?? p.projects,
      pdf: o?.pdf ?? p.pdf,
      code: o?.code ?? p.code,
      slug: o?.slug ?? p.slug,
    });
  }
  return out;
}

// ---------------------------------------------------------------- fetching

const API = 'https://api.openalex.org';
const SELECT = 'id,doi,title,publication_date,type,primary_location,best_oa_location,authorships,cited_by_count,abstract_inverted_index';

function withAuth(url: URL): URL {
  if (process.env.OPENALEX_API_KEY) url.searchParams.set('api_key', process.env.OPENALEX_API_KEY);
  if (process.env.OPENALEX_MAILTO) url.searchParams.set('mailto', process.env.OPENALEX_MAILTO);
  return url;
}

async function getJson(url: URL, fetchImpl: typeof fetch): Promise<any> {
  const res = await fetchImpl(withAuth(url), { headers: { 'user-agent': 'personal-website-build' } });
  if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
  return res.json();
}

/** Keep only the fields normalizeWork reads, so the committed cache stays small. */
export function trimWork(w: any): any {
  return {
    id: w.id, doi: w.doi ?? null, title: w.title ?? null, publication_date: w.publication_date ?? null, type: w.type,
    primary_location: w.primary_location
      ? { landing_page_url: w.primary_location.landing_page_url ?? null, source: w.primary_location.source ? { display_name: w.primary_location.source.display_name ?? null } : null }
      : null,
    best_oa_location: w.best_oa_location ? { pdf_url: w.best_oa_location.pdf_url ?? null } : null,
    authorships: (w.authorships ?? []).map((a: any) => ({ author: { id: a.author?.id ?? null, display_name: a.author?.display_name ?? null, orcid: a.author?.orcid ?? null } })),
    cited_by_count: w.cited_by_count ?? 0,
    abstract_inverted_index: w.abstract_inverted_index ?? null,
  };
}

async function fetchWorks(fetchImpl: typeof fetch): Promise<any[]> {
  const out: any[] = [];
  let cursor: string | null = '*';
  while (cursor) {
    const url = new URL(`${API}/works`);
    url.searchParams.set('filter', `author.orcid:${ME.orcid}`);
    url.searchParams.set('per_page', '200');
    url.searchParams.set('select', SELECT);
    url.searchParams.set('sort', 'publication_date:desc');
    url.searchParams.set('cursor', cursor);
    const page = await getJson(url, fetchImpl);
    out.push(...(page.results ?? []).map(trimWork));
    cursor = page.results?.length ? page.meta?.next_cursor ?? null : null;
  }
  if (out.length === 0) throw new Error('OpenAlex returned no works');
  return out;
}

interface GetOpts {
  fetchImpl?: typeof fetch; dir?: string; log?: (m: string) => void; memo?: boolean;
  legacy?: Legacy[]; overrides?: Overrides;
}

function loadOverrides(): Overrides {
  const raw = yamlLoad(readFileSync(join(process.cwd(), 'src/content/publications-overrides.yaml'), 'utf8')) ?? {};
  return overridesFileSchema.parse(raw);
}
function loadLegacy(): Legacy[] {
  return JSON.parse(readFileSync(join(process.cwd(), 'src/data/legacy-publications.json'), 'utf8'));
}

let memoPubs: Promise<Publication[]> | null = null;

/** All publications, newest first. Never throws on network errors (falls back to the committed cache). */
export function getPublications(opts: GetOpts = {}): Promise<Publication[]> {
  const useMemo = opts.memo ?? true;
  if (useMemo && memoPubs) return memoPubs;
  const fetchImpl = opts.fetchImpl ?? fetch;
  const log = opts.log ?? console.warn;
  const fetchChecked = async () => {
    const live = await fetchWorks(fetchImpl);
    const cached = readCache<any[]>('openalex-works', opts.dir);
    // A much shorter list than last time is almost certainly a partial/broken response: keep the cache.
    if (cached && live.length < cached.length * 0.8) throw new Error(`OpenAlex returned ${live.length} works, cache has ${cached.length}`);
    return live;
  };
  const run = withCache('openalex-works', fetchChecked, { fallback: [] as any[], dir: opts.dir, log }).then(({ data }) => {
    const normalized = data.map((w) => normalizeWork(w)).filter((p): p is Unslugged => p !== null);
    const slugged = assignSlugs(dedupePreprints(normalized), opts.legacy ?? loadLegacy(), log);
    return applyOverrides(slugged, opts.overrides ?? loadOverrides())
      .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  });
  if (useMemo) memoPubs = run;
  return run;
}

let memoStats: Promise<{ citations: number; hIndex: number }> | null = null;

export function getAuthorStats(opts: Pick<GetOpts, 'fetchImpl' | 'dir' | 'log' | 'memo'> = {}): Promise<{ citations: number; hIndex: number }> {
  const useMemo = opts.memo ?? true;
  if (useMemo && memoStats) return memoStats;
  const fetchImpl = opts.fetchImpl ?? fetch;
  const run = withCache(
    'openalex-author',
    async () => {
      const a = await getJson(new URL(`${API}/authors/orcid:${ME.orcid}`), fetchImpl);
      return { citations: a.cited_by_count ?? 0, hIndex: a.summary_stats?.h_index ?? 0 };
    },
    { fallback: { citations: 0, hIndex: 0 }, dir: opts.dir, log: opts.log },
  ).then((r) => r.data);
  if (useMemo) memoStats = run;
  return run;
}

/** Publications tagged (via overrides `projects:`) with a project id, newest first. */
export function projectPublications(pubs: Publication[], projectId: string): Publication[] {
  return pubs.filter((p) => p.projects.includes(projectId)).sort((a, b) => b.date.localeCompare(a.date));
}
