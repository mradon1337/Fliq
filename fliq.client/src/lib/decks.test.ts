import { describe, expect, it } from 'vitest';
import { deckDefinitions, deckSummary, deckWords, findDeck, hardWordsDeck, isDynamicDeck } from '@/lib/decks';
import { emptyProgress, recordAnswer, type WordProgress } from '@/lib/mastery';
import { word } from '@/test/fixtures';

const words = [
  word('101', 'kitchen', 'kuchnia', 'noun', 1),
  word('102', 'run', 'biec', 'verb', 1),
  word('2001', 'bright', 'jasny', 'adj', 2),
  word('7001', 'quickly', 'szybko', 'adv', 4),
];

describe('talie stałe', () => {
  it('dzielą słownik po poziomie i części mowy', () => {
    const ids = (deckId: string) => deckWords(findDeck(deckId)!, words, emptyProgress).map((w) => w.en);
    expect(ids('a2')).toEqual(['kitchen', 'run']);
    expect(ids('c1')).toEqual(['quickly']);
    expect(ids('czasowniki')).toEqual(['run']);
    expect(ids('przymiotniki')).toEqual(['bright']);
  });

  it('kategoria bierze słowa z listy tematycznej', () => {
    expect(deckWords(findDeck('codziennosc')!, words, emptyProgress).map((w) => w.en)).toContain('kitchen');
  });

  it('mają unikalne id i są w trzech grupach', () => {
    expect(new Set(deckDefinitions.map((d) => d.id)).size).toBe(deckDefinitions.length);
    const count = (group: string) => deckDefinitions.filter((d) => d.group === group).length;
    expect([count('poziom'), count('czesc-mowy'), count('kategoria')]).toEqual([5, 4, 8]);
  });

  it('bez wyróżnionych talii każda grupa wypełnia wiersze po cztery', () => {
    for (const group of new Set(deckDefinitions.map((d) => d.group))) {
      expect(deckDefinitions.filter((d) => d.group === group && !d.featured).length % 4).toBe(0);
    }
  });

  it('podsumowanie liczy zaliczone słowa i postęp', () => {
    let p = emptyProgress;
    for (let i = 0; i < 3; i++) p = recordAnswer(p, '101', true);
    expect(deckSummary(findDeck('a2')!, words, p)).toMatchObject({ wordCount: 2, mastered: 1, progress: 0.5 });
  });
});

describe('trudne słowa', () => {
  const progress: WordProgress = {
    ...emptyProgress,
    misses: { '102': 1, '2001': 4, '7001': 4, '999': 9 },
  };

  it('najczęściej mylone na górze, przy remisie częstsze słowo; nieznane id pomija', () => {
    expect(isDynamicDeck(hardWordsDeck)).toBe(true);
    expect(deckWords(hardWordsDeck, words, progress).map((w) => w.en)).toEqual(['bright', 'quickly', 'run']);
  });

  it('zaliczone słowo znika z listy', () => {
    let p = progress;
    for (let i = 0; i < 3; i++) p = recordAnswer(p, '2001', true);
    expect(deckWords(hardWordsDeck, words, p).map((w) => w.en)).toEqual(['quickly', 'run']);
  });

  it('findDeck rozpoznaje „trudne” i nieznane id', () => {
    expect(findDeck('trudne')).toBe(hardWordsDeck);
    expect(findDeck('nie-ma')).toBeUndefined();
    expect(findDeck(null)).toBeUndefined();
  });
});
