import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// generateId mantiene il punto: "nome.md" -> "nome", "nome.it.md" -> "nome.it"
const generateId = ({ entry }: { entry: string }) => entry.replace(/\.md$/, '');

const articoli = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articoli', generateId }),
  schema: z.object({
    title: z.string().default(''),
    date: z.coerce.date(),
    description: z.string().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
    image: z.string().optional(),
    image_alt: z.string().optional(),
    image_in_article: z.boolean().default(true),
    usa_html: z.boolean().default(false),
    html: z.string().optional(),
  }),
});

const pagine = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pagine', generateId }),
  schema: z.object({
    title: z.string().default(''),
    usa_html: z.boolean().default(false),
    html: z.string().optional(),
  }),
});

export const collections = { articoli, pagine };
