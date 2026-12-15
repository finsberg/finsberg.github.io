import { describe, expect, it } from 'vitest';
import { talkPath, type TalkEntry } from './talks';

const t = (id: string, permalink?: string) => ({ id, data: { title: 't', date: new Date(), venue: 'v', type: 'seminar', draft: false, permalink } }) as TalkEntry;
describe('talkPath', () => {
  it('uses permalink when given, without trailing slash', () => {
    expect(talkPath(t('2024-06-06-simula-festival', '/talks/2024-06-06/'))).toBe('/talks/2024-06-06');
  });
  it('falls back to /talks/<id>', () => {
    expect(talkPath(t('2026-09-22-cinc-2026'))).toBe('/talks/2026-09-22-cinc-2026');
  });
});
