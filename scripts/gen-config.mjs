// Genera public/admin/config.yml (la configurazione del pannello) a partire da src/data/struttura.json.
// Viene eseguito a ogni "npm run build": quando cambi la struttura delle pagine dal pannello,
// dopo la pubblicazione (1-2 minuti) i moduli di Label e Contenuti si aggiornano di conseguenza.
// Se qualcosa va storto, lo script lascia la configurazione precedente e non blocca la pubblicazione.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeStruttura, keyOf, DEFAULT_STRUTTURA } from '../src/lib/structure.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/admin/config.yml');

function readJson(rel, fallback) {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')); } catch { return fallback; }
}

// ---------- mattoncini (nessun campo è obbligatorio)
const T = true;
const D = 'duplicate';
const F = (label, name, widget = 'string', extra = {}) => ({ label, name, widget, required: false, ...extra });
// Niente riquadri (widget "object"): Sveltia li tratta come obbligatori o li nasconde dietro una casella "Add".
// I campi di una sezione sono invece campi semplici con un prefisso nel nome (es. presentazione__testo),
// raggruppati in schede con "field_groups".
const pref = (prefix, fields, labelPrefix = '') =>
  fields.map((f) => ({
    ...f,
    name: prefix + f.name,
    ...(labelPrefix ? { label: `${labelPrefix}${f.label}` } : {}),
    ...(f.condition ? { condition: { ...f.condition, field: prefix + f.condition.field } } : {}),
  }));

const HTML_HINT = "Interruttore: attivo = usa il codice HTML; spento = usa il testo normale. Salvando, il contenuto dell'altra modalità viene eliminato.";
const switchF = (name = 'usa_html', label = 'Passa a HTML') => F(label, name, 'boolean', { default: false, hint: HTML_HINT, i18n: D });
const testoF = (name = 'testo', cond = 'usa_html', label = 'Testo', hint) =>
  F(label, name, 'markdown', { condition: { field: cond, eq: false }, i18n: T, ...(hint ? { hint } : {}) });
const htmlF = (name = 'html', cond = 'usa_html', label = 'Codice HTML') =>
  F(label, name, 'text', { condition: { field: cond, eq: true }, i18n: T, hint: "Incolla qui il codice HTML (iframe, video, tabelle, link...). Viene inserito così com'è." });
const BODY_HINT = 'Barra degli strumenti: grassetto, elenchi, link, tabelle, codice. Con il pulsante "Immagine con misura" scegli larghezza, posizione e didascalia. Puoi scrivere anche tag HTML.';
const LINK_HINT = 'Scrivi il link completo, per esempio https://www.linkedin.com/in/tuo-nome';

// ---------- tipi di sezione: cosa si scrive in "Contenuti" e cosa in "Label"
const TIPI = {
  presentazione: {
    nome: 'Presentazione',
    contenuto: () => [
      F('Nome', 'nome', 'string', { i18n: D }),
      F('Ruolo o mestiere', 'ruolo', 'string', { i18n: T }),
      F('Città', 'citta', 'string', { i18n: T }),
      switchF('usa_html', 'Scrivi la presentazione in HTML'),
      testoF('testo', 'usa_html', 'Testo di presentazione'),
      htmlF(),
    ],
    label: () => [],
  },
  testo: {
    nome: 'Testo',
    contenuto: () => [
      F('Titolo (facoltativo)', 'titolo', 'string', { i18n: T }),
      switchF(),
      testoF('testo', 'usa_html', 'Testo', BODY_HINT),
      htmlF(),
    ],
    label: () => [],
  },
  immagine: {
    nome: 'Immagine',
    contenuto: () => [
      F('Immagine', 'immagine', 'image', { i18n: D }),
      F('Descrizione (accessibilità)', 'alt', 'string', { i18n: T }),
      F('Didascalia', 'didascalia', 'string', { i18n: T }),
      F('Larghezza', 'larghezza', 'select', {
        options: [{ label: '50%', value: '50' }, { label: '75%', value: '75' }, { label: '100%', value: '100' }],
        default: '100', i18n: D,
      }),
    ],
    label: () => [],
  },
  riquadri: {
    nome: 'Riquadri ultimi articoli',
    contenuto: () => [
      F('Quanti articoli mostrare', 'quantita', 'number', { value_type: 'int', min: 1, max: 12, default: 3, i18n: D }),
      F('Riquadri visibili contemporaneamente (computer)', 'visibili', 'number', { value_type: 'int', min: 1, max: 5, default: 3, i18n: D }),
      F('Scorrimento automatico', 'autoplay', 'boolean', { default: false, i18n: D }),
      F("Secondi tra uno scorrimento e l'altro", 'intervallo', 'number', { value_type: 'int', min: 2, max: 30, default: 5, i18n: D, condition: { field: 'autoplay', eq: true } }),
    ],
    label: () => [
      F('Titolo della sezione', 'titolo', 'string', { i18n: T }),
      F('Testo del link "vedi tutti"', 'vedi_tutti', 'string', { i18n: T }),
    ],
  },
  elenco: {
    nome: 'Elenco ultimi articoli',
    contenuto: () => [F('Quanti articoli mostrare', 'quantita', 'number', { value_type: 'int', min: 1, max: 30, default: 5, i18n: D })],
    label: () => [
      F('Titolo della sezione', 'titolo', 'string', { i18n: T }),
      F('Testo del link "vedi tutti"', 'vedi_tutti', 'string', { i18n: T }),
    ],
  },
};

