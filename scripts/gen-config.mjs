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
      F('Ruolo o mestiere', 'ruolo', 'string', { i18n: T, hint: 'Compare sotto il nome, nel colore di accento e più piccolo.' }),
      F('Dimensione del nome', 'dimensione', 'select', { default: 'medio', i18n: D,
        options: [{ label: 'Piccolo', value: 'piccolo' }, { label: 'Medio (consigliato)', value: 'medio' }, { label: 'Grande', value: 'grande' }] }),
      F('Città', 'citta', 'string', { i18n: T }),
      F('Foto (facoltativa)', 'foto', 'image', { i18n: D, hint: 'Compare accanto al testo di presentazione.' }),
      F('Forma della foto', 'foto_forma', 'select', { default: 'rotonda', i18n: D, options: [{ label: 'Rotonda', value: 'rotonda' }, { label: 'Rettangolare (verticale)', value: 'rettangolare' }] }),
      F('Punto da tenere al centro: orizzontale (0 = sinistra, 100 = destra)', 'foto_x', 'number', { value_type: 'int', min: 0, max: 100, default: 50, i18n: D, hint: 'Serve quando la foto viene ritagliata: sposta il taglio verso il soggetto.' }),
      F('Punto da tenere al centro: verticale (0 = alto, 100 = basso)', 'foto_y', 'number', { value_type: 'int', min: 0, max: 100, default: 50, i18n: D }),
      F('Descrizione della foto (accessibilità)', 'foto_alt', 'string', { i18n: T }),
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
      F('Dove sta la foto quadrata (se ci sono foto)', 'lato_foto', 'select', { default: 'destra', i18n: D, hint: 'Scegli il lato in cui la foto quadrata copre in parte quella larga, così non nasconde il soggetto.',
        options: [{ label: 'A destra', value: 'destra' }, { label: 'A sinistra', value: 'sinistra' }] }),
      { label: 'Foto accanto al testo (facoltative)', name: 'foto', widget: 'list', required: false, i18n: T, summary: '{{fields.didascalia}}',
        hint: 'Le foto stanno a fianco del testo, a coppie: la prima è larga, la seconda è quadrata e la copre in parte. Aggiungile e riordinale in inglese, poi in italiano usa "Copy from English".',
        fields: [F('Foto', 'immagine', 'image', { i18n: D }), F('Descrizione (accessibilità)', 'alt', 'string', { i18n: T }), F('Didascalia (facoltativa)', 'didascalia', 'string', { i18n: T }), F('Link (facoltativo)', 'link', 'string', { i18n: D, hint: LINK_HINT })] },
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
      F('Aspetto', 'stile', 'select', { default: 'cards', i18n: D,
        options: [{ label: 'Card (la più recente è piena di colore)', value: 'cards' }, { label: 'Slider con le immagini di copertina', value: 'slider' }] }),
      F('Quanti articoli mostrare', 'quantita', 'number', { value_type: 'int', min: 1, max: 12, default: 3, i18n: D }),
      F('Quali articoli', 'categorie', 'select', { default: 'tutte', i18n: D, options: [{ label: 'Tutti, di lavoro e Altro (mix)', value: 'tutte' }, { label: 'Solo articoli di lavoro', value: 'lavoro' }, { label: 'Solo Altro', value: 'altro' }] }),
      F('In che ordine', 'ordine', 'select', { default: 'data', i18n: D, options: [{ label: 'I più recenti per data', value: 'data' }, { label: "Come ordinati nell'elenco Articoli", value: 'manuale' }] }),
      F('Formato delle immagini', 'formato_immagini', 'select', { default: '16-9', i18n: D, hint: 'Un formato più largo rende le immagini più basse.',
        options: [{ label: 'Panoramico 16:9 (consigliato)', value: '16-9' }, { label: 'Largo 3:2', value: '3-2' }, { label: 'Classico 4:3', value: '4-3' }, { label: 'Quadrato 1:1', value: '1-1' }] }),
      F('Come stanno nel riquadro', 'adattamento_immagini', 'select', { default: 'auto', i18n: D, hint: "Automatico: l'immagine si vede tutta, senza tagli, adattata al riquadro.",
        options: [{ label: "Automatico: si vede tutta l'immagine (consigliato)", value: 'auto' }, { label: 'Riempiono il riquadro (ritagliate ai bordi)', value: 'riempi' }, { label: 'Mai ingrandite (solo ridotte se servono)', value: 'scala' }] }),
      F('Riquadri visibili contemporaneamente (solo slider, computer)', 'visibili', 'number', { value_type: 'int', min: 1, max: 5, default: 3, i18n: D }),
      F('Scorrimento automatico', 'autoplay', 'boolean', { default: false, i18n: D }),
      F("Secondi tra uno scorrimento e l'altro", 'intervallo', 'number', { value_type: 'int', min: 2, max: 30, default: 5, i18n: D, condition: { field: 'autoplay', eq: true } }),
    ],
    label: () => [
      F('Titolo della sezione', 'titolo', 'string', { i18n: T }),
      F('Testo del link "vedi tutti"', 'vedi_tutti', 'string', { i18n: T }),
    ],
  },
  passi: {
    nome: 'Mappa ad albero (passi collegati)',
    contenuto: () => [
      F('Titolo (facoltativo)', 'titolo', 'string', { i18n: T }),
      F('Disposizione', 'disposizione', 'select', { default: 'linea', i18n: D,
        options: [{ label: 'In linea, con filo tratteggiato', value: 'linea' }, { label: 'A scalini', value: 'scalini' }] }),
      F('Segno nei cerchi', 'marcatore', 'select', { default: 'numeri', i18n: D,
        options: [{ label: 'Numeri 1, 2, 3', value: 'numeri' }, { label: 'Pallini (senza numeri)', value: 'punti' }] }),
      { label: 'Passi', name: 'voci', widget: 'list', required: false, i18n: T, summary: '{{fields.testo}}',
        hint: "Per esempio un percorso o le esperienze di lavoro. Trascina per cambiare l'ordine: i numeri sono automatici.",
        fields: [F('Titolo del passo', 'testo', 'string', { i18n: T }), F('Riga di dettaglio (facoltativa)', 'dettaglio', 'string', { i18n: T }), F('Periodo o data (facoltativo)', 'periodo', 'string', { i18n: T })] },
      F('Titolo Skills (facoltativo)', 'strumenti_titolo', 'string', { i18n: T, hint: 'Es. Skills. Compare a destra della mappa, più piccolo di Experience.' }),
      F('Titolo gruppo Technical', 'strumenti_tecnici_titolo', 'string', { i18n: T, hint: 'Es. Technical. Sotto Skills.' }),
      { label: 'Skills tecniche', name: 'strumenti_tecnici', widget: 'list', required: false, i18n: D, summary: '{{fields.nome}}',
        hint: 'Lista Technical. I nomi restano uguali in tutte le lingue. Trascina per cambiare l\'ordine.',
        fields: [F('Nome', 'nome', 'string', { i18n: D })] },
      F('Titolo gruppo General', 'strumenti_generali_titolo', 'string', { i18n: T, hint: 'Es. General. Sotto Technical.' }),
      { label: 'Skills generali', name: 'strumenti_generali', widget: 'list', required: false, i18n: D, summary: '{{fields.nome}}',
        hint: 'Lista General. Lascia vuota se non serve ancora. I nomi restano uguali in tutte le lingue.',
        fields: [F('Nome', 'nome', 'string', { i18n: D })] },
    ],
    label: () => [],
  },
  collage: {
    nome: 'Foto in composizione',
    contenuto: () => [
      F('Titolo (facoltativo)', 'titolo', 'string', { i18n: T }),
      F('Testo breve (facoltativo)', 'testo', 'text', { i18n: T }),
      F('Dove sta la foto quadrata', 'lato_foto', 'select', { default: 'destra', i18n: D, hint: 'Scegli il lato in cui la foto quadrata copre in parte quella larga, così non nasconde il soggetto.',
        options: [{ label: 'A destra', value: 'destra' }, { label: 'A sinistra', value: 'sinistra' }] }),
      { label: 'Foto', name: 'voci', widget: 'list', required: false, i18n: T, summary: '{{fields.didascalia}}',
        hint: 'Le foto si dispongono a coppie: la prima è larga, la seconda è quadrata e la copre in parte. Dalla terza in poi si ripete, specchiato.',
        fields: [F('Foto', 'immagine', 'image', { i18n: D }), F('Descrizione (accessibilità)', 'alt', 'string', { i18n: T }), F('Didascalia (facoltativa)', 'didascalia', 'string', { i18n: T }), F('Link (facoltativo)', 'link', 'string', { i18n: D, hint: LINK_HINT })] },
    ],
    label: () => [],
  },
  voci: {
    nome: 'Elenco con titolo e voci',
    contenuto: () => [
      F('Titolo', 'titolo', 'string', { i18n: T }),
      F('Testo di accompagnamento', 'testo', 'text', { i18n: T }),
      F('Testo del pulsante (facoltativo)', 'bottone_testo', 'string', { i18n: T }),
      F('Link del pulsante', 'bottone_link', 'string', { i18n: D, hint: LINK_HINT }),
      { label: 'Voci', name: 'voci', widget: 'list', required: false, i18n: T, summary: '{{fields.titolo}}',
        hint: 'Per esempio premi, esperienze, certificazioni: una riga piccola (anno o etichetta) e un titolo.',
        fields: [F('Etichetta (es. anno)', 'etichetta', 'string', { i18n: T }), F('Titolo', 'titolo', 'string', { i18n: T }), F('Riga di dettaglio (facoltativa)', 'dettaglio', 'string', { i18n: T }), F('Link (facoltativo)', 'link', 'string', { i18n: D, hint: LINK_HINT })] },
    ],
    label: () => [],
  },
  cta: {
    nome: 'Invito finale',
    contenuto: () => [
      F('Frase', 'testo', 'markdown', { i18n: T, hint: 'Metti tra **doppi asterischi** le parole da colorare nel colore di accento.' }),
      F('Testo del pulsante (facoltativo)', 'bottone_testo', 'string', { i18n: T, hint: "Se vuoto usa il testo di default di Label." }),
      F('Link del pulsante (facoltativo)', 'bottone_link', 'string', { i18n: D, hint: 'Se vuoto usa la tua email. ' + LINK_HINT }),
    ],
    label: () => [],
  },
  galleria: {
    nome: 'Galleria di immagini',
    contenuto: () => [
      F('Titolo (facoltativo)', 'titolo', 'string', { i18n: T }),
      { label: 'Immagini', name: 'voci', widget: 'list', required: false, i18n: T, summary: '{{fields.etichetta}}',
        hint: 'Trascina per cambiare l\'ordine. Il link è facoltativo.',
        fields: [F('Immagine', 'immagine', 'image', { i18n: D }), F('Etichetta', 'etichetta', 'string', { i18n: T }), F('Descrizione (accessibilità)', 'alt', 'string', { i18n: T }), F('Link (facoltativo)', 'link', 'string', { i18n: D, hint: LINK_HINT })] },
    ],
    label: () => [],
  },
  elenco: {
    nome: 'Elenco ultimi articoli',
    contenuto: () => [
      F('Quanti articoli mostrare', 'quantita', 'number', { value_type: 'int', min: 1, max: 30, default: 5, i18n: D }),
      F('Quali articoli', 'categorie', 'select', { default: 'tutte', i18n: D, options: [{ label: 'Tutti, di lavoro e Altro (mix)', value: 'tutte' }, { label: 'Solo articoli di lavoro', value: 'lavoro' }, { label: 'Solo Altro', value: 'altro' }] }),
      F('In che ordine', 'ordine', 'select', { default: 'data', i18n: D, options: [{ label: 'I più recenti per data', value: 'data' }, { label: "Come ordinati nell'elenco Articoli", value: 'manuale' }] }),
    ],
    label: () => [
      F('Titolo della sezione', 'titolo', 'string', { i18n: T }),
      F('Testo del link "vedi tutti"', 'vedi_tutti', 'string', { i18n: T }),
    ],
  },
};

