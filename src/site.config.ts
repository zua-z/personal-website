// Impostazioni generali, etichette (Label) e contenuti delle sezioni, in inglese e italiano.
// Inglese = file senza suffisso (sito.json, label.json...), italiano = file con ".it".
// I campi italiani vuoti usano l'inglese per i contenuti; le etichette usano invece i testi di default
// nella lingua giusta.
import { normalizeUrl } from './lib/url';
import { paths, type Lang } from './lib/i18n';
import { STRUTTURA, file, merge, pageData, rawPageData, group, sectionKey, type PageDef, type Section } from './lib/pages';

// Testi segnaposto in italiano delle versioni precedenti: se sono ancora nel file inglese vengono ignorati.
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

const EN: Record<string, any> = stripLegacy(file('sito.json') ?? {});
const IT: Record<string, any> = file('sito.it.json') ?? {};
const LAB: Record<Lang, Record<string, any>> = { en: file('label.json') ?? {}, it: file('label.it.json') ?? {} };

const str = (v: unknown, fallback = '') => (typeof v === 'string' && v.trim() !== '' ? v : fallback);
const filled = (o: any): Record<string, string> =>
  Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => typeof v === 'string' && (v as string).trim() !== '')) as Record<string, string>;
const keyOf = (id: string) => id.replace(/-/g, '_');

const DEFAULT_TEXTS: Record<Lang, Record<string, string>> = {
  en: {
    menu_info: 'About', menu_articoli: 'Articles', menu_linkedin: 'LinkedIn', menu_email: 'Email',
    footer_home: 'Home', home_titolo_articoli: 'Latest articles', vedi_tutti: 'View all',
    titolo_pagina_articoli: 'Articles', nessun_articolo: 'No articles yet.', torna_articoli: 'All articles',
    cerca_placeholder: 'Search articles', filtro_tutti: 'All', nessun_risultato: 'No articles match your search.',
    min_lettura: 'min read', articolo_precedente: 'Previous article', articolo_successivo: 'Next article',
    cambia_tema: 'Toggle light/dark theme', slider_prev: 'Previous', slider_next: 'Next',
    lingua: 'Language', link_esterni: 'External links', altri_articoli: 'More articles',
    cta_contatti: "Let's talk", contattami: 'Get in touch', social: 'Social media', leggi: 'Read more',
    menu_altro: 'Other', torna_altro: 'Back to Other', categoria_altro: 'Other',
    badge_new: 'New', badge_achievement: 'Achievement',
    menu_aria: 'Menu', non_trovata_titolo: 'Page not found', non_trovata_testo: 'The page you are looking for does not exist or has moved.', torna_home: 'Back to home',
  },
  it: {
    menu_info: 'Chi sono', menu_articoli: 'Articoli', menu_linkedin: 'LinkedIn', menu_email: 'Email',
    footer_home: 'Home', home_titolo_articoli: 'Ultimi articoli', vedi_tutti: 'Vedi tutti',
    titolo_pagina_articoli: 'Articoli', nessun_articolo: 'Ancora nessun articolo.', torna_articoli: 'Tutti gli articoli',
    cerca_placeholder: 'Cerca negli articoli', filtro_tutti: 'Tutti', nessun_risultato: 'Nessun articolo corrisponde alla ricerca.',
    min_lettura: 'min di lettura', articolo_precedente: 'Articolo precedente', articolo_successivo: 'Articolo successivo',
    cambia_tema: 'Cambia tema chiaro/scuro', slider_prev: 'Precedente', slider_next: 'Successivo',
    lingua: 'Lingua', link_esterni: 'Link esterni', altri_articoli: 'Altri articoli',
    cta_contatti: 'Contattami', contattami: 'Contattami', social: 'Social', leggi: 'Leggi',
    menu_altro: 'Altro', torna_altro: 'Torna ad Altro', categoria_altro: 'Altro',
    badge_new: 'Nuovo', badge_achievement: 'Achievement',
    menu_aria: 'Menu', non_trovata_titolo: 'Pagina non trovata', non_trovata_testo: 'La pagina che cerchi non esiste o è stata spostata.', torna_home: 'Torna alla home',
  },
};

const DEFAULT_ASPETTO = { tema_predefinito: 'scuro', mostra_pulsante_tema: true, cursore_personalizzato: true, alone_mouse: true };

export type Block = { usa_html?: boolean; testo?: string; html?: string };
const asBlock = (v: any): Block => (v && typeof v === 'object' ? v : {});

// ---------- Label globali (testi fissi dell'interfaccia)
function globalLabels(lang: Lang): Record<string, string> {
  const legacy = filled((lang === 'it' ? IT : EN).testi); // vecchio modulo "Altre scritte"
  return { ...DEFAULT_TEXTS[lang], ...legacy, ...filled(group(LAB[lang], 'generali')) };
}

