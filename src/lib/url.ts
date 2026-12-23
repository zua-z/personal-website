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

// Colori dei social: il pulsante prende il colore della piattaforma a cui punta il link.
type Brand = { bg: string; fg: string; bd?: string };
const BRANDS: [RegExp, Brand][] = [
  [/(^|\.)linkedin\.com$/, { bg: '#0A66C2', fg: '#ffffff' }],
  [/(^|\.)github\.com$/, { bg: '#24292F', fg: '#ffffff', bd: '#6e7781' }],
  [/(^|\.)instagram\.com$/, { bg: '#E1306C', fg: '#ffffff' }],
  [/(^|\.)(x|twitter)\.com$/, { bg: '#000000', fg: '#ffffff', bd: '#6e7781' }],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, { bg: '#1877F2', fg: '#ffffff' }],
  [/(^|\.)(youtube\.com|youtu\.be)$/, { bg: '#FF0000', fg: '#ffffff' }],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, { bg: '#25D366', fg: '#0d0d0d' }],
  [/(^|\.)tiktok\.com$/, { bg: '#000000', fg: '#ffffff', bd: '#6e7781' }],
  [/(^|\.)(t\.me|telegram\.me|telegram\.org)$/, { bg: '#26A5E4', fg: '#0d0d0d' }],
  [/(^|\.)behance\.net$/, { bg: '#1769FF', fg: '#ffffff' }],
  [/(^|\.)dribbble\.com$/, { bg: '#EA4C89', fg: '#ffffff' }],
  [/(^|\.)medium\.com$/, { bg: '#000000', fg: '#ffffff', bd: '#6e7781' }],
  [/(^|\.)spotify\.com$/, { bg: '#1DB954', fg: '#0d0d0d' }],
  [/(^|\.)twitch\.tv$/, { bg: '#9146FF', fg: '#ffffff' }],
  [/(^|\.)pinterest\.[a-z.]+$/, { bg: '#E60023', fg: '#ffffff' }],
  [/(^|\.)reddit\.com$/, { bg: '#FF4500', fg: '#ffffff' }],
  [/(^|\.)threads\.(net|com)$/, { bg: '#000000', fg: '#ffffff', bd: '#6e7781' }],
  [/(^|\.)bsky\.app$/, { bg: '#1185FE', fg: '#ffffff' }],
  [/(^|\.)substack\.com$/, { bg: '#FF6719', fg: '#0d0d0d' }],
];
// Restituisce lo stile (variabili CSS) del colore del social, oppure una stringa vuota se non lo riconosce.
export function brandStyle(url?: string | null): string {
  try {
    const host = new URL(String(url ?? '')).hostname.toLowerCase();
    const hit = BRANDS.find(([re]) => re.test(host));
    return hit ? `--brand:${hit[1].bg};--brand-fg:${hit[1].fg};--brand-bd:${hit[1].bd ?? hit[1].bg}` : '';
  } catch {
    return '';
  }
}
