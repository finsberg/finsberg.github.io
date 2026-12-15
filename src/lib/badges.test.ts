import { describe, expect, it } from 'vitest';
import { markCurrent } from './badges';

describe('markCurrent', () => {
  it('badges items mentioning present, case-insensitive', () => {
    expect(markCurrent('<ul><li>2023 - Present: A</li><li>2018 - 2022: B</li></ul>')).toBe(
      '<ul><li>2023 - Present: A <span class="badge">current</span></li><li>2018 - 2022: B</li></ul>');
    expect(markCurrent('<li>2025-present: C</li>')).toContain('badge');
  });
});
