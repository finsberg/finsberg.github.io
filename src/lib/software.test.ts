import { describe, expect, it } from 'vitest';
import { defaultAnim, excerpt, homepageGroups, relativeTime, type Group, type SoftwareEntry } from './software';

const g = (id: Group['id'], title = id): Group => ({ id, title });
const groups: Group[] = [g('tissue'), g('single-cell'), g('fenics'), g('heart-on-chip'), g('legacy')];
const e = (id: string, group: SoftwareEntry['data']['group'], featured = false, order = 99): SoftwareEntry =>
  ({ id, data: { title: id, repo: `o/${id}`, group, featured, order, projects: [], draft: false } }) as SoftwareEntry;

describe('homepageGroups', () => {
  const entries = [
    e('z-tool', 'tissue'), e('b', 'tissue', true, 2), e('a', 'tissue', true, 1), e('c', 'tissue', true, 3), e('d', 'tissue', true, 4),
    e('m', 'single-cell', true, 1), e('old', 'legacy', true, 1), e('alpha', 'tissue'),
  ];
  const out = homepageGroups(entries, groups);

  it('returns non-empty groups in yaml order without legacy', () => {
    expect(out.map((x) => x.group.id)).toEqual(['tissue', 'single-cell']);
  });

  it('featured capped at 3 and ordered', () => {
    expect(out[0].featured.map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });

  it('rest sorted and excludes featured, including overflow featured', () => {
    expect(out[0].rest.map((x) => x.id)).toEqual(['alpha', 'd', 'z-tool']);
  });
});

describe('defaultAnim', () => {
  it('maps groups', () => {
    expect(defaultAnim('tissue')).toBe('mesh');
    expect(defaultAnim('single-cell')).toBe('trace');
    expect(defaultAnim('fenics')).toBe('refine');
    expect(defaultAnim('heart-on-chip')).toBe('wave');
    expect(defaultAnim('legacy')).toBe('trace');
  });
});

describe('card text helpers', () => {
  it('excerpt takes first paragraph as plain text', () => {
    expect(excerpt('A [link](http://x) and *em*.\n\nSecond.')).toBe('A link and em.');
    expect(excerpt('')).toBeNull();
    expect(excerpt(undefined)).toBeNull();
  });
  it('relativeTime', () => {
    const now = new Date('2026-12-15T12:00:00Z');
    expect(relativeTime('2026-12-15T08:00:00Z', now)).toBe('today');
    expect(relativeTime('2026-12-12T12:00:00Z', now)).toBe('3 days ago');
    expect(relativeTime('2026-09-15T12:00:00Z', now)).toBe('3 months ago');
    expect(relativeTime('2024-12-15T12:00:00Z', now)).toBe('2 years ago');
  });
});
