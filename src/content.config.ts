import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// generateId mantiene il punto: "nome.md" -> "nome", "nome.it.md" -> "nome.it"
const generateId = ({ entry }: { entry: string }) => entry.replace(/\.md$/, '');

// Nessun campo è obbligatorio: i valori vuoti o mancanti sono accettati.
const text = z.string().nullish().transform((v) => v ?? '');
const flag = (dflt: boolean) => z.boolean().nullish().transform((v) => v ?? dflt);
const blank = (v: unknown) => (v === '' || v === null || v === undefined ? undefined : v);
const dateOpt = z.preprocess(blank, z.coerce.date().optional());
const numOpt = z.preprocess(blank, z.coerce.number().optional());

const articoli = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articoli', generateId }),
  schema: z.object({
    title: text,
    date: dateOpt,
    order: numOpt,
    description: text,
    draft: flag(false),
    achievement: flag(false),
    tags: z.array(z.string()).nullish().transform((v) => v ?? []),
    image: text,
    image_alt: text,
    image_in_article: flag(true),
    image_size: text,
    image_fit: text,
    categoria: text,
    usa_html: flag(false),
    html: text,
  }),
});

const pagine = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pagine', generateId }),
  schema: z.object({
    title: text,
    usa_html: flag(false),
    html: text,
  }),
});

export const collections = { articoli, pagine };
