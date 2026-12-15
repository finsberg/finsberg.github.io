import { describe, expect, it } from 'vitest';
import { displayAuthors } from './pubdisplay';

const people = (n: number, me: number) => Array.from({ length: n }, (_, i) => ({ name: `A${i}`, isMe: i === me }));

describe('displayAuthors', () => {
  it('keeps short lists whole', () => {
    expect(displayAuthors(people(5, 2))).toHaveLength(5);
  });
  it('truncates long lists to 8 + more when Henrik is early', () => {
    expect(displayAuthors(people(20, 1)).at(-1)).toEqual({ more: 12 });
  });
  it('keeps Henrik visible when he is late in a long list', () => {
    const out = displayAuthors(people(20, 15));
    expect(out.some((a) => 'name' in a && a.isMe)).toBe(true);
    const total = out.reduce((n, a) => n + ('more' in a ? a.more : 1), 0);
    expect(total).toBe(20);
  });
});