// ---------- articoli
const cover = { all: { transformations: { raster_image: { format: 'webp', quality: 85, width: 1600, height: 1200, fit: 'aspect-crop' } } } };
const articoli = {
  name: 'articoli', label: 'Articoli', label_singular: 'Articolo', folder: 'src/content/articoli',
  create: true, delete: true, duplicate: true, reorder: true, extension: 'md', slug: '{{slug}}',
  summary: '{{title}}', sortable_fields: ['date', 'title'], preview_path: 'articles/{{slug}}',
  i18n: T,
  bulk_edit: { fields: ['title', 'date', 'draft'] },
  view_filters: [
    { label: 'Bozze', field: 'draft', pattern: true },
    { label: 'Pubblicati', field: 'draft', pattern: false },
    { label: 'Con immagine', field: 'image', pattern: '.+' },
  ],
  view_groups: [{ label: 'Anno', field: 'date', pattern: '\\d{4}' }, { label: 'Bozze', field: 'draft' }],
  field_groups: [
    { name: 'contenuto', label: 'Contenuto', fields: [
      F('Titolo', 'title', 'string', { i18n: T }),
      F('Data di pubblicazione', 'date', 'datetime', { format: 'YYYY-MM-DD', date_format: 'YYYY-MM-DD', time_format: false, i18n: D }),
      F('Riassunto breve', 'description', 'text', { i18n: T, hint: "Appare nell'elenco degli articoli e sotto il titolo." }),
      switchF('usa_html', "Scrivi l'articolo in HTML"),
      F('Testo', 'body', 'markdown', { condition: { field: 'usa_html', eq: false }, i18n: T, hint: BODY_HINT }),
      htmlF(),
    ] },
    { name: 'immagine', label: 'Immagine', fields: [
      F('Immagine di copertina', 'image', 'image', { i18n: D, media_libraries: cover,
        hint: "Compare nel riquadro in home e, se vuoi, in cima all'articolo. Viene ridimensionata e ritagliata in automatico in formato 4:3 (max 1600 px). Per scegliere tu il ritaglio usa il pulsante Modifica sull'immagine prima di caricarla." }),
      F("Descrizione dell'immagine (accessibilità)", 'image_alt', 'string', { i18n: T }),
      F("Mostra l'immagine anche dentro l'articolo", 'image_in_article', 'boolean', { default: true, i18n: D }),
    ] },
    { name: 'pubblicazione', label: 'Etichette e pubblicazione', fields: [
      F('Etichette', 'tags', 'list', { default: [], i18n: T, hint: 'Parole chiave per filtrare gli articoli (es. scacchi, finanza).' }),
      F('Bozza (non pubblicare)', 'draft', 'boolean', { default: false, i18n: D, hint: "Se attivo, l'articolo non compare sul sito." }),
      F("Posizione", 'order', 'number', { value_type: 'int', min: 1, i18n: D,
        hint: "Si imposta trascinando gli articoli nell'elenco (pulsante Riordina). L'ordine scelto è quello mostrato sul sito. Gli articoli senza posizione, per esempio i nuovi, compaiono in alto." }),
    ] },
  ],
};

// ---------- struttura delle pagine (un elenco di pagine, ognuna con le sue sezioni)
const struttura = {
  name: 'struttura', label: 'Struttura', label_singular: 'Pagina', file: 'src/data/struttura.json',
  summary: '{{nome}}',
  fields: [
    F('Nome della pagina', 'nome', 'string', { hint: 'Nome interno, visibile solo nel pannello. Titolo e voce di menu si scrivono in Testi › Label.' }),
    F('Indirizzo (id)', 'id', 'string', { hint: "Minuscole, numeri e trattini, per esempio progetti (diventa /progetti/). Se è vuoto si ricava dal nome. Non cambiarlo dopo aver scritto i contenuti e non modificare home, info e articoli." }),
    F('Mostra nel menu', 'nel_menu', 'boolean', { default: true }),
    { label: 'Sezioni della pagina', name: 'sezioni', widget: 'list', required: false,
      summary: '{{fields.nome}} · {{fields.tipo}}',
      hint: 'Aggiungi, elimina o trascina le sezioni per comporre la pagina. Dopo la pubblicazione (1-2 minuti) ricarica il pannello: i campi della sezione compaiono in Testi › Contenuti e, se ha etichette, in Testi › Label.',
      fields: [
        F('Nome della sezione', 'nome', 'string'),
        F('Indirizzo interno (id)', 'id', 'string', { hint: 'Facoltativo: se è vuoto si ricava dal nome. Non cambiarlo dopo aver scritto i contenuti.' }),
        F('Tipo di sezione', 'tipo', 'select', { default: 'testo',
          options: Object.entries(TIPI).map(([value, t]) => ({ label: t.nome, value })) }),
      ] },
  ],
};

