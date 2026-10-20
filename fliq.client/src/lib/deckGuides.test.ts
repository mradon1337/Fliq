import { describe, expect, it } from 'vitest';
import { loadWords } from '@/data/words';
import { deckGuides } from '@/data/deckGuides';
import { deckDefinitions, deckWords, findDeck } from '@/lib/decks';
import { emptyProgress } from '@/lib/mastery';

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe('opisy talii', () => {
  it('każda talia ma opis, a każdy opis — swoją talię', () => {
    expect(Object.keys(deckGuides).sort()).toEqual(deckDefinitions.map((deck) => deck.id).sort());
  });

  it('opis ma co najmniej 200 słów, przykłady i pułapki', () => {
    // Wszystkie za krótkie naraz, a nie tylko pierwszy
    const tooShort = Object.entries(deckGuides)
      .map(([id, guide]) => {
        const text = [...guide.intro, ...guide.examples.flatMap((e) => [e.en, e.pl]), ...guide.pitfalls.flatMap((p) => [p.en, p.note]), guide.tip];
        return [id, wordCount(text.join(' '))] as const;
      })
      .filter(([, words]) => words < 200);
    expect(tooShort).toEqual([]);
    for (const [id, guide] of Object.entries(deckGuides)) {
      expect(guide.examples.length, id).toBeGreaterThanOrEqual(4);
      expect(guide.pitfalls.length, id).toBeGreaterThanOrEqual(3);
    }
  });

  it('talia „100 najczęstszych” ma dokładnie 100 słów', async () => {
    const deck = findDeck('100-najczestszych')!;
    expect(deckWords(deck, await loadWords(), emptyProgress)).toHaveLength(100);
  });
});
