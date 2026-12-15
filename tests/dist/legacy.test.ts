import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DIST, distHas, loadPage } from './helpers';

const urls = readFileSync('tests/fixtures/legacy-urls.txt', 'utf8').split('\n').filter(Boolean);

describe('legacy URLs', () => {
  it('every old URL resolves in dist', () => {
    const missing = urls.filter((u) => !distHas(u) && !existsSync(join(DIST, decodeURI(u))));
    expect(missing).toEqual([]);
  });

  it('redirect pages point at pages that exist', () => {
    for (const u of urls) {
      if (/\.(pdf|png|jpg|ico|json|webmanifest)$/.test(u) || !distHas(u)) continue;
      const meta = loadPage(u).querySelector('meta[http-equiv="refresh"]');
      if (!meta) continue;
      const target = meta.getAttribute('content')!.replace(/^\d+;\s*url=/i, '');
      expect(distHas(target), `${u} → ${target}`).toBe(true);
    }
  });
});
