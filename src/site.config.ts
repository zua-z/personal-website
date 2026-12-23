// Legge i testi dal file src/data/sito.json, modificabile dal pannello /admin.
// Tutto ciò che non è ancora stato compilato dal pannello usa i valori di default qui sotto.
import sito from './data/sito.json';
import { normalizeUrl } from './lib/url';

const raw = sito as Record<string, any>;
const s = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);

export const SITE_TITLE = s(raw.titolo_sito, 'Il tuo nome');
export const SITE_MONOGRAM = s(raw.monogramma, 'TN');
export const SITE_DESCRIPTION = s(raw.descrizione);

const hero = raw.hero ?? {};
export const HERO = {
  name: s(hero.nome, 'Il tuo nome'),
  role: s(hero.ruolo),
  location: s(hero.citta),
  bio: (Array.isArray(hero.bio) ? hero.bio : []) as string[],
  usaHtml: !!hero.bio_usa_html,
  html: s(hero.bio_html),
};

// Blocchi di contenuto: testo normale oppure HTML (interruttore nel pannello)
export type Block = { usa_html?: boolean; testo?: string; html?: string };
const asBlock = (v: any, legacyHtml?: string): Block =>
  v && typeof v === 'object' ? v : legacyHtml ? { usa_html: true, html: legacyHtml } : {};
export const BLOCKS = {
  alto: asBlock(raw.blocco_alto, raw.html_home_alto),
  basso: asBlock(raw.blocco_basso, raw.html_home_basso),
  footer: asBlock(raw.footer),
};

// Contatti e link esterni
const contatti = raw.contatti ?? {};
export const LINKS = {
  email: s(contatti.email),
  linkedin: normalizeUrl(contatti.linkedin),
  altri: (Array.isArray(contatti.altri_link) ? contatti.altri_link : [])
    .map((l: any) => ({ etichetta: s(l?.etichetta), url: normalizeUrl(l?.url) }))
    .filter((l: { etichetta: string; url: string }) => l.url) as { etichetta: string; url: string }[],
};

const DEFAULT_TEXTS = {
  menu_info: 'Info',
  menu_articoli: 'Articoli',
  menu_linkedin: 'LinkedIn',
  menu_email: 'Email',
  footer_home: 'Home',
  home_titolo_articoli: 'Ultimi articoli',
  vedi_tutti: 'Vedi tutti',
  titolo_pagina_articoli: 'Articoli',
  nessun_articolo: 'Ancora nessun articolo.',
  torna_articoli: 'Tutti gli articoli',
  cerca_placeholder: 'Cerca negli articoli',
  filtro_tutti: 'Tutti',
  nessun_risultato: 'Nessun articolo corrisponde alla ricerca.',
  min_lettura: 'min di lettura',
  articolo_precedente: 'Articolo precedente',
  articolo_successivo: 'Articolo successivo',
  cambia_tema: 'Cambia tema chiaro/scuro',
  slider_prev: 'Precedente',
  slider_next: 'Successivo',
};
const testi: Record<string, string> = {};
for (const [k, v] of Object.entries((raw.testi ?? {}) as Record<string, unknown>)) {
  if (typeof v === 'string' && v.trim() !== '') testi[k] = v; // i campi lasciati vuoti usano il testo di default
}
export const TEXTS = { ...DEFAULT_TEXTS, ...testi };

// Aspetto ed effetti
const DEFAULT_ASPETTO = {
  tema_predefinito: 'scuro', // scuro | chiaro | sistema
  mostra_pulsante_tema: true,
  cursore_personalizzato: true,
  alone_mouse: true,
};
export const ASPETTO = { ...DEFAULT_ASPETTO, ...(raw.aspetto ?? {}) };

// Riquadri nella home: sono gli ultimi articoli
const legacy = raw.slider ?? {};
const DEFAULT_RIQUADRI = {
  mostra: true,
  titolo: 'Ultimi articoli',
  quantita: 3,
  visibili: 3,
  autoplay: false,
  intervallo: 5,
  mostra_elenco: false,
};
export const RIQUADRI = {
  ...DEFAULT_RIQUADRI,
  ...Object.fromEntries(
    ['mostra', 'titolo', 'visibili', 'autoplay', 'intervallo']
      .filter((k) => legacy[k] !== undefined)
      .map((k) => [k, legacy[k]])
  ),
  ...(raw.riquadri ?? {}),
};
RIQUADRI.quantita = Math.min(12, Math.max(1, Number(RIQUADRI.quantita) || 3));
RIQUADRI.visibili = Math.min(5, Math.max(1, Number(RIQUADRI.visibili) || 3));
RIQUADRI.intervallo = Math.max(2, Number(RIQUADRI.intervallo) || 5);
