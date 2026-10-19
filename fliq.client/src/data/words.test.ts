import { describe, expect, it } from 'vitest';
import { categoryWords } from '@/data/categories';
import { parseWords } from '@/data/words';
import { normalizeAnswer } from '@/lib/normalize';
import compact from './words.csv?compact';

/* Sprawdza prawdziwy słownik — łapie błędy po ręcznej edycji words.csv. */
const words = parseWords(compact);

describe('słownik words.csv', () => {
  it('ma 10 000 haseł z unikalnymi id i angielskimi słowami', () => {
    expect(words).toHaveLength(10_000);
    expect(new Set(words.map((w) => w.id)).size).toBe(10_000);
    expect(new Set(words.map((w) => w.en.toLowerCase())).size).toBe(10_000);
  });

  it('każde hasło ma tłumaczenie bez powtórzeń i pustych wpisów', () => {
    for (const w of words) {
      expect(w.plAll.length, w.en).toBeGreaterThan(0);
      expect(w.plAll.every((pl) => pl.trim() === pl && pl !== ''), w.en).toBe(true);
      expect(new Set(w.plAll.map(normalizeAnswer)).size, w.en).toBe(w.plAll.length);
    }
  });

  it('nie zawiera słów funkcyjnych', () => {
    for (const fn of ['the', 'and', 'of', 'to', 'in', 'he', 'she', 'they', 'but']) {
      expect(words.some((w) => w.en === fn), fn).toBe(false);
    }
  });

  it('każda kategoria talii ma co najmniej 100 słów ze słownika', () => {
    const inDictionary = new Set(words.map((w) => w.en.toLowerCase()));
    for (const [id, list] of Object.entries(categoryWords)) {
      const found = list.split(/\s+/).filter((en) => en && inDictionary.has(en));
      expect(found.length, id).toBeGreaterThanOrEqual(100);
    }
  });

  it('parseWords odrzuca uszkodzony wiersz', () => {
    expect(() => parseWords('1,1,be,verb,być\n2,9,have,verb,mieć')).toThrow(/hasło nr 2/);
    expect(() => parseWords('1,1,be,preposition,być')).toThrow();
  });
});
