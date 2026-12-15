import { describe, expect, it } from 'vitest';
import { loadPage, pageText } from './helpers';

describe('/software/', () => {
  const page = loadPage('/software/');

  it('has 5 group sections with legacy last', () => {
    const heads = page.querySelectorAll('section.sw-group h2').map((h) => h.text.trim());
    expect(heads).toEqual(['Cardiac tissue simulation', 'Cardiac single cell', 'FEniCS tools', 'Heart-on-chip', 'Legacy']);
  });

  it('has 18 cards each linking to its GitHub repo', () => {
    const cards = page.querySelectorAll('.sw-card');
    expect(cards).toHaveLength(18);
    for (const c of cards) {
      const repo = c.getAttribute('data-repo')!;
      expect(c.querySelector(`a[href="https://github.com/${repo}"]`), repo).not.toBeNull();
    }
  });

  it('cards without media get a group animation canvas', () => {
    expect(page.querySelector('.sw-card[data-repo="ComputationalPhysiology/odezoo"] canvas[data-anim="trace"]')).not.toBeNull();
    expect(page.querySelector('.sw-card[data-repo="scientificcomputing/scifem"] canvas[data-anim="refine"]')).not.toBeNull();
  });

  it('has no undefined/null text', () => {
    expect(pageText('/software/')).not.toMatch(/\bundefined\b|\bnull\b|NaN/);
  });
});

describe('/software/fenicsx-beat/', () => {
  it('has a video with a poster and both sources', () => {
    const v = loadPage('/software/fenicsx-beat/').querySelector('video')!;
    expect(v.getAttribute('poster')).toBe('/software/fenicsx-beat-poster.jpg');
    expect(v.querySelectorAll('source').map((s) => s.getAttribute('src'))).toEqual(['/software/fenicsx-beat.webm', '/software/fenicsx-beat.mp4']);
  });
});
