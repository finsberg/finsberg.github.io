import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, loadPage, pageText } from './helpers';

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
    expect(page.querySelector('.sw-card[data-repo="ComputationalPhysiology/ap_features"] canvas[data-anim="trace"]')).not.toBeNull();
    expect(page.querySelector('.sw-card[data-repo="ComputationalPhysiology/cardiac-geometriesx"] canvas[data-anim="mesh"]')).not.toBeNull();
  });

  it('cards with an illustration show its SVG', () => {
    const svgs: Record<string, string> = {
      'ComputationalPhysiology/odezoo': 'odezoo',
      'finsberg/gotranx': 'gotranx',
      'ComputationalPhysiology/crossbridge': 'crossbridge',
      'scientificcomputing/scifem': 'scifem',
      'scientificcomputing/io4dolfinx': 'io4dolfinx',
      'scientificcomputing/dolfinx-adjoint': 'dolfinx-adjoint',
      'ComputationalPhysiology/mps': 'mps',
      'ComputationalPhysiology/mps_motion': 'mps-motion',
    };
    for (const [repo, name] of Object.entries(svgs)) {
      const img = page.querySelector(`.sw-card[data-repo="${repo}"] img`);
      expect(img?.getAttribute('src'), repo).toBe(`/software/${name}.svg`);
      expect(existsSync(join(DIST, 'software', `${name}.svg`)), name).toBe(true);
    }
  });

  it('has no undefined/null text', () => {
    expect(pageText('/software/')).not.toMatch(/\bundefined\b|\bnull\b|NaN/);
  });
});

describe('/software/fenicsx-pulse/', () => {
  it('shows the 3D-0D biventricular video', () => {
    const v = loadPage('/software/fenicsx-pulse/').querySelector('video')!;
    expect(v.getAttribute('poster')).toBe('/software/fenicsx-pulse-poster.jpg');
    expect(v.querySelectorAll('source').map((s) => s.getAttribute('src'))).toEqual(['/software/fenicsx-pulse.webm', '/software/fenicsx-pulse.mp4']);
  });
});

describe('/software/fenicsx-beat/', () => {
  it('has a video with a poster and both sources', () => {
    const v = loadPage('/software/fenicsx-beat/').querySelector('video')!;
    expect(v.getAttribute('poster')).toBe('/software/fenicsx-beat-poster.jpg');
    expect(v.querySelectorAll('source').map((s) => s.getAttribute('src'))).toEqual(['/software/fenicsx-beat.webm', '/software/fenicsx-beat.mp4']);
  });
});
