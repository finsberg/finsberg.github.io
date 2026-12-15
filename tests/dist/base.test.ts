import { describe, expect, it } from 'vitest';
import { distHas, loadPage } from './helpers';

describe('base layout', () => {
  it('home has nav with 6 links in order', () => {
    const links = loadPage('/').querySelectorAll('header nav a').map((a) => a.text.trim());
    expect(links).toEqual(['Research', 'Software', 'Publications', 'Talks', 'Supervision', 'CV']);
  });

  it('theme bootstrap script runs before paint', () => {
    const head = loadPage('/').querySelector('head')!;
    const inline = head.querySelectorAll('script').filter((s) => !s.getAttribute('src'));
    expect(inline.some((s) => s.text.includes("localStorage.getItem('theme')"))).toBe(true);
  });

  it('404 page exists', () => {
    expect(distHas('/404')).toBe(true);
  });
});
