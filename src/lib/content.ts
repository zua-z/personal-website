import { getCollection, getEntry } from 'astro:content';
import type { Lang } from './i18n';

// File "nome.md" = inglese, file "nome.it.md" = italiano.
export function splitId(id: string): { slug: string; lang: Lang } {
  const m = id.match(/^(.*)\.it$/);
  return m ? { slug: m[1], lang: 'it' } : { slug: id, lang: 'en' };
}

export async function getArticles(lang: Lang) {
  const all = await getCollection('articoli', ({ data }) => !data.draft);
  return all
    .map((entry) => ({ entry, data: entry.data, ...splitId(entry.id) }))
    .filter((p) => p.lang === lang)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
export type Post = Awaited<ReturnType<typeof getArticles>>[number];

// Pagina Info: se la versione italiana è vuota o manca, si usa quella inglese.
const LEGACY_INFO = /^Scrivi qui chi sei/;
export async function getInfo(lang: Lang) {
  let en = await getEntry('pagine', 'info');
  if (en && LEGACY_INFO.test((en.body ?? '').trim())) en = undefined; // testo segnaposto italiano delle versioni precedenti
  if (lang === 'it') {
    const it = await getEntry('pagine', 'info.it');
    const filled = it && (it.data.title || it.body?.trim() || it.data.html?.trim());
    if (it && filled) return { entry: it, data: it.data, fallback: false };
  }
  return en ? { entry: en, data: en.data, fallback: lang === 'it' } : null;
}
