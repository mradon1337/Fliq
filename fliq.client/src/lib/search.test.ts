import { describe, expect, it } from 'vitest';
import { searchWords } from '@/lib/search';
import { word } from '@/test/fixtures';

const words = [
  word('5', 'household', 'gospodarstwo domowe'),
  word('10', 'house', 'dom'),
  word('20', 'home', 'dom|ognisko domowe'),
  word('30', 'housing', 'mieszkalnictwo'),
  word('40', 'lighthouse', 'latarnia morska'),
  word('50', 'journey', 'podróż'),
];

describe('searchWords', () => {
  it('najpierw dokładne trafienia, potem początki słów, na końcu reszta', () => {
    expect(searchWords(words, 'house').words.map((w) => w.en)).toEqual(['house', 'household', 'lighthouse']);
    expect(searchWords(words, 'hous').words.map((w) => w.en)).toEqual(['household', 'house', 'housing', 'lighthouse']);
  });

  it('szuka po polsku bez polskich znaków i wielkich liter', () => {
    expect(searchWords(words, 'PODROZ').words.map((w) => w.en)).toEqual(['journey']);
  });

  it('w grupie wygrywa częstsze słowo', () => {
    expect(searchWords(words, 'dom').words.map((w) => w.en)).toEqual(['house', 'home', 'household']);
  });

  it('początek kolejnego wyrazu liczy się przed dopasowaniem w środku', () => {
    expect(searchWords(words, 'domowe').words.map((w) => w.en)).toEqual(['household', 'home']);
  });

  it('zwraca liczbę wszystkich trafień ponad limit', () => {
    const result = searchWords(words, 'o', 2);
    expect(result.words).toHaveLength(2);
    expect(result.total).toBe(6);
  });

  it('puste zapytanie nic nie zwraca', () => {
    expect(searchWords(words, '   ')).toEqual({ words: [], total: 0 });
  });
});
