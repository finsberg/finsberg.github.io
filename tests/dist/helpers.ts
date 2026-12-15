import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';

export const DIST = join(process.cwd(), 'dist');

function candidates(urlPath: string): string[] {
  const clean = decodeURI(urlPath).split('#')[0].replace(/\/+$/, '');
  if (clean === '') return [join(DIST, 'index.html')];
  return [join(DIST, clean, 'index.html'), join(DIST, clean + '.html'), join(DIST, clean)];
}

export function resolvePage(urlPath: string): string | null {
  return candidates(urlPath).find((p) => existsSync(p) && !p.endsWith('/')) ?? null;
}

export function distHas(urlPath: string): boolean {
  return resolvePage(urlPath) !== null;
}

export function loadPage(urlPath: string): HTMLElement {
  const file = resolvePage(urlPath);
  if (!file) throw new Error(`No built page for ${urlPath}`);
  return parse(readFileSync(file, 'utf8'));
}

export function pageText(urlPath: string): string {
  const root = loadPage(urlPath);
  root.querySelectorAll('script,style').forEach((n) => n.remove());
  return root.text;
}
