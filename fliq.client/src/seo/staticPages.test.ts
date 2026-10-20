import { describe, expect, it } from 'vitest';
import { loadWords } from '@/data/words';
import { publicPaths } from '@/lib/seo';
import { staticPages } from '@/seo/staticPages';

describe('strony statyczne', async () => {
  const pages = staticPages(await loadWords());

  it('są dla każdej strony z mapy strony i tylko dla nich', () => {
    expect(pages.map((page) => page.path).sort()).toEqual(publicPaths().sort());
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
});
