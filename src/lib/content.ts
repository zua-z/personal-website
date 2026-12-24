import { getCollection, getEntry } from 'astro:content';
import type { Lang } from './i18n';

// File "nome.md" = inglese, file "nome.it.md" = italiano.
export function splitId(id: string): { slug: string; lang: Lang } {
  const m = id.match(/^(.*)\.it$/);
  return m ? { slug: m[1], lang: 'it' } : { slug: id, lang: 'en' };
}

const humanize = (slug: string) => slug.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

// Ordine: gli articoli già posizionati nel pannello (trascinandoli) vanno in base alla loro posizione.
// Quelli senza posizione, per esempio i nuovi, stanno in alto, dal più recente.
export type Categoria = 'lavoro' | 'altro';
export const categoriaOf = (data: { categoria?: string }): Categoria => (data.categoria === 'altro' ? 'altro' : 'lavoro');

/** Articoli pubblicati da meno di 30 giorni (etichetta New / Nuovo). */
export const NEW_ARTICLE_DAYS = 30;
export function isNewArticle(date?: Date, now = Date.now()) {
  if (!date) return false;
  return now - date.valueOf() < NEW_ARTICLE_DAYS * 24 * 60 * 60 * 1000;
}

export async function getArticles(lang: Lang, opts: { categoria?: string; ordine?: string } = {}) {
  const all = await getCollection('articoli');
  // la posizione si legge dalla versione inglese, se c'è, altrimenti da quella italiana
  const orderOf = new Map<string, number>();
  for (const e of all) {
    const { slug, lang: l } = splitId(e.id);
    const o = e.data.order;
    if (o === undefined) continue;
    if (l === 'en' || !orderOf.has(slug)) orderOf.set(slug, o);
  }
  // la categoria si legge dalla versione inglese, se c'è: così la traduzione resta nella stessa pagina
  const catOfSlug = new Map<string, Categoria>();
  for (const e of all) { const { slug, lang: l } = splitId(e.id); if (l === 'en') catOfSlug.set(slug, categoriaOf(e.data)); }
  // stella/achievement dalla versione inglese (come categoria e ordine)
  const starOfSlug = new Map<string, boolean>();
  for (const e of all) {
    const { slug, lang: l } = splitId(e.id);
    if (l === 'en') starOfSlug.set(slug, !!e.data.achievement);
  }
  const list = all
    .filter((e) => !e.data.draft && splitId(e.id).lang === lang)
    .map((entry) => {
      const { slug } = splitId(entry.id);
      const achievement = starOfSlug.get(slug) ?? !!entry.data.achievement;
      return {
        entry,
        slug,
        lang,
        order: orderOf.get(slug),
        categoria: catOfSlug.get(slug) ?? categoriaOf(entry.data),
        achievement,
        isNew: isNewArticle(entry.data.date),
        data: { ...entry.data, achievement, title: entry.data.title || humanize(slug) },
      };
    });
  const filtered = opts.categoria === 'lavoro' || opts.categoria === 'altro' ? list.filter((p) => p.categoria === opts.categoria) : list;
  const time = (d?: Date) => (d ? d.valueOf() : 0);
  // "data": sempre i più recenti per primi, mescolando le categorie
  if (opts.ordine === 'data') return [...filtered].sort((a, b) => time(b.data.date) - time(a.data.date));
  const unordered = filtered.filter((p) => p.order === undefined).sort((a, b) => time(b.data.date) - time(a.data.date));
  const ordered = filtered.filter((p) => p.order !== undefined).sort((a, b) => a.order! - b.order!);
  return [...unordered, ...ordered];
}
export type Post = Awaited<ReturnType<typeof getArticles>>[number];

// Pagina Info delle versioni precedenti (src/content/pagine/info.md), usata solo come riserva.
const LEGACY_INFO = /^Scrivi qui chi sei/;
export async function getLegacyInfo(lang: Lang) {
  const en = await getEntry('pagine', 'info');
  const it = lang === 'it' ? await getEntry('pagine', 'info.it') : undefined;
  const pick = (e: typeof en) =>
    e && !LEGACY_INFO.test((e.body ?? '').trim()) && (e.body?.trim() || e.data.html?.trim())
      ? { usa_html: e.data.usa_html, testo: e.body ?? '', html: e.data.html }
      : undefined;
  return pick(it) ?? pick(en);
}
