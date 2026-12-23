// Impostazioni del sito per lingua. Inglese = src/data/sito.json, italiano = src/data/sito.it.json.
// I campi italiani lasciati vuoti usano il testo inglese; le piccole scritte dell'interfaccia
// (menu, pulsanti) usano invece i testi di default nella lingua giusta.
import { normalizeUrl } from './lib/url';
import type { Lang } from './lib/i18n';

// Testi segnaposto in italiano delle versioni precedenti del sito: se sono ancora nel file inglese
// vengono ignorati, così il sito inglese usa i testi inglesi di default.
const LEGACY_IT = new Set([
  'Il tuo nome', 'TN', 'Il tuo ruolo o mestiere', 'La tua città', 'Sito personale e articoli.', 'tua@email.it',
  'Scrivi qui un breve paragrafo di presentazione.', 'Un secondo paragrafo, per esempio sulle tue passioni.',
  'Info', 'Articoli', 'Ultimi articoli', 'Vedi tutti', 'Ancora nessun articolo.', 'Tutti gli articoli',
]);
function stripLegacy(v: any): any {
  if (typeof v === 'string') return LEGACY_IT.has(v.trim()) ? '' : v;
  if (Array.isArray(v)) return v.map(stripLegacy).filter((x) => x !== '');
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, stripLegacy(x)]));
  return v;
}

const files = import.meta.glob('./data/*.json', { eager: true, import: 'default' }) as Record<string, any>;
const EN: Record<string, any> = stripLegacy(files['./data/sito.json'] ?? {});
const IT: Record<string, any> = files['./data/sito.it.json'] ?? {};

const isEmpty = (v: any) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
function merge(a: any, b: any): any {
  const isObj = (x: any) => x && typeof x === 'object' && !Array.isArray(x);
  if (isObj(a) && isObj(b)) {
    const out: any = { ...a };
    for (const k of Object.keys(b)) out[k] = merge(a[k], b[k]);
    return out;
  }
  return isEmpty(b) ? a : b;
}
const str = (v: unknown, fallback = '') => (typeof v === 'string' && v.trim() !== '' ? v : fallback);
const onlyFilledStrings = (o: any) =>
  Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => typeof v === 'string' && v.trim() !== ''));

const DEFAULT_TEXTS: Record<Lang, Record<string, string>> = {
  en: {
    menu_info: 'About', menu_articoli: 'Articles', menu_linkedin: 'LinkedIn', menu_email: 'Email',
    footer_home: 'Home', home_titolo_articoli: 'Latest articles', vedi_tutti: 'View all',
    titolo_pagina_articoli: 'Articles', nessun_articolo: 'No articles yet.', torna_articoli: 'All articles',
    cerca_placeholder: 'Search articles', filtro_tutti: 'All', nessun_risultato: 'No articles match your search.',
    min_lettura: 'min read', articolo_precedente: 'Previous article', articolo_successivo: 'Next article',
    cambia_tema: 'Toggle light/dark theme', slider_prev: 'Previous', slider_next: 'Next',
    lingua: 'Language', link_esterni: 'External links', altri_articoli: 'More articles',
  },
  it: {
    menu_info: 'Chi sono', menu_articoli: 'Articoli', menu_linkedin: 'LinkedIn', menu_email: 'Email',
    footer_home: 'Home', home_titolo_articoli: 'Ultimi articoli', vedi_tutti: 'Vedi tutti',
    titolo_pagina_articoli: 'Articoli', nessun_articolo: 'Ancora nessun articolo.', torna_articoli: 'Tutti gli articoli',
    cerca_placeholder: 'Cerca negli articoli', filtro_tutti: 'Tutti', nessun_risultato: 'Nessun articolo corrisponde alla ricerca.',
    min_lettura: 'min di lettura', articolo_precedente: 'Articolo precedente', articolo_successivo: 'Articolo successivo',
    cambia_tema: 'Cambia tema chiaro/scuro', slider_prev: 'Precedente', slider_next: 'Successivo',
    lingua: 'Lingua', link_esterni: 'Link esterni', altri_articoli: 'Altri articoli',
  },
};

const DEFAULT_ASPETTO = { tema_predefinito: 'scuro', mostra_pulsante_tema: true, cursore_personalizzato: true, alone_mouse: true };
const DEFAULT_RIQUADRI = { mostra: true, quantita: 3, visibili: 3, autoplay: false, intervallo: 5, mostra_elenco: false };

export type Block = { usa_html?: boolean; testo?: string; html?: string };
const asBlock = (v: any, legacyHtml?: string): Block =>
  v && typeof v === 'object' ? v : legacyHtml ? { usa_html: true, html: legacyHtml } : {};

export function getSite(lang: Lang) {
  const d: Record<string, any> = lang === 'it' ? merge(EN, IT) : EN;
  const hero = d.hero ?? {};
  const contatti = d.contatti ?? {};
  const legacy = EN.slider ?? {};

  // Impostazioni "globali" (uguali in tutte le lingue): si leggono dall'inglese
  const riq = {
    ...DEFAULT_RIQUADRI,
    ...Object.fromEntries(['mostra', 'visibili', 'autoplay', 'intervallo'].filter((k) => legacy[k] !== undefined).map((k) => [k, legacy[k]])),
    ...(EN.riquadri ?? {}),
  } as any;
  riq.quantita = Math.min(12, Math.max(1, Number(riq.quantita) || 3));
  riq.visibili = Math.min(5, Math.max(1, Number(riq.visibili) || 3));
  riq.intervallo = Math.max(2, Number(riq.intervallo) || 5);
  const localRiq = lang === 'it' ? IT.riquadri : EN.riquadri;
  riq.titolo = str(localRiq?.titolo).trim() || DEFAULT_TEXTS[lang].home_titolo_articoli;

  const texts = { ...DEFAULT_TEXTS[lang], ...onlyFilledStrings(lang === 'it' ? IT.testi : EN.testi) };

  return {
    SITE_TITLE: str(d.titolo_sito, 'Your name'),
    SITE_MONOGRAM: str(d.monogramma, 'YN'),
    SITE_DESCRIPTION: str(d.descrizione),
    HERO: {
      name: str(hero.nome, 'Your name'),
      role: str(hero.ruolo),
      location: str(hero.citta),
      bio: (Array.isArray(hero.bio) ? hero.bio : []) as string[],
      usaHtml: !!hero.bio_usa_html,
      html: str(hero.bio_html),
    },
    BLOCKS: {
      alto: asBlock(d.blocco_alto, d.html_home_alto),
      basso: asBlock(d.blocco_basso, d.html_home_basso),
      footer: asBlock(d.footer),
    },
    LINKS: {
      email: str(contatti.email),
      linkedin: normalizeUrl(contatti.linkedin),
      altri: (Array.isArray(contatti.altri_link) ? contatti.altri_link : [])
        .map((l: any) => ({ etichetta: str(l?.etichetta), url: normalizeUrl(l?.url) }))
        .filter((l: { url: string }) => l.url) as { etichetta: string; url: string }[],
    },
    TEXTS: texts as Record<string, string>,
    ASPETTO: { ...DEFAULT_ASPETTO, ...(EN.aspetto ?? {}) } as typeof DEFAULT_ASPETTO,
    RIQUADRI: riq as typeof DEFAULT_RIQUADRI & { titolo: string },
  };
}
export type Site = ReturnType<typeof getSite>;