// ---------- Testi: un unico punto di ingresso (Label, Contenuti per pagina, Impostazioni)
const GENERALI = [
  ['menu_linkedin', 'Menu - LinkedIn'], ['menu_email', 'Menu - Email'], ['footer_home', 'Piè di pagina - Home'],
  ['nessun_articolo', 'Messaggio quando non ci sono articoli'], ['torna_articoli', "Link in fondo all'articolo"],
  ['cerca_placeholder', 'Elenco articoli - testo nel campo di ricerca'], ['filtro_tutti', 'Elenco articoli - filtro "tutti"'],
  ['nessun_risultato', 'Elenco articoli - nessun risultato di ricerca'], ['min_lettura', 'Articolo - "min di lettura"'],
  ['articolo_precedente', "Articolo - link all'articolo precedente"], ['articolo_successivo', "Articolo - link all'articolo successivo"],
  ['cambia_tema', 'Pulsante tema (accessibilità)'], ['slider_prev', 'Riquadri - freccia indietro (accessibilità)'], ['slider_next', 'Riquadri - freccia avanti (accessibilità)'],
];

function buildTesti(pages) {
  const files = [];

  // Label
  const groups = [
    { name: 'generali', label: 'Generali', fields: pref('generali__', GENERALI.map(([n, l]) => F(l, n, 'string', { i18n: T }))) },
    { name: 'pagine', label: 'Pagine e menu', fields: pages.flatMap((p) =>
      pref(`pagine__${keyOf(p.id)}__`, [F('Voce di menu', 'menu', 'string', { i18n: T }), F('Titolo della pagina', 'titolo', 'string', { i18n: T })], `${p.nome} · `)) },
  ];
  const sezioniLabel = [];
  for (const p of pages) for (const s of p.sezioni) {
    const fields = TIPI[s.tipo].label();
    if (fields.length) sezioniLabel.push(...pref(`sezioni__${keyOf(p.id)}_${keyOf(s.id)}__`, fields, `${p.nome} › ${s.nome} · `));
  }
  if (sezioniLabel.length) groups.push({ name: 'sezioni', label: 'Sezioni', fields: sezioniLabel });
  files.push({ label: 'Label', name: 'label', file: 'src/data/label.{{locale}}.json', i18n: T, field_groups: groups });

  // Contenuti, uno per pagina; ogni sezione è una scheda
  for (const p of pages) {
    const field_groups = p.sezioni.map((s) => ({
      name: keyOf(s.id), label: `${s.nome} (${TIPI[s.tipo].nome})`, fields: pref(`${keyOf(s.id)}__`, TIPI[s.tipo].contenuto()),
    }));
    if (!field_groups.length) continue;
    files.push({ label: `Contenuti · ${p.nome}`, name: `contenuti_${keyOf(p.id)}`, file: `src/data/pagine/${p.id}.{{locale}}.json`, i18n: T, field_groups });
  }

  // Impostazioni generali
  files.push({ label: 'Impostazioni del sito', name: 'impostazioni', file: 'src/data/sito.{{locale}}.json', i18n: T, field_groups: [
    { name: 'sito', label: 'Sito', fields: [
      F('Nome del sito', 'titolo_sito', 'string', { i18n: D, hint: 'Compare nel titolo della scheda del browser e nel piè di pagina.' }),
      F('Monogramma (in alto a sinistra)', 'monogramma', 'string', { i18n: D, hint: 'Due o tre lettere, per esempio le tue iniziali.' }),
      F('Descrizione del sito', 'descrizione', 'text', { i18n: T, hint: 'Usata dai motori di ricerca.' }),
      ...pref('footer__', [switchF(), testoF('testo', 'usa_html', 'Testo normale'), htmlF()], 'Piè di pagina · '),
    ] },
    { name: 'contatti', label: 'Contatti e link', fields: pref('contatti__', [
      F('Email', 'email', 'string', { i18n: D, hint: "Scrivi l'indirizzo (nome@dominio.it) oppure un link mailto:." }),
      F('Link LinkedIn (lascia vuoto per nasconderlo)', 'linkedin', 'string', { i18n: D, hint: LINK_HINT }),
      { label: 'Altri link esterni (in fondo alla pagina)', name: 'altri_link', widget: 'list', required: false, i18n: T,
        summary: '{{fields.etichetta}}', hint: "Instagram, GitHub, WhatsApp... Il link viene usato esattamente come lo scrivi.",
        fields: [F('Etichetta', 'etichetta', 'string'), F('Link', 'url', 'string', { hint: LINK_HINT })] },
    ]) },
    { name: 'aspetto', label: 'Aspetto ed effetti', fields: pref('aspetto__', [
      F('Tema iniziale', 'tema_predefinito', 'select', { i18n: D, default: 'scuro', hint: 'Chi usa il pulsante del tema vede la propria scelta.',
        options: [{ label: 'Scuro', value: 'scuro' }, { label: 'Chiaro', value: 'chiaro' }, { label: 'Come il dispositivo', value: 'sistema' }] }),
      F('Mostra il pulsante per cambiare tema', 'mostra_pulsante_tema', 'boolean', { default: true, i18n: D }),
      F('Cursore circolare personalizzato', 'cursore_personalizzato', 'boolean', { default: true, i18n: D }),
      F('Alone arancione che segue il mouse', 'alone_mouse', 'boolean', { default: true, i18n: D }),
    ]) },
  ] });

  // Le lingue vanno attivate sia sulla collezione sia su ogni file (altrimenti non compaiono le schede English/Italiano)
  return { name: 'testi', label: 'Testi', i18n: T, files };
}

