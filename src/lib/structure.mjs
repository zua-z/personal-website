// Struttura delle pagine: condivisa tra il sito e lo script che genera il pannello.
// I dati vengono da src/data/struttura.json (modificabile dal pannello, collezione "Struttura").

export const SECTION_TYPES = ['presentazione', 'testo', 'immagine', 'riquadri', 'elenco', 'passi', 'voci', 'cta', 'galleria', 'collage'];

export const DEFAULT_STRUTTURA = [
  {
    id: 'home', nome: 'Home', nel_menu: false,
    sezioni: [
      { id: 'presentazione', nome: 'Presentazione', tipo: 'presentazione' },
      { id: 'intro', nome: 'Testo sotto la presentazione', tipo: 'testo' },
      { id: 'riquadri', nome: 'Riquadri ultimi articoli', tipo: 'riquadri' },
      { id: 'chiusura', nome: 'Testo in fondo', tipo: 'testo' },
    ],
  },
  { id: 'info', nome: 'Info', nel_menu: true, sezioni: [{ id: 'testo', nome: 'Testo', tipo: 'testo' }] },
  { id: 'articoli', nome: 'Articoli', nel_menu: true, categoria_articoli: 'lavoro', sezioni: [] },
  { id: 'other', nome: 'Altro (Other)', nel_menu: true, categoria_articoli: 'altro', sezioni: [] },
];
export const CATEGORIE_ELENCO = ['nessuna', 'lavoro', 'altro', 'tutte'];

// "Il mio testo!" -> "il-mio-testo"
export function slugify(v) {
  return String(v ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
// Chiave usata nei file JSON e nei nomi dei campi: "mio-testo" -> "mio_testo"
export const keyOf = (id) => String(id).replace(/-/g, '_');

// Pulisce i dati: id validi e unici, tipi noti, nessun campo mancante.
export function normalizeStruttura(raw) {
  const list = Array.isArray(raw) ? raw : raw && Array.isArray(raw.pagine) ? raw.pagine : null;
  if (!list || list.length === 0) return DEFAULT_STRUTTURA;
  const pageIds = new Set();
  const pages = [];
  for (const p of list) {
    if (!p || typeof p !== 'object') continue;
    let id = slugify(p.id || p.nome);
    if (!id) continue;
    let base = id, n = 2;
    while (pageIds.has(id)) id = `${base}-${n++}`;
    pageIds.add(id);
    const secKeys = new Set();
    const sezioni = [];
    for (const s of Array.isArray(p.sezioni) ? p.sezioni : []) {
      if (!s || !SECTION_TYPES.includes(s.tipo)) continue;
      let sid = slugify(s.id || s.nome) || s.tipo;
      let sbase = sid, m = 2;
      while (secKeys.has(keyOf(sid))) sid = `${sbase}-${m++}`;
      secKeys.add(keyOf(sid));
      sezioni.push({ id: sid, nome: s.nome || sid, tipo: s.tipo, visibile: !(s.visibile === false || s.visibile === 'false') });
    }
    pages.push({ id, nome: p.nome || id, nel_menu: id !== 'home' && (p.nel_menu === true || p.nel_menu === 'true'), mostra_titolo: !(p.mostra_titolo === false || p.mostra_titolo === 'false'),
      mostra_ricerca: p.mostra_ricerca === true || p.mostra_ricerca === 'true',
      categoria_articoli: CATEGORIE_ELENCO.includes(p.categoria_articoli) ? p.categoria_articoli : id === 'articoli' ? 'lavoro' : id === 'other' ? 'altro' : 'nessuna', sezioni });
  }
  return pages.length ? pages : DEFAULT_STRUTTURA;
}
