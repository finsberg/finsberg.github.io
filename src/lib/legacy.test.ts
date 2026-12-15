import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const urls = readFileSync('tests/fixtures/legacy-urls.txt', 'utf8').split('\n').filter(Boolean);
const pubs: { slug: string; title: string; date: string }[] = JSON.parse(readFileSync('src/data/legacy-publications.json', 'utf8'));

describe('legacy capture', () => {
  it('legacy-urls has expected entries', () => {
    for (const u of [
      '/', '/about', '/about.html', '/publications', '/talks', '/teaching', '/projects', '/software', '/cv', '/resume',
      '/supervision', '/md', '/supervision.html', '/nmp', '/nmp.html', '/talks/2024-06-06', '/teaching/2023-in1910',
      '/softwares/simcardems', '/projects/cardiac_trauma', '/publication/high‐resolution-data-assimilation',
      '/assets/presentations/cardiac-modeling.pdf', '/images/profile.jpg',
    ]) expect(urls, u).toContain(u);
  });

  it('legacy-urls are sorted, unique, without trailing slash', () => {
    expect([...new Set(urls)].sort()).toEqual(urls);
    expect(urls.filter((u) => u !== '/' && u.endsWith('/'))).toEqual([]);
  });

  it('legacy-publications has 37 entries with unique slugs', () => {
    expect(pubs).toHaveLength(37);
    expect(new Set(pubs.map((p) => p.slug)).size).toBe(37);
  });
});
