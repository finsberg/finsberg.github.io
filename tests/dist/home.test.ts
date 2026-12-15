import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers';

describe('homepage', () => {
  const page = loadPage('/');
  it('sections in agreed order', () => {
    expect(page.querySelectorAll('main section > .section-head h2').map((h) => h.text.trim())).toEqual([
      'Software', 'Recent publications', 'Research projects', 'Recent talks',
    ]);
  });
  it('software rows show the agreed featured packages', () => {
    const row = (id: string) => page.querySelectorAll(`#home-software #${id} .sw-card h3`).map((h) => h.text.trim());
    expect(row('tissue')).toEqual(['fenicsx-pulse', 'fenicsx-beat', 'simcardemsx']);
    expect(row('single-cell')).toEqual(['odezoo', 'gotranx', 'crossbridge']);
    expect(row('fenics')).toEqual(['scifem', 'io4dolfinx', 'dolfinx-adjoint']);
    expect(row('heart-on-chip')).toEqual(['mps', 'mps-motion']);
  });
  it('tissue "Also" line lists the rest', () => {
    const also = page.querySelector('#home-software #tissue .also')!.text;
    for (const n of ['fenicsx-ldrb', 'cardiac-geometriesx', 'cardiac-coordinates', 'ukb-atlas']) expect(also).toContain(n);
  });
  it('shows 5 publications and 4 current projects', () => {
    expect(page.querySelectorAll('#home-publications li.pub')).toHaveLength(5);
    expect(page.querySelectorAll('#home-projects .project-card')).toHaveLength(4);
  });
  it('intro has trace, photo, links and about link', () => {
    expect(page.querySelector('.intro + canvas[data-anim="trace"], canvas.trace[data-anim="trace"]')).not.toBeNull();
    expect(page.querySelector('.intro img')!.getAttribute('alt')).toBe('Henrik Finsberg');
    const links = page.querySelectorAll('.intro .links a').map((a) => a.text.trim());
    expect(links).toEqual(expect.arrayContaining(['Google Scholar', 'GitHub', 'ORCID']));
    expect(links).not.toContain('Email'); // site.yaml email is empty
    expect(page.querySelector('.intro a[href="/about/"]')).not.toBeNull();
  });
  it('latest talks shows at most 3', () => {
    const n = page.querySelectorAll('#home-talks li.talk').length;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThanOrEqual(3);
  });
});
