import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { withCache } from './cache';

const tmp = () => mkdtempSync(join(tmpdir(), 'cache-'));

describe('withCache', () => {
  it('writes cache on success', async () => {
    const dir = tmp();
    const res = await withCache('x', async () => ({ b: 2, a: 1 }), { fallback: { b: 0, a: 0 }, dir });
    expect(res).toEqual({ data: { b: 2, a: 1 }, source: 'live' });
    expect(JSON.parse(readFileSync(join(dir, 'x.json'), 'utf8'))).toEqual({ a: 1, b: 2 });
  });

  it('falls back to cache on fetch error', async () => {
    const dir = tmp();
    writeFileSync(join(dir, 'x.json'), JSON.stringify({ cached: true }));
    const log = vi.fn();
    const res = await withCache('x', async () => { throw new Error('offline'); }, { fallback: {}, dir, log });
    expect(res).toEqual({ data: { cached: true }, source: 'cache' });
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toContain('[cache:x] using cached data: offline');
  });

  it('returns fallback when no cache and error', async () => {
    const res = await withCache('x', async () => { throw new Error('down'); }, { fallback: [], dir: tmp(), log: () => {} });
    expect(res).toEqual({ data: [], source: 'fallback' });
  });
});
