import { describe, expect, it } from 'vitest';
import { emptyDetails } from '@/data/wordDetails';
import { loadWords } from '@/data/words';
import { deckDefinitions } from '@/lib/decks';
import { canonicalUrl, INDEXED_WORD_RANK, isIndexedWord, isNoindexPath, publicPaths, sitemapXml, spaRoutes } from '@/lib/seo';
import { indexedWords } from '@/seo/staticPages';
import { word } from '@/test/fixtures';

describe('seo', () => {
  it('adres kanoniczny jest na fliq.fun, bez końcowego ukośnika', () => {
    expect(canonicalUrl('/')).toBe('https://fliq.fun/');
    expect(canonicalUrl('/talie/jedzenie/')).toBe('https://fliq.fun/talie/jedzenie');
  });

  it('mapa strony ma każdą talię, słowa z pierwszej partii z przykładami i żadnej strony spoza indeksu', async () => {
    const words = await loadWords();
    const indexed = await indexedWords(words);
    const paths = publicPaths(indexed.map((entry) => entry.word));
    for (const deck of deckDefinitions) expect(paths).toContain(`/talie/${deck.id}`);
    expect(paths).toContain('/slowka/good');
    expect(indexed.every(({ word, details }) => word.rank <= INDEXED_WORD_RANK && details.examples.length > 0)).toBe(true);
    expect(paths.filter(isNoindexPath)).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('słowo w indeksie: z pierwszej partii i z przykładami', () => {
    const example = { en: 'Good job.', pl: 'Dobra robota.', tatoebaEn: 1, tatoebaPl: 2 };
    expect(isIndexedWord(word('40', 'good', 'dobry', 'adj', 1), { ipa: '', examples: [example] })).toBe(true);
    expect(isIndexedWord(word('40', 'good', 'dobry', 'adj', 1), emptyDetails)).toBe(false);
    expect(isIndexedWord(word(String(INDEXED_WORD_RANK + 1), 'rare', 'rzadki', 'adj', 2), { ipa: '', examples: [example] })).toBe(false);
  });

  it('ćwiczenia i konto są poza indeksem po samym adresie', () => {
    expect(['/quiz', '/wpisz', '/fiszki', '/trudne', '/statystyki', '/liga', '/logowanie'].every(isNoindexPath)).toBe(true);
    expect(['/', '/slowka', '/talie', '/talie/a2', '/prywatnosc', '/quizy', '/slowka/good'].some(isNoindexPath)).toBe(false);
  });

  it('adresy słów: unikalne, małe litery i łącznik; serwer dostaje numer → słowo i listę talii', async () => {
    const routes = spaRoutes(await loadWords());
    const slugs = Object.values(routes.words);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.every((slug) => /^[a-z]+(-[a-z]+)*$/.test(slug))).toBe(true);
    expect(routes.words['40']).toBe('good');
    expect(routes.decks).toContain('a2');
    expect(routes.decks).not.toContain('trudne');
  });

  it('zapisuje poprawny XML', () => {
    const xml = sitemapXml(['/', '/talie/a&b'], '2026-10-20');
    expect(xml).toContain('<loc>https://fliq.fun/talie/a&amp;b</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(2);
  });
});
