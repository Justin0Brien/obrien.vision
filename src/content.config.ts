import { defineCollection } from 'astro:content';
import { z } from 'zod';
import { glob } from 'astro/loaders';

const writing = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/writing' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    /** `essay` is long-form written for the site; `note` began life as a LinkedIn post. */
    kind: z.enum(['essay', 'note']).default('essay'),
    tags: z.array(z.string()).default([]),
    image: z.string().optional(),
    sourceUrl: z.url().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { writing };
