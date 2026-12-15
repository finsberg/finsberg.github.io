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

  it('has 19 cards each linking to its GitHub repo', () => {
    const cards = page.querySelectorAll('.sw-card');
    expect(cards).toHaveLength(19);
    for (const c of cards) {
      const repo = c.getAttribute('data-repo')!;
      expect(c.querySelector(`a[href="https://github.com/${repo}"]`), repo).not.toBeNull();
    }
  });

  it('every card shows a video or an image, never the fallback canvas', () => {
    expect(page.querySelectorAll('.sw-card canvas')).toHaveLength(0);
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
      'ComputationalPhysiology/ap_features': 'ap_features',
      'ComputationalPhysiology/cardiac-coordinates': 'cardiac-coordinates',
      'ComputationalPhysiology/cardiac-geometriesx': 'cardiac-geometriesx',
      'finsberg/fenics-beat': 'fenics_beat',
      'ComputationalPhysiology/simcardems': 'simcardems',
      'ComputationalPhysiology/zero-mech': 'zero-mech',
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

describe('card media', () => {
  it('ukb-atlas shows its logo on the card and keeps the figure on its page', () => {
    const card = loadPage('/software/').querySelector('.sw-card[data-repo="ComputationalPhysiology/ukb-atlas"]')!;
    expect(card.querySelector('img')?.getAttribute('src')).toBe('/software/ukb-atlas.svg');
    expect(existsSync(join(DIST, 'software', 'ukb-atlas.svg'))).toBe(true);
    expect(loadPage('/software/ukb-atlas/').querySelector('.media img')?.getAttribute('src')).toBe('/software/ukb-atlas.webp');
  });
  it('fenicsx-pulse, fenicsx-beat and simcardemsx cards play their videos', () => {
    const page = loadPage('/software/');
    for (const [repo, name] of [
      ['finsberg/fenicsx-pulse', 'fenicsx-pulse'],
      ['finsberg/fenicsx-beat', 'fenicsx-beat'],
      ['ComputationalPhysiology/simcardemsx', 'simcardemsx'],
    ]) {
      const v = page.querySelector(`.sw-card[data-repo="${repo}"] video`);
      expect(v?.getAttribute('poster'), repo).toBe(`/software/${name}-poster.jpg`);
    }
  });
  it('fenicsx-ldrb card shows its figure', () => {
    const img = loadPage('/software/').querySelector('.sw-card[data-repo="finsberg/fenicsx-ldrb"] img');
    expect(img?.getAttribute('src')).toBe('/software/fenicsx-ldrb.webp');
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
