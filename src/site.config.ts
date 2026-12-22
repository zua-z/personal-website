// Legge i testi dal file src/data/sito.json, modificabile dal pannello /admin.
// Tutto ciò che non è ancora stato compilato dal pannello usa i valori di default qui sotto.
import sito from './data/sito.json';

const raw = sito as Record<string, any>;

export const SITE_TITLE: string = sito.titolo_sito;
export const SITE_MONOGRAM: string = sito.monogramma;
export const SITE_DESCRIPTION: string = sito.descrizione;

export const HERO = {
  name: sito.hero.nome as string,
  role: sito.hero.ruolo as string,
  location: sito.hero.citta as string,
  bio: sito.hero.bio as string[],
};

export const LINKS = {
  email: sito.contatti.email as string,
  linkedin: sito.contatti.linkedin as string,
};

const DEFAULT_TEXTS = {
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
export const TEXTS = { ...DEFAULT_TEXTS, ...(sito.testi as Record<string, string>) } as typeof DEFAULT_TEXTS &
  Record<string, string>;

// Aspetto ed effetti
const DEFAULT_ASPETTO = {
  tema_predefinito: 'scuro', // scuro | chiaro | sistema
  mostra_pulsante_tema: true,
  cursore_personalizzato: true,
  alone_mouse: true,
};
export const ASPETTO = { ...DEFAULT_ASPETTO, ...(raw.aspetto ?? {}) };

// Slider a riquadri nella home
export type SlideItem = { titolo: string; sottotitolo?: string; immagine?: string; alt?: string; link?: string };
const DEFAULT_SLIDER = {
  mostra: true,
  titolo: 'Aggiornamenti',
  visibili: 3,
  autoplay: false,
  intervallo: 5,
  elementi: [
    { titolo: 'Primo riquadro', sottotitolo: 'Modificalo dal pannello' },
    { titolo: 'Secondo riquadro', sottotitolo: 'Aggiungi immagine e link' },
    { titolo: 'Terzo riquadro', sottotitolo: 'Riordinali trascinandoli' },
    { titolo: 'Quarto riquadro', sottotitolo: 'Oppure eliminali' },
  ] as SlideItem[],
};
export const SLIDER = { ...DEFAULT_SLIDER, ...(raw.slider ?? {}) } as typeof DEFAULT_SLIDER;
SLIDER.visibili = Math.min(5, Math.max(1, Number(SLIDER.visibili) || 3));
SLIDER.intervallo = Math.max(2, Number(SLIDER.intervallo) || 5);
SLIDER.elementi = Array.isArray(SLIDER.elementi) ? SLIDER.elementi : [];

// Blocchi HTML liberi per la home
export const HTML_HOME = {
  alto: (raw.html_home_alto as string | undefined) ?? '',
  basso: (raw.html_home_basso as string | undefined) ?? '',
};
