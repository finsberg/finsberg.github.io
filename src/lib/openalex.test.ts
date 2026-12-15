import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyOverrides, assignSlugs, dedupePreprints, getPublications, normalizeWork, rebuildAbstract, slugify, stripTags, trimWork, type Publication,
} from './openalex';

const sample = JSON.parse(readFileSync('tests/fixtures/openalex-works.sample.json', 'utf8'));
const works: any[] = sample.results;
const byId = (id: string) => works.find((w) => w.id.endsWith('/' + id));
const normalized = works.map((w) => normalizeWork(w)).filter((p) => p !== null);
const legacy = JSON.parse(readFileSync('src/data/legacy-publications.json', 'utf8'));
const base = (o: Partial<Publication> = {}): Publication => ({
  id: 'W1', doi: null, title: 'T', date: '2020-01-01', year: 2020, kind: 'journal', venue: null, authors: [], pdf: null,
  preprintUrl: null, citations: 0, abstract: null, slug: 't', featured: false, projects: [], code: null, url: 'https://x', ...o,
});

describe('openalex normalize', () => {
  it('drops software, dataset, erratum and peer-review', () => {
    const kept = new Set(normalized.map((p) => p.title));
    for (const w of works.filter((w) => ['software', 'dataset', 'erratum', 'peer-review'].includes(w.type))) {
      expect(normalizeWork(w), w.type).toBeNull();
      expect(kept.has(w.title)).toBe(false);
    }
  });

  it('maps kinds', () => {
    const kinds = Object.fromEntries(works.map((w) => [w.type, normalizeWork(w)?.kind ?? null]));
    expect(kinds).toMatchObject({
      article: 'journal', 'software-paper': 'journal', preprint: 'preprint', book: 'book', 'book-chapter': 'book',
      'conference-abstract': 'conference', dissertation: 'thesis',
    });
  });

  it('normalizes sparse work', () => {
    const p = normalizeWork(works.find((w) => w.doi === null && w.type === 'article'))!;
    expect(p.venue).toBeNull();
    expect(p.doi).toBeNull();
    expect(p.url).toMatch(/^https:\/\/openalex\.org\/W/);
    const conf = normalizeWork(works.find((w) => w.type === 'conference-abstract'))!;
    expect(conf.abstract).toBeNull();
    expect(conf.pdf).toBeNull();
    expect(JSON.stringify(normalized)).not.toContain('undefined');
  });

  it('strips tags from titles', () => {
    expect(stripTags('Effects of <i>in vivo</i> load')).toBe('Effects of in vivo load');
    expect(stripTags('H<sub>2</sub>O &amp; more')).toBe('H2O & more');
    expect(normalizeWork(byId('WSYNTH2'))!.title.startsWith('In vivo estimation')).toBe(true);
  });

  it('stripTags keeps comparison operators in text', () => {
    const t = 'error of < 2 mmand overlaps > 97%, p < 0.05 and q > 1';
    expect(stripTags(t)).toBe(t);
    expect(stripTags('a <mml:math><mml:mi>x</mml:mi></mml:math> b')).toBe('a x b');
  });

  it('rebuildAbstract orders words by position', () => {
    expect(rebuildAbstract({ b: [1], a: [0, 2] })).toBe('a b a');
    expect(rebuildAbstract(null)).toBeNull();
  });

  it('marks me by author id', () => {
    const p = normalized.find((p) => p.kind === 'thesis')!;
    expect(p.authors.filter((a) => a.isMe)).toHaveLength(1);
  });

  it('marks me by orcid when id differs', () => {
    const p = normalizeWork(byId('WSYNTH3'))!;
    expect(p.authors.filter((a) => a.isMe).map((a) => a.name)).toEqual([expect.stringContaining('Finsberg')]);
  });

  it('doi is a bare DOI and url the doi.org link', () => {
    const p = normalized.find((p) => p.venue === 'Science')!;
    expect(p.doi).toBe('10.1126/science.ads9412');
    expect(p.url).toBe('https://doi.org/10.1126/science.ads9412');
  });
});

describe('dedupe and slugs', () => {
  it('merges preprint into published', () => {
    const pubs = assignSlugs(normalized, []);
    const merged = dedupePreprints(pubs).filter((p) => p.title.startsWith('Mechanical load inhibits cancer growth'));
    expect(merged).toHaveLength(1);
    expect(merged[0].kind).toBe('journal');
    expect(merged[0].preprintUrl).toBe('https://doi.org/10.1101/2025.01.01.000001');
  });

  it('slugify dedupes collisions', () => {
    const taken = new Set<string>();
    expect(slugify('Mechanical load inhibits cancer growth', taken)).toBe('mechanical-load-inhibits');
    expect(slugify('Mechanical load inhibits tumours', taken)).toBe('mechanical-load-inhibits-2');
    expect(slugify('A study of the heart', new Set())).toBe('a-study-of');
    expect(slugify('Rødt hjerte: ÆØÅ', new Set())).toBe('rødt-hjerte-æøå');
  });

  it('new slugs do not depend on input order; the older paper keeps the base slug', () => {
    const older = base({ id: 'W10', title: 'A computational model of X', date: '2027-01-01', year: 2027 });
    const newer = base({ id: 'W20', title: 'A computational model of Y', date: '2028-01-01', year: 2028 });
    const slugOf = (pubs: Publication[], id: string) => pubs.find((p) => p.id === id)!.slug;
    for (const order of [[older, newer], [newer, older]]) {
      const out = assignSlugs(order, []);
      expect(slugOf(out, 'W10')).toBe('a-computational-model');
      expect(slugOf(out, 'W20')).toBe('a-computational-model-2');
    }
  });

  it('assignSlugs pins legacy slug by title', () => {
    const pubs = assignSlugs(normalized, legacy);
    expect(pubs.find((p) => p.title.startsWith('Statistical Atlas-Based Surrogate'))!.slug).toBe('statistical-atlas-based');
    expect(pubs.find((p) => p.title.startsWith('High‐resolution data assimilation'))!.slug).toBe('high‐resolution-data-assimilation');
    expect(new Set(pubs.map((p) => p.slug)).size).toBe(pubs.length);
  });
});

