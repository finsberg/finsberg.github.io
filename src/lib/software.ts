import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load as yamlLoad } from 'js-yaml';
import type { z } from 'astro/zod';
import { softwareGroupSchema, type softwareSchema } from '../content/schemas';

export type Group = z.infer<typeof softwareGroupSchema>;
export type SoftwareEntry = { id: string; data: z.infer<typeof softwareSchema>; body?: string };
export type AnimKind = 'wave' | 'mesh' | 'trace' | 'refine';

const byOrder = (a: SoftwareEntry, b: SoftwareEntry) => a.data.order - b.data.order || a.id.localeCompare(b.id);
const byTitle = (a: SoftwareEntry, b: SoftwareEntry) => a.data.title.localeCompare(b.data.title);

/** Homepage rows: per non-legacy group (in YAML order), up to 3 featured cards plus the rest as names. */
export function homepageGroups(entries: SoftwareEntry[], groups: Group[]) {
  return groups
    .filter((g) => g.id !== 'legacy')
    .map((group) => {
      const inGroup = entries.filter((e) => e.data.group === group.id);
      const featured = inGroup.filter((e) => e.data.featured).sort(byOrder).slice(0, 3);
      const rest = inGroup.filter((e) => !featured.includes(e)).sort(byTitle);
      return { group, featured, rest };
    })
    .filter((row) => row.featured.length + row.rest.length > 0);
}

/** Software page: all groups in YAML order, entries by featured order then title. */
export function allGroups(entries: SoftwareEntry[], groups: Group[]) {
  return groups
    .map((group) => {
      const inGroup = entries.filter((e) => e.data.group === group.id);
      const featured = inGroup.filter((e) => e.data.featured).sort(byOrder);
      return { group, entries: [...featured, ...inGroup.filter((e) => !e.data.featured).sort(byTitle)] };
    })
    .filter((row) => row.entries.length > 0);
}

const ANIM: Record<Group['id'], AnimKind> = { tissue: 'mesh', 'single-cell': 'trace', fenics: 'refine', 'heart-on-chip': 'wave', legacy: 'trace' };
export const defaultAnim = (group: Group['id']): AnimKind => ANIM[group];

/** First paragraph of a markdown body as plain text (for card blurbs). */
export function excerpt(body: string | undefined, max = 180): string | null {
  const para = (body ?? '').trim().split(/\n\s*\n/)[0]?.replace(/<[^>]+>/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`#]/g, '').replace(/\s+/g, ' ').trim();
  if (!para) return null;
  return para.length > max ? para.slice(0, max).replace(/\s+\S*$/, '') + '…' : para;
}

export function relativeTime(iso: string, now = new Date()): string {
  const days = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 86_400_000));
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 31) return `${days} days ago`;
  const months = Math.round(days / 30.4);
  if (months < 12) return `${months} month${months > 1 ? 's' : ''} ago`;
  const years = Math.round(days / 365);
  return `${years} year${years > 1 ? 's' : ''} ago`;
}


/** Groups in the order written in src/content/software-groups.yaml (the content layer does not keep file order). */
export function loadGroups(): Group[] {
  return softwareGroupSchema.array().parse(yamlLoad(readFileSync(join(process.cwd(), 'src/content/software-groups.yaml'), 'utf8')));
}
