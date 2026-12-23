// Struttura delle pagine, contenuti per sezione ed etichette (Label), in inglese e italiano.
import { marked } from 'marked';
import { normalizeStruttura, keyOf, DEFAULT_STRUTTURA } from './structure.mjs';
import type { Lang } from './i18n';

export type Section = { id: string; nome: string; tipo: string; visibile?: boolean };
export type PageDef = { id: string; nome: string; nel_menu: boolean; mostra_titolo?: boolean; mostra_ricerca?: boolean; categoria_articoli?: string; sezioni: Section[] };

const files = import.meta.glob('../data/**/*.json', { eager: true, import: 'default' }) as Record<string, any>;
export const file = (name: string) => files[`../data/${name}`];

export const isEmpty = (v: any) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
export function merge(a: any, b: any): any {
  const isObj = (x: any) => x && typeof x === 'object' && !Array.isArray(x);
  if (isObj(a) && isObj(b)) {
    const out: any = { ...a };
    for (const k of Object.keys(b)) out[k] = merge(a[k], b[k]);
    return out;
  }
  return isEmpty(b) ? a : b;
}

// Legge un gruppo di valori sia dalla forma piatta del pannello ("contatti__email") sia da quella annidata
// delle versioni precedenti ("contatti": { "email": ... }).
export function group(data: any, name: string): Record<string, any> {
  const out: Record<string, any> = {};
  const nested = data?.[name];
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) Object.assign(out, nested);
  const prefix = name + '__';
  for (const [k, v] of Object.entries(data ?? {})) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v;
  return out;
}

export const STRUTTURA: PageDef[] = normalizeStruttura(file('struttura.json') ?? DEFAULT_STRUTTURA);
export const getPage = (id: string) => STRUTTURA.find((p) => p.id === id);
export const sectionKey = (s: Section) => keyOf(s.id);

export function renderMd(md?: string): string {
  return md ? (marked.parse(md, { async: false }) as string) : '';
}

// Dati di una pagina nella sola lingua richiesta (senza ripiego sull'inglese): servono per le etichette
export function rawPageData(pageId: string, lang: Lang): Record<string, any> {
  const k = keyOf(pageId);
  const suffix = lang === 'it' ? '.it' : '';
  return file(`pagine/${pageId}${suffix}.json`) ?? file(`pagine/${k}${suffix}.json`) ?? {};
}

// ---- Contenuti per pagina (src/data/pagine/<pagina>.json = inglese, <pagina>.it.json = italiano)
export function pageData(pageId: string, lang: Lang): Record<string, any> {
  const k = keyOf(pageId);
  const en = file(`pagine/${pageId}.json`) ?? file(`pagine/${k}.json`) ?? {};
  if (lang === 'en') return en;
  const it = file(`pagine/${pageId}.it.json`) ?? file(`pagine/${k}.it.json`) ?? {};
  return merge(en, it);
}