// ---------- articoli
const cover = { all: { transformations: { raster_image: { format: 'webp', quality: 85, width: 1600, height: 900, fit: 'aspect-crop' } } } };
const articoli = {
  name: 'articoli', label: 'Articoli', label_singular: 'Articolo', folder: 'src/content/articoli',
  create: true, delete: true, duplicate: true, reorder: true, extension: 'md', slug: '{{slug}}',
  summary: '{{title}}', sortable_fields: ['date', 'title'], preview_path: 'articles/{{slug}}',
  i18n: T,
  bulk_edit: { fields: ['title', 'date', 'categoria', 'draft', 'achievement'] },
  view_filters: [
    { label: 'Solo lavoro', field: 'categoria', pattern: 'lavoro' },
    { label: 'Solo Altro', field: 'categoria', pattern: 'altro' },
    { label: 'Bozze', field: 'draft', pattern: true },
    { label: 'Pubblicati', field: 'draft', pattern: false },
    { label: 'Con stella (achievement)', field: 'achievement', pattern: true },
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
        hint: "Compare nel riquadro in home e, se vuoi, in cima all'articolo. Viene ridimensionata e ritagliata in automatico in formato 16:9 (max 1600 px). Per scegliere tu il ritaglio usa il pulsante Modifica sull'immagine prima di caricarla." }),
      F("Descrizione dell'immagine (accessibilità)", 'image_alt', 'string', { i18n: T }),
      F("Mostra l'immagine anche dentro l'articolo", 'image_in_article', 'boolean', { default: true, i18n: D }),
      F("Come sta nel riquadro (copertina)", 'image_fit', 'select', { default: 'adatta', i18n: D, hint: 'Adatta: si vede tutta, senza tagli (ideale per loghi e grafiche). Riempi: copre il riquadro e ritaglia ai bordi (ideale per foto).',
        options: [{ label: "Adatta: si vede tutta l'immagine (consigliato)", value: 'adatta' }, { label: 'Riempi: ritaglia ai bordi', value: 'riempi' }] }),
      F("Dimensione dell'immagine nell'articolo", 'image_size', 'select', { default: 'media', i18n: D, hint: 'Vale solo per la copertina in cima. Le immagini inserite nel testo hanno la loro larghezza.',
        options: [{ label: 'Piccola', value: 'piccola' }, { label: 'Media (consigliato)', value: 'media' }, { label: 'Grande', value: 'grande' }] }),
    ] },
    { name: 'pubblicazione', label: 'Etichette e pubblicazione', fields: [
      F('Etichette', 'tags', 'list', { default: [], i18n: T, hint: 'Parole chiave per filtrare gli articoli (es. scacchi, finanza).' }),
      F('Categoria', 'categoria', 'select', { default: 'lavoro', i18n: D, hint: 'Lavoro compare in Articoli, Altro compare nella pagina Altro (progetti non legati al lavoro). Lo slider in home mescola entrambi per data.',
        options: [{ label: 'Lavoro (work)', value: 'lavoro' }, { label: 'Altro (other)', value: 'altro' }] }),
      F('Stella (achievement)', 'achievement', 'boolean', { default: false, i18n: D, hint: 'Se attivo, sull’articolo compare una stella (traguardo / achievement).' }),
      F('Bozza (non pubblicare)', 'draft', 'boolean', { default: false, i18n: D, hint: "Se attivo, l'articolo non compare sul sito." }),
      F("Posizione", 'order', 'number', { value_type: 'int', min: 1, i18n: D,
        hint: "Si imposta trascinando gli articoli nell'elenco (pulsante Riordina). L'ordine scelto è quello mostrato sul sito. Gli articoli senza posizione, per esempio i nuovi, compaiono in alto." }),
    ] },
  ],
};