// ---------- Label di pagina (menu e titolo) e di sezione
export function pageLabels(lang: Lang, page: PageDef): { menu: string; titolo: string; descrizione: string } {
  const g = { ...DEFAULT_TEXTS[lang], ...filled((lang === 'it' ? IT : EN).testi) };
  let menu = page.nome;
  let titolo = '';
  if (page.id === 'info') menu = g.menu_info;
  if (page.id === 'articoli') { menu = g.menu_articoli; titolo = g.titolo_pagina_articoli; }
  if (page.id === 'other') menu = g.menu_altro;
  if (page.id === 'home') menu = g.footer_home;
  // 1) modulo "Contenuti" della pagina (solo la lingua richiesta), 2) vecchio gruppo "Pagine e menu" di Label
  const own = { ...group(LAB[lang], `pagine__${keyOf(page.id)}`), ...filled(group(rawPageData(page.id, lang), 'pagina')) };
  const menuFinal = str(own.menu, menu);
  return { menu: menuFinal, titolo: str(own.titolo, titolo || menuFinal), descrizione: str(own.descrizione) };
}

export function sectionLabels(lang: Lang, page: PageDef, sec: Section): Record<string, string> {
  const g = { ...DEFAULT_TEXTS[lang], ...filled((lang === 'it' ? IT : EN).testi) };
  const base: Record<string, string> =
    sec.tipo === 'riquadri' || sec.tipo === 'elenco' ? { titolo: g.home_titolo_articoli, vedi_tutti: g.vedi_tutti } : {};
  const own = group(LAB[lang], `sezioni__${keyOf(page.id)}_${sectionKey(sec)}`);
  return { ...base, ...filled(own) };
}

// ---------- Contenuto di una sezione (con i dati delle versioni precedenti come riserva)
export function legacySection(lang: Lang, page: PageDef, sec: Section, legacyInfo?: any): Record<string, any> {
  const d: Record<string, any> = lang === 'it' ? merge(EN, IT) : EN;
  if (page.id === 'home') {
    if (sec.id === 'presentazione') {
      const h = d.hero ?? {};
      return { nome: h.nome, ruolo: h.ruolo, citta: h.citta, usa_html: !!h.bio_usa_html, testo: Array.isArray(h.bio) ? h.bio.join('\n\n') : '', html: h.bio_html };
    }
    if (sec.id === 'intro') return asBlock(d.blocco_alto ?? (d.html_home_alto ? { usa_html: true, html: d.html_home_alto } : {}));
    if (sec.id === 'chiusura') return asBlock(d.blocco_basso ?? (d.html_home_basso ? { usa_html: true, html: d.html_home_basso } : {}));
    if (sec.id === 'riquadri') return { ...(EN.slider ?? {}), ...(EN.riquadri ?? {}) };
  }
  if (page.id === 'info' && sec.id === 'testo' && legacyInfo) return legacyInfo;
  return {};
}

export function sectionData(lang: Lang, page: PageDef, sec: Section, legacyInfo?: any): Record<string, any> {
  const own = group(pageData(page.id, lang), sectionKey(sec));
  return merge(legacySection(lang, page, sec, legacyInfo), own);
}

export function getSite(lang: Lang) {
  const d: Record<string, any> = lang === 'it' ? merge(EN, IT) : EN;
  const contatti = group(d, 'contatti');
  return {
    SITE_TITLE: str(d.titolo_sito, 'Your name'),
    SITE_MONOGRAM: str(d.monogramma, 'YN'),
    SITE_DESCRIPTION: str(d.descrizione),
    FAVICON: str(EN.favicon),
    SOCIAL_IMAGE: str(EN.immagine_social),
    SITE_URL: str(EN.indirizzo_sito).replace(/\/+$/, ''),
    ACCENT: str(group(EN, 'aspetto').colore_accento),
    BLOCKS: { footer: asBlock(group(d, 'footer')) },
    LINKS: {
      email: str(contatti.email),
      linkedin: normalizeUrl(contatti.linkedin),
      altri: (Array.isArray(contatti.altri_link) ? contatti.altri_link : [])
        .map((l: any) => ({ etichetta: str(l?.etichetta), url: normalizeUrl(l?.url) }))
        .filter((l: { url: string }) => l.url) as { etichetta: string; url: string }[],
    },
    TEXTS: globalLabels(lang),
    ASPETTO: { ...DEFAULT_ASPETTO, ...group(EN, 'aspetto') } as typeof DEFAULT_ASPETTO,
    NAV: STRUTTURA.filter((p) => p.nel_menu).map((p) => ({ id: p.id, href: paths.page(lang, p.id), label: pageLabels(lang, p).menu })),
  };
}
export type Site = ReturnType<typeof getSite>;
