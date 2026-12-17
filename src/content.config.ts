import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';

import { projectSchema, resumeSchema, statSchema } from './lib/schemas';

export const collections = {
  projects: defineCollection({ loader: file('src/data/projects.json'), schema: projectSchema }),
  stats: defineCollection({ loader: file('src/data/stats.json'), schema: statSchema }),
  resume: defineCollection({ loader: file('src/data/resume.json'), schema: resumeSchema }),
};