// ---------- struttura delle pagine (un elenco di pagine, ognuna con le sue sezioni)
const struttura = {
  name: 'struttura', label: 'Struttura', label_singular: 'Pagina', file: 'src/data/struttura.json',
  summary: '{{nome}}', identifier_field: 'nome',
  fields: [
    F('Nome della pagina', 'nome', 'string', { hint: 'Nome interno, visibile solo nel pannello. Titolo e voce di menu si scrivono in Testi › Label.' }),
    F('Indirizzo (id)', 'id', 'string', { hint: "Minuscole, numeri e trattini, per esempio progetti (diventa /progetti/). Se è vuoto si ricava dal nome. Non cambiarlo dopo aver scritto i contenuti e non modificare home, info e articoli." }),
    F('Mostra nel menu', 'nel_menu', 'boolean', { default: true }),
    F('Elenco di articoli nella pagina', 'categoria_articoli', 'select', { default: 'nessuna', hint: "Per le pagine Articoli e Altro è già impostato. Qui puoi mostrare l'elenco con ricerca e filtri anche in un'altra pagina.",
      options: [{ label: 'Nessun elenco', value: 'nessuna' }, { label: 'Articoli di lavoro', value: 'lavoro' }, { label: 'Altro', value: 'altro' }, { label: 'Tutti gli articoli', value: 'tutte' }] }),
    F("Barra di ricerca nell'elenco articoli", 'mostra_ricerca', 'boolean', { default: false, hint: "Mostra la barra \"Cerca\" sopra l'elenco. I filtri per etichetta compaiono comunque se gli articoli hanno etichette." }),
    F('Mostra il titolo della pagina in alto', 'mostra_titolo', 'boolean', { default: true, hint: 'Disattivalo se la prima sezione ha già un suo titolo grande.' }),
    { label: 'Sezioni della pagina', name: 'sezioni', widget: 'list', required: false,
      summary: '{{fields.nome}} ({{fields.tipo}})',
      hint: 'Aggiungi, elimina o trascina le sezioni per comporre la pagina. Dopo la pubblicazione (1-2 minuti) ricarica il pannello: i campi della sezione compaiono in Testi › Contenuti e, se ha etichette, in Testi › Label.',
      fields: [
        F('Nome della sezione', 'nome', 'string'),
        F('Indirizzo interno (id)', 'id', 'string', { hint: 'Facoltativo: se è vuoto si ricava dal nome. Non cambiarlo dopo aver scritto i contenuti.' }),
        F('Visibile sul sito', 'visibile', 'boolean', { default: true, hint: 'Spegnilo per nascondere la sezione senza cancellarla: i contenuti restano e puoi riaccenderla quando vuoi.' }),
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
  ['cta_contatti', 'Pulsante in alto (contatto)'], ['torna_altro', 'Link in fondo a un articolo di Altro'], ['categoria_altro', 'Etichetta "Altro" sulle card e negli elenchi'],
  ['badge_new', 'Etichetta "New/Nuovo" (articoli recenti)'], ['badge_achievement', 'Etichetta stella (achievement)'],
  ['menu_aria', 'Menu (descrizione per screen reader)'],
  ['non_trovata_titolo', 'Pagina non trovata - titolo'], ['non_trovata_testo', 'Pagina non trovata - testo'], ['torna_home', 'Pagina non trovata - link alla home'], ['contattami', 'Home - invito a contattarti'], ['social', 'Home - titolo dei link social'], ['leggi', 'Card articolo - testo "leggi"'],
  ['cambia_tema', 'Pulsante tema (accessibilità)'], ['slider_prev', 'Riquadri - freccia indietro (accessibilità)'], ['slider_next', 'Riquadri - freccia avanti (accessibilità)'],
];

function buildTesti(pages) {
  const files = [];

  // Label
  const groups = [
    { name: 'generali', label: 'Generali', fields: pref('generali__', GENERALI.map(([n, l]) => F(l, n, 'string', { i18n: T }))) },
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
    const paginaGroup = { name: 'pagina', label: 'Pagina (titolo e menu)', fields: pref('pagina__', [
      F('Voce di menu', 'menu', 'string', { i18n: T, hint: 'Il nome che compare nel menu in alto e in basso.' }),
      F('Titolo della pagina', 'titolo', 'string', { i18n: T, hint: 'Il titolo grande in cima alla pagina. Se è vuoto usa la voce di menu.' }),
      F('Descrizione per i motori di ricerca', 'descrizione', 'text', { i18n: T, hint: 'Una o due frasi: compaiono nei risultati di Google e nelle anteprime quando condividi la pagina.' }),
    ]) };
    const field_groups = [paginaGroup, ...p.sezioni.map((s) => ({
      name: keyOf(s.id), label: `${s.nome} (${TIPI[s.tipo].nome})`, fields: pref(`${keyOf(s.id)}__`, TIPI[s.tipo].contenuto()),
    }))];
    files.push({ label: `Contenuti · ${p.nome}`, name: `contenuti_${keyOf(p.id)}`, file: `src/data/pagine/${p.id}.{{locale}}.json`, i18n: T, field_groups });
  }

  // Impostazioni generali
  files.push({ label: 'Impostazioni del sito', name: 'impostazioni', file: 'src/data/sito.{{locale}}.json', i18n: T, field_groups: [
    { name: 'sito', label: 'Sito', fields: [
      F('Nome del sito', 'titolo_sito', 'string', { i18n: D, hint: 'Compare nel titolo della scheda del browser e nel piè di pagina.' }),
      F('Monogramma (in alto a sinistra)', 'monogramma', 'string', { i18n: D, hint: 'Due o tre lettere, per esempio le tue iniziali.' }),
      F('Descrizione del sito', 'descrizione', 'text', { i18n: T, hint: 'Usata dai motori di ricerca quando una pagina non ha una descrizione sua (si imposta in Label › Pagine e menu).' }),
      F('Indirizzo del sito', 'indirizzo_sito', 'string', { i18n: D, hint: 'Per esempio https://tuodominio.it (senza barra finale). Serve per le anteprime social e per i collegamenti del pannello. Dopo averlo cambiato, il pannello si aggiorna alla prossima pubblicazione.' }),
      F('Icona della scheda (favicon)', 'favicon', 'image', { i18n: D, hint: 'Immagine quadrata (PNG o SVG), meglio almeno 64 x 64 px. Compare nella scheda del browser.' }),
      F('Immagine per le anteprime social', 'immagine_social', 'image', { i18n: D, hint: "Compare quando condividi il sito su LinkedIn, WhatsApp e simili. Formato consigliato 1200 x 630 px. Richiede l'Indirizzo del sito qui sopra." }),
      ...pref('footer__', [switchF(), testoF('testo', 'usa_html', 'Testo normale'), htmlF()], 'Piè di pagina · '),
    ] },
    { name: 'contatti', label: 'Contatti e link', fields: pref('contatti__', [
      F('Email', 'email', 'string', { i18n: D, hint: "Scrivi l'indirizzo (nome@dominio.it) oppure un link mailto:." }),
      F('Link LinkedIn (lascia vuoto per nasconderlo)', 'linkedin', 'string', { i18n: D, hint: LINK_HINT }),
      { label: 'Altri link esterni (in fondo alla pagina)', name: 'altri_link', widget: 'list', required: false, i18n: T,
        summary: '{{fields.etichetta}}', hint: "Instagram, GitHub, WhatsApp... Il link viene usato esattamente come lo scrivi.",
        fields: [F('Etichetta', 'etichetta', 'string', { i18n: T }), F('Link', 'url', 'string', { i18n: D, hint: LINK_HINT })] },
    ]) },
    { name: 'aspetto', label: 'Aspetto ed effetti', fields: pref('aspetto__', [
      F('Tema iniziale', 'tema_predefinito', 'select', { i18n: D, default: 'scuro', hint: 'Chi usa il pulsante del tema vede la propria scelta.',
        options: [{ label: 'Scuro', value: 'scuro' }, { label: 'Chiaro', value: 'chiaro' }, { label: 'Come il dispositivo', value: 'sistema' }] }),
      F('Mostra il pulsante per cambiare tema', 'mostra_pulsante_tema', 'boolean', { default: true, i18n: D }),
      F('Cursore circolare personalizzato', 'cursore_personalizzato', 'boolean', { default: true, i18n: D }),
      F('Alone colorato che segue il mouse', 'alone_mouse', 'boolean', { default: true, i18n: D }),
      F("Colore dell'accento", 'colore_accento', 'color', { i18n: D, hint: "Lascia vuoto per il colore predefinito (verde acqua #03a5b3). Scegli un colore vivace: sul tema chiaro viene scurito in automatico per restare leggibile." }),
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

export function buildConfig(rawStruttura, siteUrl, cms = {}) {
  const pages = normalizeStruttura(rawStruttura);
  const url = (siteUrl || '').replace(/\/+$/, '');
  return {
    // repository e ramo vengono da cms.config.json; l'indirizzo del sito da Testi > Impostazioni > Sito
    backend: { name: 'github', repo: cms.repo, branch: cms.branch || 'main' },
    ...(url ? { site_url: url, display_url: url } : {}),
    i18n: { structure: 'multiple_files', locales: ['en', 'it'], default_locale: 'en', omit_default_locale_from_file_path: true, initial_locales: 'all' },
    media_folder: 'public/images/uploads',
    public_folder: '/images/uploads',
    media_libraries: { all: { slugify_filename: true, max_file_size: 15728640,
      transformations: { raster_image: { format: 'webp', quality: 85, width: 1920, height: 1920 } } } },
    collections: [articoli, buildTesti(pages), struttura],
  };
}

function main() {
  try {
    const cms = readJson('cms.config.json', {});
    if (!cms.repo) throw new Error('manca "repo" in cms.config.json');
    const sito = readJson('src/data/sito.json', {});
    const cfg = buildConfig(readJson('src/data/struttura.json', DEFAULT_STRUTTURA), typeof sito.indirizzo_sito === 'string' && /^https?:\/\//.test(sito.indirizzo_sito.trim()) ? sito.indirizzo_sito.trim() : '', cms);
    const problems = check(cfg);
    if (problems.length) throw new Error(problems.join('; '));
    const header = '# Generato da scripts/gen-config.mjs a partire da src/data/struttura.json: non modificare a mano.\n';
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, header + JSON.stringify(cfg, null, 2) + '\n');
    const pagine = normalizeStruttura(readJson('src/data/struttura.json', DEFAULT_STRUTTURA));
    const stato = ['Stato del pannello (generato a ogni pubblicazione)', `Data: ${new Date().toISOString()}`, '',
      ...pagine.map((p) => `${p.nome} (/${p.id}/): ${p.sezioni.map((s) => `${s.nome} [${s.tipo}]${s.visibile === false ? ' nascosta' : ''}`).join(', ') || 'nessuna sezione'}`),
      '', 'Moduli in Testi: ' + cfg.collections[1].files.map((f) => f.label).join(', ')].join('\n');
    fs.writeFileSync(path.join(path.dirname(OUT), 'stato.txt'), stato + '\n');
    console.log(`[gen-config] pannello generato (${cfg.collections[1].files.length} file in Testi)`);
  } catch (e) {
    console.warn('[gen-config] configurazione non aggiornata, resta quella precedente:', e.message);
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