describe('legacy prefix matching', () => {
  const pub = (title: string, date: string) => ({ ...base({ title, date, year: Number(date.slice(0, 4)) }) });
  it('matches legacy slug by first three words within a year when titles differ', () => {
    const out = assignSlugs([pub('SMART: Spatial Modeling Algorithms for Reactions and Transport in biological cells', '2023-10-19')],
      [{ slug: 'smart-spatial-modeling', title: 'SMART: Spatial Modeling Algorithms for Reaction and Transport', date: '2023-12-06' }]);
    expect(out[0].slug).toBe('smart-spatial-modeling');
  });
  it('does not prefix-match across distant years', () => {
    const out = assignSlugs([pub('A computational study of the right ventricle', '2024-03-11')],
      [{ slug: 'a-computational-study', title: 'A computational study of something else', date: '2015-01-01' }]);
    expect(out[0].slug).toBe('a-computational-study-2');
  });
});

describe('trimWork', () => {
  it('keeps everything normalizeWork needs', () => {
    for (const w of works) expect(normalizeWork(trimWork(w))).toEqual(normalizeWork(w));
  });
  it('drops institution details from authorships', () => {
    const w = { ...works[0], authorships: [{ author: { id: 'x', display_name: 'n', orcid: null }, institutions: [{ id: 'i' }] }] };
    expect(trimWork(w).authorships[0]).toEqual({ author: { id: 'x', display_name: 'n', orcid: null } });
  });
});

describe('overrides', () => {
  const pubs = [base({ id: 'W1', doi: '10.1/a', slug: 'a' }), base({ id: 'W2', doi: '10.1/b', slug: 'b' }), base({ id: 'W3', slug: 'c' })];

  it('override hide removes item; featured sets flag; slug override wins', () => {
    const out = applyOverrides(pubs, {
      overrides: { '10.1/a': { hide: true }, W2: { featured: true, slug: 'bee', projects: ['identiphy'], code: 'https://c' } },
      extra: [],
    });
    expect(out.map((p) => p.id)).toEqual(['W2', 'W3']);
    expect(out[0]).toMatchObject({ featured: true, slug: 'bee', projects: ['identiphy'], code: 'https://c' });
  });

  it('override keys are case-insensitive and accept doi.org URLs', () => {
    const out = applyOverrides(pubs, { overrides: { 'https://doi.org/10.1/A': { hide: true } }, extra: [] });
    expect(out.map((p) => p.id)).toEqual(['W2', 'W3']);
  });

  it('extra entries are added with a slug', () => {
    const out = applyOverrides(pubs, {
      overrides: {},
      extra: [{ id: 'manual-1', doi: null, title: 'Hand added paper', date: '2021-05-01', kind: 'journal', venue: 'J', authors: [{ name: 'H. Finsberg', isMe: true }], pdf: null, preprintUrl: null, citations: 0, abstract: null, featured: false, projects: [], code: null, url: 'https://x' }],
    });
    expect(out.find((p) => p.id === 'manual-1')!.slug).toBe('hand-added-paper');
  });
});

describe('getPublications', () => {
  it('uses the cache when offline, sorted newest first, with no hidden items', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'oa-'));
    writeFileSync(join(dir, 'openalex-works.json'), JSON.stringify(works));
    const offline = (async () => { throw new Error('offline'); }) as typeof fetch;
    const pubs = await getPublications({ fetchImpl: offline, dir, log: () => {}, memo: false, legacy, overrides: { overrides: {}, extra: [] } });
    expect(pubs.length).toBeGreaterThan(5);
    const dates = pubs.map((p) => p.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });
});

import { projectPublications } from './openalex';
describe('projectPublications', () => {
  it('returns publications tagged with the project, newest first', () => {
    const pubs = [base({ id: 'a', date: '2020-01-01', projects: ['identiphy'] }), base({ id: 'b', date: '2022-01-01', projects: ['identiphy', 'x'] }), base({ id: 'c', projects: [] })];
    expect(projectPublications(pubs, 'identiphy').map((p) => p.id)).toEqual(['b', 'a']);
    expect(projectPublications(pubs, 'none')).toEqual([]);
  });
});

describe('getPublications partial response guard', () => {
  it('keeps the cache when the live result has far fewer works than the cache', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'oa-'));
    const kept = works.filter((w) => normalizeWork(w));
    writeFileSync(join(dir, 'openalex-works.json'), JSON.stringify(kept));
    const partial = (async () => new Response(JSON.stringify({ meta: { next_cursor: null }, results: kept.slice(0, 2) }), { status: 200 })) as typeof fetch;
    const pubs = await getPublications({ fetchImpl: partial, dir, log: () => {}, memo: false, legacy: [], overrides: { overrides: {}, extra: [] } });
    expect(pubs.length).toBeGreaterThan(5);
    expect(JSON.parse(readFileSync(join(dir, 'openalex-works.json'), 'utf8'))).toHaveLength(kept.length);
  });
});
