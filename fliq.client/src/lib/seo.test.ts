import { describe, expect, it } from 'vitest';
import { emptyDetails } from '@/data/wordDetails';
import { loadWords } from '@/data/words';
import { deckDefinitions } from '@/lib/decks';
import {
  canonicalUrl,
  INDEXED_WORD_RANK,
  isIndexedPolish,
  isIndexedWord,
  isNoindexPath,
  polishMeta,
  publicPaths,
  sitemapXml,
  spaRoutes,
} from '@/lib/seo';
import { findPolish } from '@/lib/words';
import { indexedPolish, indexedWords } from '@/seo/staticPages';
import { word } from '@/test/fixtures';

describe('seo', () => {
  it('adres kanoniczny jest na fliq.fun, bez końcowego ukośnika', () => {
    expect(canonicalUrl('/')).toBe('https://fliq.fun/');
    expect(canonicalUrl('/talie/jedzenie/')).toBe('https://fliq.fun/talie/jedzenie');
    // Polskie znaki zakodowane raz — także gdy ścieżka przychodzi już zakodowana (location.pathname)
    expect(canonicalUrl('/po-angielsku/pokój')).toBe('https://fliq.fun/po-angielsku/pok%C3%B3j');
    expect(canonicalUrl('/po-angielsku/pok%C3%B3j')).toBe('https://fliq.fun/po-angielsku/pok%C3%B3j');
  });

  it('mapa strony ma każdą talię, słowa z pierwszej partii z przykładami i żadnej strony spoza indeksu', async () => {
    const words = await loadWords();
    const indexed = await indexedWords(words);
    const polish = await indexedPolish(words);
    const paths = publicPaths(
      indexed.map((entry) => entry.word),
      polish.map((item) => item.entry),
    );
    expect(paths).toContain('/po-angielsku/pokój');
    expect(polish.every(({ entry, details }) => entry.words.length >= 2 && isIndexedPolish(entry, details))).toBe(true);
    for (const deck of deckDefinitions) expect(paths).toContain(`/talie/${deck.id}`);
    expect(paths).toContain('/slowka/good');
    expect(indexed.every(({ word, details }) => word.rank <= INDEXED_WORD_RANK && details.examples.length > 0)).toBe(true);
    expect(paths.filter(isNoindexPath)).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('słowo w indeksie: z pierwszej partii i z przykładami', () => {
    const example = { en: 'Good job.', pl: 'Dobra robota.', source: 'tatoeba' as const, tatoebaEn: 1, tatoebaPl: 2 };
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
    expect(routes.polish).toContain('pokój');
    expect(routes.polishAscii['pokoj']).toBe('pokój');
    // „moc” to osobne słowo, nie „móc” bez polskich znaków
    expect(routes.polish).toContain('moc');
    expect(routes.polishAscii['moc']).toBeUndefined();
  });

  it('polskie słowo w indeksie: co najmniej dwa angielskie słowa i główne tłumaczenie słowa z indeksu', () => {
    const example = { en: 'My room is small.', pl: 'Mój pokój jest mały.', source: 'tatoeba' as const, tatoebaEn: 1, tatoebaPl: 2 };
    const room = word('101', 'room', 'pokój|miejsce');
    const peace = word('102', 'peace', 'pokój|spokój');
    const entry = findPolish([room, peace], 'pokój')!;
    expect(isIndexedPolish(entry, [{ ipa: '', examples: [example] }, emptyDetails])).toBe(true);
    expect(isIndexedPolish(entry, [emptyDetails, emptyDetails])).toBe(false);
    expect(isIndexedPolish(findPolish([room, peace], 'miejsce')!, [{ ipa: '', examples: [example] }])).toBe(false);
    const meta = polishMeta(entry, [{ ipa: '/ruːm/', examples: [] }, emptyDetails]);
    expect(meta.title).toBe('Pokój po angielsku — room, peace: tłumaczenie, wymowa · Fliq');
    expect(meta.description).toBe('„pokój” po angielsku to room albo peace. room /ruːm/: pokój, miejsce. peace: pokój, spokój.');
  });

  it('zapisuje poprawny XML', () => {
    const xml = sitemapXml([
      { path: '/', lastModified: '2026-10-20' },
      { path: '/talie/a&b', lastModified: '2026-10-21' },
    ]);
    expect(xml).toContain('<lastmod>2026-10-21</lastmod>');
    expect(xml).toContain('<loc>https://fliq.fun/talie/a&amp;b</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(2);
  });
});
