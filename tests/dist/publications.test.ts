import { describe, expect, it } from 'vitest';
import { loadPage, pageText } from './helpers';

describe('/publications/', () => {
  const page = loadPage('/publications/');
  const items = page.querySelectorAll('li.pub');

  it('groups by year, newest first', () => {
    const years = page.querySelectorAll('h2.year').map((h) => Number(h.text.trim()));
    expect(years.length).toBeGreaterThan(5);
    expect([...years].sort((a, b) => b - a)).toEqual(years);
  });

  it('has filter buttons only for kinds present, in fixed order', () => {
    const labels = page.querySelectorAll('.filters button').map((b) => b.text.trim());
    expect(labels[0]).toBe('All');
    const order = ['All', 'Journal', 'Preprint', 'Book', 'Conference', 'Thesis'];
    expect(labels.every((l) => order.includes(l))).toBe(true);
    expect(labels).toEqual(order.filter((l) => labels.includes(l)));
    for (const l of labels.slice(1)) expect(page.querySelector(`li.pub[data-kind="${l.toLowerCase()}"]`), l).not.toBeNull();
  });

  it('has a search input', () => {
    expect(page.querySelector('input[type="search"]')).not.toBeNull();
  });

  it('every item has lowercase search text and Henrik in <strong>', () => {
    expect(items.length).toBeGreaterThan(30);
    for (const li of items) {
      expect(li.getAttribute('data-search')).toBe(li.getAttribute('data-search')!.toLowerCase());
      expect(li.querySelector('.authors strong'), li.querySelector('.title')!.text).not.toBeNull();
    }
  });

  it('shows no undefined/null text and no software/dataset records', () => {
    const text = pageText('/publications/');
    expect(text).not.toMatch(/\bundefined\b|\bnull\b|NaN/);
    expect(items.some((li) => li.querySelector('.title')!.text.startsWith('ComputationalPhysiology/'))).toBe(false);
  });

  it('shows citation stats', () => {
    expect(page.querySelector('.stats')!.text).toMatch(/\d+ citations · h-index \d+/);
  });
});

describe('/publication/<slug>', () => {
  it('legacy slug page exists with abstract and title', () => {
    const p = loadPage('/publication/statistical-atlas-based');
    expect(p.querySelector('title')!.text).toContain('Statistical Atlas-Based Surrogate Model');
    expect(p.querySelector('.abstract')!.text.length).toBeGreaterThan(100);
  });

  it('Unicode-hyphen legacy slug page exists', () => {
    expect(loadPage('/publication/high‐resolution-data-assimilation').querySelector('h1')!.text).toContain('High‐resolution');
  });
});
