// Zod schemas for every content collection. Kept separate from content.config.ts so they
// can be unit-tested without the Astro runtime.
import { z } from 'astro/zod';

export const GROUP_IDS = ['tissue', 'single-cell', 'fenics', 'heart-on-chip', 'legacy'] as const;

export const softwareSchema = z.object({
  title: z.string(),
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'repo must be "owner/name"'),
  group: z.enum(GROUP_IDS),
  featured: z.boolean().default(false),
  order: z.number().default(99),
  /** Logo for the software cards; the package page keeps `video`/`image` when set. */
  logo: z.string().optional(),
  image: z.string().optional(),
  video: z.string().optional(),
  poster: z.string().optional(),
  docs: z.string().url().optional(),
  projects: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
});

export const softwareGroupSchema = z.object({
  id: z.enum(GROUP_IDS),
  title: z.string(),
  blurb: z.string().optional(),
});

export const projectSchema = z.object({
  title: z.string(),
  short: z.string(),
  status: z.enum(['active', 'completed']),
  period: z.string().optional(),
  url: z.string().url().optional(),
  partners: z.array(z.string()).default([]),
  funding: z.string().optional(),
  image: z.string().optional(),
  order: z.number().default(99),
  draft: z.boolean().default(false),
});

export const talkSchema = z.object({
  title: z.string(),
  date: z.coerce.date(),
  venue: z.string(),
  location: z.string().optional(),
  type: z.enum(['seminar', 'conference', 'invited', 'workshop', 'lecture']),
  url: z.string().url().optional(),
  slides: z.string().optional(),
  video: z.string().url().optional(),
  coauthors: z.string().optional(),
  permalink: z.string().optional(),
  draft: z.boolean().default(false),
});

export const masterProjectSchema = z.object({
  title: z.string(),
  url: z.string().url(),
  cosupervisors: z.array(z.string()),
  summary: z.string(),
  open: z.boolean().default(true),
});

export const teachingSchema = z.object({
  title: z.string(),
  institution: z.string(),
  years: z.array(z.number()),
  url: z.string().url().optional(),
});

export const pageSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
});

export const siteSchema = z.object({
  name: z.string(),
  shortName: z.string(),
  role: z.string(),
  statement: z.string(),
  email: z.string().nullish(),
  links: z.object({
    scholar: z.string().url(),
    github: z.string().url(),
    orcid: z.string().url(),
    linkedin: z.string().url(),
    researchgate: z.string().url(),
  }),
});

export const PUB_KINDS = ['journal', 'preprint', 'book', 'conference', 'thesis'] as const;

/** A publication added by hand (one OpenAlex lacks). Same fields as Publication minus `slug`. */
export const publicationInputSchema = z.object({
  id: z.string(),
  doi: z.string().nullable().default(null),
  title: z.string(),
  date: z.string(),
  kind: z.enum(PUB_KINDS),
  venue: z.string().nullable().default(null),
  authors: z.array(z.object({ name: z.string(), isMe: z.boolean().default(false) })),
  pdf: z.string().nullable().default(null),
  preprintUrl: z.string().nullable().default(null),
  citations: z.number().default(0),
  abstract: z.string().nullable().default(null),
  featured: z.boolean().default(false),
  projects: z.array(z.string()).default([]),
  code: z.string().nullable().default(null),
  url: z.string(),
});

export const pubOverrideSchema = z.object({
  hide: z.boolean().optional(),
  featured: z.boolean().optional(),
  projects: z.array(z.string()).optional(),
  pdf: z.string().optional(),
  code: z.string().optional(),
  slug: z.string().optional(),
});

export const overridesFileSchema = z.object({
  overrides: z.record(z.string(), pubOverrideSchema).default({}),
  extra: z.array(publicationInputSchema).default([]),
});
export type Overrides = z.infer<typeof overridesFileSchema>;