// ---------- controlli: nessun nome duplicato tra campi "fratelli" (altrimenti il pannello non si apre)
function check(cfg) {
  const problems = [];
  const walk = (fields, where) => {
    const seen = new Set();
    // le condizioni devono puntare a un campo dello stesso livello (anche in un'altra scheda)
    const names = new Set((fields || []).map((f) => f.name));
    for (const f of fields || []) if (f.condition && !names.has(f.condition.field)) problems.push(`${where}.${f.name}: condizione su campo inesistente ${f.condition.field}`);
    for (const f of fields || []) {
      if (!f.name) problems.push(`${where}: campo senza nome`);
      if (f.widget === 'object') problems.push(`${where}.${f.name}: i riquadri (object) non sono ammessi`);
      if (seen.has(f.name)) problems.push(`${where}: nome duplicato "${f.name}"`);
      seen.add(f.name);
      if (f.fields) walk(f.fields, `${where}.${f.name}`);
    }
  };
  const names = new Set();
  for (const c of cfg.collections) {
    if (names.has(c.name)) problems.push(`collezione duplicata ${c.name}`);
    names.add(c.name);
    if (c.fields) walk(c.fields, c.name);
    if (c.field_groups) walk(c.field_groups.flatMap((g) => g.fields), c.name);
    const fnames = new Set();
    for (const f of c.files || []) {
      if (fnames.has(f.name)) problems.push(`${c.name}: file duplicato ${f.name}`);
      fnames.add(f.name);
      if (f.fields) walk(f.fields, `${c.name}/${f.name}`);
      if (f.field_groups) walk(f.field_groups.flatMap((g) => g.fields), `${c.name}/${f.name}`);
    }
  }
  return problems;
}

export function buildConfig(rawStruttura) {
  const pages = normalizeStruttura(rawStruttura);
  return {
    backend: { name: 'github', repo: 'zua-z/personal-website', branch: 'main' },
    site_url: 'https://personal-website.zuanazzienrico.workers.dev',
    display_url: 'https://personal-website.zuanazzienrico.workers.dev',
    i18n: { structure: 'multiple_files', locales: ['en', 'it'], default_locale: 'en', omit_default_locale_from_file_path: true, initial_locales: 'all' },
    media_folder: 'public/images/uploads',
    public_folder: '/images/uploads',
    locale: 'it',
    media_libraries: { all: { slugify_filename: true, max_file_size: 15728640,
      transformations: { raster_image: { format: 'webp', quality: 85, width: 1920, height: 1920 } } } },
    collections: [articoli, buildTesti(pages), struttura],
  };
}

function main() {
  try {
    const cfg = buildConfig(readJson('src/data/struttura.json', DEFAULT_STRUTTURA));
    const problems = check(cfg);
    if (problems.length) throw new Error(problems.join('; '));
    const header = '# Generato da scripts/gen-config.mjs a partire da src/data/struttura.json: non modificare a mano.\n';
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, header + JSON.stringify(cfg, null, 2) + '\n');
    console.log(`[gen-config] pannello generato (${cfg.collections[1].files.length} file in Testi)`);
  } catch (e) {
    console.warn('[gen-config] configurazione non aggiornata, resta quella precedente:', e.message);
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
