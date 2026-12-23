// Lingue del sito: inglese (predefinita, senza prefisso) e italiano (/it/).
export const LOCALES = ['en', 'it'] as const;
export type Lang = (typeof LOCALES)[number];
export const DEFAULT_LANG: Lang = 'en';
export const LOCALE_TAG: Record<Lang, string> = { en: 'en-GB', it: 'it-IT' };
export const LANG_NAMES: Record<Lang, string> = { en: 'English', it: 'Italiano' };

const prefix = (l: Lang) => (l === 'en' ? '' : '/it');
const ARTICLES_SEGMENT: Record<Lang, string> = { en: 'articles', it: 'articoli' };

export const paths = {
  home: (l: Lang) => (l === 'en' ? '/' : '/it/'),
  articles: (l: Lang) => `${prefix(l)}/${ARTICLES_SEGMENT[l]}/`,
  article: (l: Lang, slug: string) => `${prefix(l)}/${ARTICLES_SEGMENT[l]}/${slug}/`,
  info: (l: Lang) => `${prefix(l)}/info/`,
  // Qualunque pagina definita in "Struttura": home e articoli hanno indirizzi speciali.
  page: (l: Lang, id: string) =>
    id === 'home' ? paths.home(l) : id === 'articoli' ? paths.articles(l) : id === 'other' ? (l === 'en' ? '/other/' : '/it/altro/') : `${prefix(l)}/${id}/`,
};

export const otherLang = (l: Lang): Lang => (l === 'en' ? 'it' : 'en');
