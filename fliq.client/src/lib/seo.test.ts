import { describe, expect, it } from 'vitest';
import { loadWords } from '@/data/words';
import { deckDefinitions } from '@/lib/decks';
import { canonicalUrl, INDEXED_WORD_RANK, isNoindexPath, publicPaths, sitemapXml } from '@/lib/seo';

describe('seo', () => {
  it('adres kanoniczny jest na fliq.fun, bez końcowego ukośnika', () => {
    expect(canonicalUrl('/')).toBe('https://fliq.fun/');
    expect(canonicalUrl('/talie/jedzenie/')).toBe('https://fliq.fun/talie/jedzenie');
  });

  it('mapa strony ma każdą talię, pierwszą partię słów i żadnej strony spoza indeksu', async () => {
    const words = await loadWords();
    const paths = publicPaths(words);
    for (const deck of deckDefinitions) expect(paths).toContain(`/talie/${deck.id}`);
    expect(paths.filter((path) => path.startsWith('/slowka/'))).toHaveLength(
      words.filter((word) => word.rank <= INDEXED_WORD_RANK).length,
    );
    expect(paths.filter(isNoindexPath)).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('ćwiczenia, konto i słówka spoza pierwszej partii są poza indeksem', () => {
    const later = `/slowka/${INDEXED_WORD_RANK + 1}`;
    expect(['/quiz', '/wpisz', '/fiszki', '/trudne', '/statystyki', '/liga', '/logowanie', later, '/slowka/abc'].every(isNoindexPath)).toBe(true);
    expect(['/', '/slowka', '/talie', '/talie/a2', '/prywatnosc', '/quizy', '/slowka/12'].some(isNoindexPath)).toBe(false);
  });

  it('zapisuje poprawny XML', () => {
    const xml = sitemapXml(['/', '/talie/a&b'], '2026-10-20');
    expect(xml).toContain('<loc>https://fliq.fun/talie/a&amp;b</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(2);
  });
});
