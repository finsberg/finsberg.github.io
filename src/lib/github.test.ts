import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fetchRepo, getRepos } from './github';

const sample = JSON.parse(readFileSync('tests/fixtures/github-repo.sample.json', 'utf8'));
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const release = { tag_name: 'v0.6.0', published_at: '2026-11-30T10:00:00Z', html_url: 'https://github.com/finsberg/fenicsx-beat/releases/tag/v0.6.0' };

function fakeFetch(opts: { release?: boolean; status?: number; seen?: Request[] } = {}): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    opts.seen?.push(req);
    if (opts.status) return json({ message: 'API rate limit exceeded' }, opts.status);
    if (req.url.endsWith('/releases/latest')) return opts.release ? json(release) : json({ message: 'Not Found' }, 404);
    return json(sample);
  }) as typeof fetch;
}

describe('github', () => {
  it('maps repo fields', async () => {
    const info = await fetchRepo('finsberg/fenicsx-beat', { fetchImpl: fakeFetch({ release: true }) });
    expect(info).toEqual({
      repo: 'finsberg/fenicsx-beat', url: 'https://github.com/finsberg/fenicsx-beat',
      description: 'Cardiac Electrophysiology solver in FEniCSx', stars: 15,
      homepage: 'https://finsberg.github.io/fenicsx-beat/', pushedAt: '2026-12-15T13:38:47Z',
      latestRelease: { tag: 'v0.6.0', date: '2026-11-30T10:00:00Z', url: release.html_url },
    });
  });

  it('no release → latestRelease null', async () => {
    const info = await fetchRepo('finsberg/fenicsx-beat', { fetchImpl: fakeFetch() });
    expect(info.latestRelease).toBeNull();
  });

  it('sends bearer token when given', async () => {
    const seen: Request[] = [];
    await fetchRepo('finsberg/fenicsx-beat', { fetchImpl: fakeFetch({ seen }), token: 'tok' });
    expect(seen.every((r) => r.headers.get('authorization') === 'Bearer tok')).toBe(true);
  });

  it('empty homepage string becomes null', async () => {
    const f = (async () => json({ ...sample, homepage: '' })) as typeof fetch;
    expect((await fetchRepo('a/b', { fetchImpl: f })).homepage).toBeNull();
  });

  it('rate-limit 403 falls back', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gh-'));
    const cached = { 'a/b': { repo: 'a/b', url: 'https://github.com/a/b', description: 'd', stars: 1, homepage: null, pushedAt: '2026-01-01T00:00:00Z', latestRelease: null } };
    writeFileSync(join(dir, 'github.json'), JSON.stringify(cached));
    const res = await getRepos(['a/b'], { fetchImpl: fakeFetch({ status: 403 }), dir, log: () => {}, memo: false });
    expect(res).toEqual(cached);
  });
});

describe('getRepos partial failure', () => {
  it('one failing repo keeps the others live and uses its cached entry', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gh-'));
    const old = { repo: 'gone/x', url: 'https://github.com/gone/x', description: 'old', stars: 3, homepage: null, pushedAt: '2025-01-01T00:00:00Z', latestRelease: null };
    writeFileSync(join(dir, 'github.json'), JSON.stringify({ 'gone/x': old }));
    const f = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('gone/x')) return json({ message: 'Not Found' }, 404);
      if (url.endsWith('/releases/latest')) return json({}, 404);
      return json(sample);
    }) as typeof fetch;
    const res = await getRepos(['finsberg/fenicsx-beat', 'gone/x'], { fetchImpl: f, dir, log: () => {}, memo: false });
    expect(res['finsberg/fenicsx-beat'].stars).toBe(15);
    expect(res['gone/x']).toEqual(old);
  });

  it('one failing repo without cache entry is omitted, others still returned', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gh-'));
    const f = (async (input: RequestInfo | URL) => String(input).includes('gone/x') ? json({}, 404) : String(input).endsWith('/latest') ? json({}, 404) : json(sample)) as typeof fetch;
    const res = await getRepos(['finsberg/fenicsx-beat', 'gone/x'], { fetchImpl: f, dir, log: () => {}, memo: false });
    expect(Object.keys(res)).toEqual(['finsberg/fenicsx-beat']);
  });
});
