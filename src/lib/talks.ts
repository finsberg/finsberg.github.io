import type { z } from 'astro/zod';
import type { talkSchema } from '../content/schemas';

export type TalkEntry = { id: string; data: z.infer<typeof talkSchema>; body?: string };

/** Public path of a talk: its legacy `permalink` if set, else /talks/<file id>. No trailing slash. */
export function talkPath(t: TalkEntry): string {
  return (t.data.permalink ?? `/talks/${t.id}`).replace(/\/+$/, '');
}

export const byDateDesc = (a: TalkEntry, b: TalkEntry) => b.data.date.getTime() - a.data.date.getTime();
