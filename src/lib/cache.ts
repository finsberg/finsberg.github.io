import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const CACHE_DIR = join(process.cwd(), 'src', 'data', 'cache');

export interface CacheOptions<T> {
  fallback: T;
  dir?: string;
  log?: (msg: string) => void;
}

export type CacheSource = 'live' | 'cache' | 'fallback';

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]));
  }
  return value;
}

/** Read `<dir>/<name>.json`, or null if absent/unreadable. */
export function readCache<T>(name: string, dir: string = CACHE_DIR): T | null {
  try {
    return JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8')) as T;
  } catch {
    return null;
  }
}

/**
 * Run `fetcher`; on success persist the result as `<dir>/<name>.json` (stable key order) and return it.
 * On any error return the cached copy, or `fallback` if there is none. Never throws.
 */
export async function withCache<T>(
  name: string,
  fetcher: () => Promise<T>,
  { fallback, dir = CACHE_DIR, log = console.warn }: CacheOptions<T>,
): Promise<{ data: T; source: CacheSource }> {
  const file = join(dir, `${name}.json`);
  try {
    const data = await fetcher();
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(sortKeys(data), null, 2) + '\n');
    return { data, source: 'live' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (existsSync(file)) {
      log(`[cache:${name}] using cached data: ${msg}`);
      return { data: JSON.parse(readFileSync(file, 'utf8')) as T, source: 'cache' };
    }
    log(`[cache:${name}] no cached data, using empty fallback: ${msg}`);
    return { data: fallback, source: 'fallback' };
  }
}
