import { describe, expect, it } from 'vitest';
import { loadWords } from '@/data/words';
import { publicPaths } from '@/lib/seo';
import { deckDefinitions } from '@/lib/decks';
import { indexedPolish, indexedWords, llmsTxt, staticPages } from '@/seo/staticPages';

describe('strony statyczne', async () => {
  const words = await loadWords();
  const pages = await staticPages(words);

  it('są dla każdej strony z mapy strony i tylko dla nich', async () => {
    const indexed = (await indexedWords(words)).map((entry) => entry.word);
    const polish = (await indexedPolish(words)).map((item) => item.entry);
    expect(pages.map((page) => page.path).sort()).toEqual(publicPaths(indexed, polish).sort());
  });

  it('każda ma własny tytuł, opis i jeden nagłówek h1', () => {
    expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length);
    expect(new Set(pages.map((page) => page.description)).size).toBe(pages.length);
    for (const page of pages) {
      expect(page.html.match(/<h1[ >]/g), page.path).toHaveLength(1);
      expect(page.html, page.path).not.toMatch(/<title|<meta/);
    }
  });

  it('talia ma tabelę słów z tłumaczeniem i linkiem do nauki', () => {
    const food = pages.find((page) => page.path === '/talie/jedzenie');
    expect(food?.html).toContain('<td lang="en"><a href="/slowka/');
    expect(food?.html).toContain('href="/quiz?talia=jedzenie"');
  });

  it('strona słowa ma tłumaczenie, wymowę, przykłady ze źródłem i dane strukturalne', () => {
    const page = pages.find((p) => p.path === '/slowka/have');
    expect(page?.title).toContain('have po polsku');
    expect(page?.html).toMatch(/<h1 lang="en"[^>]*>have<\/h1>/);
    expect(page?.html).toContain('/hæv/');
    expect(page?.html).toContain('<h2>Przykłady</h2>');
    expect(page?.html).toContain('tatoeba.org');
    expect(page?.jsonLd.some((item) => (item as { '@type': string })['@type'] === 'DefinedTerm')).toBe(true);
    // Tłumaczenia prowadzą do stron „mieć po angielsku”
    expect(page?.html).toContain('<a href="/po-angielsku/mieć">mieć</a>');
  });

  it('llms.txt opisuje serwis i linkuje najważniejsze strony i każdą talię', () => {
    const text = llmsTxt(words);
    expect(text.startsWith('# Fliq\n\n> ')).toBe(true);
    expect(text).toContain('(https://fliq.fun/slowka)');
    expect(text).toContain('(https://fliq.fun/po-angielsku/pok%C3%B3j)');
    for (const deck of deckDefinitions) expect(text).toContain(`(https://fliq.fun/talie/${deck.id})`);
  });

  it('strona polskiego słowa porównuje angielskie słowa z wymową i przykładami', () => {
    const page = pages.find((p) => p.path === '/po-angielsku/pokój');
    expect(page?.title).toMatch(/^Pokój po angielsku — room/);
    expect(page?.html).toMatch(/<h1><span lang="pl"[^>]*>pokój<\/span> po angielsku<\/h1>/);
    expect(page?.html).toContain('<a href="/slowka/room">room</a>');
    expect(page?.html).toContain('<a href="/slowka/peace">peace</a>');
    expect(page?.html).toContain('tatoeba.org');
    expect(page?.preload?.length).toBeGreaterThan(0);
  });
});
