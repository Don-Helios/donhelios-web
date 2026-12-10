import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const optionalString = z
  .string()
  .nullable()
  .optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined));

const optionalTags = z
  .union([z.array(z.string()), z.string()])
  .nullable()
  .optional()
  .transform((v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v.map((t) => t.trim()).filter(Boolean);
    return v
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  });

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z
      .string()
      .nullable()
      .optional()
      .transform((v) => v?.trim() ?? ''),
    pubDate: z.coerce.date(),
    lang: z.enum(['en', 'es']).default('en'),
    category: optionalString,
    tags: optionalTags,
    image: optionalString,
    author: z
      .string()
      .nullable()
      .optional()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : 'Don Helios')),
    draft: z
      .boolean()
      .nullable()
      .optional()
      .transform((v) => Boolean(v)),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z
      .string()
      .nullable()
      .optional()
      .transform((v) => v?.trim() ?? ''),
    pubDate: z.coerce.date().nullable().optional(),
    lang: z.enum(['en', 'es']).default('en'),
    category: optionalString,
    tags: optionalTags,
    image: optionalString,
    repoUrl: optionalString,
    liveUrl: optionalString,
    featured: z
      .boolean()
      .nullable()
      .optional()
      .transform((v) => Boolean(v)),
    draft: z
      .boolean()
      .nullable()
      .optional()
      .transform((v) => Boolean(v)),
  }),
});

export const collections = { blog, projects };
