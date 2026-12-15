import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { load as yamlLoad } from 'js-yaml';
import {
  masterProjectSchema, pageSchema, projectSchema, siteSchema, softwareGroupSchema, softwareSchema, talkSchema, teachingSchema,
} from './content/schemas';

const md = (dir: string) => glob({ pattern: '**/*.md', base: `./src/content/${dir}` });

export const collections = {
  software: defineCollection({ loader: md('software'), schema: softwareSchema }),
  softwareGroups: defineCollection({ loader: file('src/content/software-groups.yaml'), schema: softwareGroupSchema }),
  projects: defineCollection({ loader: md('projects'), schema: projectSchema }),
  talks: defineCollection({ loader: md('talks'), schema: talkSchema }),
  masterProjects: defineCollection({ loader: md('master-projects'), schema: masterProjectSchema }),
  teaching: defineCollection({ loader: md('teaching'), schema: teachingSchema }),
  pages: defineCollection({ loader: md('pages'), schema: pageSchema }),
  site: defineCollection({
    loader: file('src/content/site.yaml', { parser: (text) => [{ id: 'site', ...(yamlLoad(text) as object) }] }),
    schema: siteSchema,
  }),
};
