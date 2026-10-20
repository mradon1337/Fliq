import { describe, expect, it } from 'vitest';
import { deckDefinitions } from '@/lib/decks';
import { canonicalUrl, isNoindexPath, publicPaths, sitemapXml } from '@/lib/seo';

describe('seo', () => {
  it('adres kanoniczny jest na fliq.fun, bez końcowego ukośnika', () => {
    expect(canonicalUrl('/')).toBe('https://fliq.fun/');
    expect(canonicalUrl('/talie/jedzenie/')).toBe('https://fliq.fun/talie/jedzenie');
  });

  it('mapa strony ma każdą talię i żadnej strony spoza indeksu', () => {
    const paths = publicPaths();
    for (const deck of deckDefinitions) expect(paths).toContain(`/talie/${deck.id}`);
    expect(paths.filter(isNoindexPath)).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('ćwiczenia, konto i strony słówek są poza indeksem', () => {
    expect(['/quiz', '/wpisz', '/fiszki', '/trudne', '/statystyki', '/liga', '/logowanie', '/slowka/12'].every(isNoindexPath)).toBe(true);
    expect(['/', '/slowka', '/talie', '/talie/a2', '/prywatnosc', '/quizy'].some(isNoindexPath)).toBe(false);
  });

  it('zapisuje poprawny XML', () => {
    const xml = sitemapXml(['/', '/talie/a&b'], '2026-10-20');
    expect(xml).toContain('<loc>https://fliq.fun/talie/a&amp;b</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(2);
  });
});
