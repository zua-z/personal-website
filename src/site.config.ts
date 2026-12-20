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

export const TEXTS = sito.testi;
