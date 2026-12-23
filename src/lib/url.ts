// Rende utilizzabile qualunque link scritto dal pannello.
// - I link completi (https://..., mailto:, tel:) restano esattamente come sono.
// - Se manca "https://" (es. "linkedin.com/in/nome" o "www.sito.it") viene aggiunto.
// - Un indirizzo email senza "mailto:" diventa un link email.
// - I percorsi interni ("/articoli/..." o "articoli/...") restano interni.
const FILE_EXT = /\.(pdf|jpe?g|png|gif|svg|webp|avif|zip|html?|md|txt|docx?|xlsx?|pptx?|css|js|json|xml|mp4|mp3)$/i;

export function normalizeUrl(input?: string | null): string {
  const v = (input ?? '').trim();
  if (!v) return '';
  if (/^(https?:|mailto:|tel:|sms:|whatsapp:|#|\/)/i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return v; // altri schemi (es. skype:)
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(v)) return 'mailto:' + v;
  const looksLikeDomain = /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#].*)?$/i.test(v);
  const hostPart = v.split(/[/?#]/)[0];
  if (looksLikeDomain && !FILE_EXT.test(hostPart)) return 'https://' + v;
  return '/' + v.replace(/^\/+/, '');
}

export const isExternal = (u: string) => /^https?:\/\//i.test(u);
