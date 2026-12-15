import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { load as yamlLoad } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { projectSchema, softwareGroupSchema, softwareSchema, talkSchema } from '../content/schemas';

const SW = 'src/content/software';
function fm(file: string): Record<string, unknown> {
  const m = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  return (yamlLoad(m![1]) as Record<string, unknown>) ?? {};
}
const groups = softwareGroupSchema.array().parse(yamlLoad(readFileSync('src/content/software-groups.yaml', 'utf8')));
const software = readdirSync(SW).filter((f) => f.endsWith('.md')).map((f) => ({ id: f.replace(/\.md$/, ''), data: softwareSchema.parse(fm(join(SW, f))) }));

describe('content schemas', () => {
  it('software rejects unknown group', () => {
    expect(softwareSchema.safeParse({ title: 'x', repo: 'a/b', group: 'foo' }).success).toBe(false);
  });

  it('talk requires date', () => {
    expect(talkSchema.safeParse({ title: 't', venue: 'v', type: 'seminar' }).success).toBe(false);
  });

  it('project draft defaults false', () => {
    expect(projectSchema.parse({ title: 'p', short: 's', status: 'active' }).draft).toBe(false);
  });

  it('every software/*.md parses and references a group in software-groups.yaml', () => {
    const ids = new Set(groups.map((g) => g.id));
    expect(software.length).toBe(19);
    for (const s of software) expect(ids.has(s.data.group), s.id).toBe(true);
  });

  it('software groups are in the agreed order', () => {
    expect(groups.map((g) => g.id)).toEqual(['tissue', 'single-cell', 'fenics', 'heart-on-chip', 'legacy']);
  });

  it('homepage featured sets', () => {
    const featured = (g: string) => software.filter((s) => s.data.group === g && s.data.featured).sort((a, b) => a.data.order - b.data.order).map((s) => s.id);
    expect(featured('tissue')).toEqual(['fenicsx-pulse', 'fenicsx-beat', 'simcardemsx']);
    expect(featured('single-cell')).toEqual(['odezoo', 'gotranx', 'crossbridge']);
    expect(featured('fenics')).toEqual(['scifem', 'io4dolfinx', 'dolfinx-adjoint']);
    expect(featured('heart-on-chip')).toEqual(['mps', 'mps-motion']);
  });
});
