import { describe, expect, it } from 'vitest';
import { distHas, loadPage, pageText } from './helpers';

describe('/projects/', () => {
  const page = loadPage('/projects/');
  it('lists current projects in order before completed ones', () => {
    const sections = page.querySelectorAll('section.projects');
    expect(sections.map((s) => s.querySelector('h2')!.text.trim())).toEqual(['Current', 'Completed']);
    expect(sections[0].querySelectorAll('.project-card h3').map((h) => h.text.trim())).toEqual([
      'MiCOR Insilico Shock Initiative', 'K.G. Jebsen Centre for Brain Fluid Research', 'HubMol: Hub Molecules of Metabolism and Signalling', 'CareerEnhance',
    ]);
    expect(sections[1].querySelectorAll('.project-card h3').map((h) => h.text.trim())).toEqual(['IdentiPhy', 'SimCardioTest']);
  });
  it('project page lists tagged software', () => {
    const names = loadPage('/projects/identiphy/').querySelectorAll('.related-software .sw-card h3').map((h) => h.text.trim());
    expect(names.sort()).toEqual(['ap_features', 'mps', 'mps-motion']);
  });
  it('project page without tagged publications has no Publications section', () => {
    expect(loadPage('/projects/micor-isi/').querySelector('.related-publications')).toBeNull();
  });
});

describe('/talks/', () => {
  const page = loadPage('/talks/');
  it('groups by year descending and lists CinC first', () => {
    const years = page.querySelectorAll('h2.year').map((h) => Number(h.text));
    expect([...years].sort((a, b) => b - a)).toEqual(years);
    const first = page.querySelector('li.talk')!;
    expect(first.querySelector('.title')!.text).toContain('An Open Source Ecosystem for Cardiac Modelling based on FEniCSx');
    expect(first.text).toContain('Madrid, Spain');
  });
  it('keeps legacy talk URLs', () => {
    for (const u of ['/talks/2024-06-06', '/talks/2023-11-23-simula', '/talks/2024-05-16-sc-lunch']) expect(distHas(u), u).toBe(true);
  });
  it('slides render as a button', () => {
    expect(loadPage('/talks/2024-06-06').querySelector('a.btn[href="/assets/presentations/cardiac-modeling.pdf"]')).not.toBeNull();
  });
});

describe('/supervision/', () => {
  const page = loadPage('/supervision/');
  it('sections in order: supervision, master projects, past teaching', () => {
    expect(page.querySelectorAll('main h2.section').map((h) => h.text.trim())).toEqual(['Supervision', 'Open master projects', 'Past teaching']);
    expect(page.querySelector('#teaching')).not.toBeNull();
  });
  it('4 master project cards link to simula.no', () => {
    const links = page.querySelectorAll('.mp-card a.mp-title').map((a) => a.getAttribute('href')!);
    expect(links).toHaveLength(4);
    for (const l of links) expect(l).toMatch(/^https:\/\/www\.simula\.no\/education\/masters-students\/masters-projects\//);
  });
  it('current students get a badge', () => {
    const items = page.querySelectorAll('.prose li');
    const current = items.filter((li) => /present/i.test(li.text));
    expect(current.length).toBeGreaterThan(0);
    for (const li of items) expect(li.querySelector('.badge') !== null, li.text).toBe(current.includes(li));
  });
  it('IN1910 taught 2019–2023', () => {
    expect(page.querySelector('ul.teaching')!.text).toContain('2019–2023');
  });
});

describe('/cv/ and /about/', () => {
  it('cv has print styles', () => {
    expect(loadPage('/cv/').toString()).toMatch(/@media print/);
  });
  it('about contains bio', () => {
    expect(pageText('/about/')).toContain('Outside of Work');
  });
});
