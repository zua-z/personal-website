// Legge i testi dal file src/data/sito.json, modificabile dal pannello /admin.
import sito from './data/sito.json';

export const SITE_TITLE = sito.titolo_sito;
export const SITE_MONOGRAM = sito.monogramma;
export const SITE_DESCRIPTION = sito.descrizione;

export const HERO = {
  name: sito.hero.nome,
  role: sito.hero.ruolo,
  location: sito.hero.citta,
  bio: sito.hero.bio,
};

export const LINKS = {
  email: sito.contatti.email,
  linkedin: sito.contatti.linkedin,
};

// Valori di partenza per le scritte nuove: se nel pannello non sono ancora state
// compilate, il sito usa questi.
const DEFAULT_TEXTS = {
  cerca_placeholder: 'Cerca negli articoli',
  filtro_tutti: 'Tutti',
  nessun_risultato: 'Nessun articolo corrisponde alla ricerca.',
  min_lettura: 'min di lettura',
  articolo_precedente: 'Articolo precedente',
  articolo_successivo: 'Articolo successivo',
};

export const TEXTS = { ...DEFAULT_TEXTS, ...sito.testi };
