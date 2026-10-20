import { deckDefinitions } from '@/lib/decks';

/*
 * Wyszukiwarki: adres kanoniczny, strony do indeksu (sitemap.xml, generowany przy budowaniu przez build/seoFiles.ts)
 * i strony wyłączone z indeksu. Znane trasy zna też serwer (Fliq.Server/Program.cs) — nieznane dostają 404.
 */

export const SITE_URL = 'https://fliq.fun';

/** Strony z treścią dla każdego — trafiają do sitemap.xml. */
export function publicPaths(): string[] {
  return ['/', '/slowka', '/talie', ...deckDefinitions.map((deck) => `/talie/${deck.id}`), '/prywatnosc'];
}

/** Ćwiczenia i strony zależne od konta: bez treści dla kogoś z wyszukiwarki, więc poza indeksem. */
const privatePaths = ['/quiz', '/wpisz', '/fiszki', '/trudne', '/statystyki', '/liga', '/logowanie'];

/**
 * Strony poza indeksem: prywatne oraz — na razie — strony pojedynczych słówek. Same tłumaczenie bez przykładów
 * to „cienka” treść; 10 000 takich stron mogłoby zaszkodzić całej domenie. Wpuścimy je, gdy dostaną przykłady.
 */
export function isNoindexPath(pathname: string): boolean {
  return privatePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`)) || pathname.startsWith('/slowka/');
}

/** Adres kanoniczny: zawsze https://fliq.fun, bez parametrów i końcowego ukośnika. */
export function canonicalUrl(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  return SITE_URL + (path === '' ? '/' : path);
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sitemapXml(paths: readonly string[], lastModified: string): string {
  const urls = paths.map((path) => `  <url>\n    <loc>${escapeXml(canonicalUrl(path))}</loc>\n    <lastmod>${lastModified}</lastmod>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
