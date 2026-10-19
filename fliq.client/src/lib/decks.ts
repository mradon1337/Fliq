import { isMastered, type WordProgress } from '@/lib/mastery';
import { learnableWords } from '@/lib/words';
import type { Deck, Tone, Word } from '@/types/models';

/** Talia = wycinek słownika wyznaczony regułą, więc liczby i postęp są zawsze prawdziwe. */
export interface DeckDefinition {
  id: string;
  name: string;
  levelLabel: string;
  description: string;
  tone: Tone;
  includes: (word: Word) => boolean;
}

/** Słowa dopisane do słownika w miejsce słów funkcyjnych (id 10001+) — przedmioty i sprawy codzienne. */
const FIRST_SUPPLEMENT_RANK = 10001;

export const deckDefinitions: readonly DeckDefinition[] = [
  { id: 'a2', name: 'Podstawy', levelLabel: 'A2', description: 'Najczęstsze słowa — pierwszy tysiąc z listy.', tone: 'butter', includes: (w) => w.level === 1 },
  { id: 'b1', name: 'Średni poziom', levelLabel: 'B1', description: 'Słowa z miejsc 1001–3000 na liście częstości.', tone: 'sky', includes: (w) => w.level === 2 },
  { id: 'b2', name: 'Wyższy średni', levelLabel: 'B2', description: 'Słowa z miejsc 3001–6000 na liście częstości.', tone: 'pink', includes: (w) => w.level === 3 },
  { id: 'c1', name: 'Zaawansowane', levelLabel: 'C1', description: 'Rzadsze słowa z końca listy częstości.', tone: 'peach', includes: (w) => w.level === 4 },
  {
    id: 'codziennosc',
    name: 'Dom i codzienność',
    levelLabel: 'Nowe',
    description: 'Kuchnia, dom, przyroda, ciało, ubrania — słowa dopisane do słownika.',
    tone: 'mint',
    includes: (w) => w.rank >= FIRST_SUPPLEMENT_RANK,
  },
  { id: 'czasowniki', name: 'Czasowniki', levelLabel: 'A2–C1', description: 'Wszystkie czasowniki ze słownika.', tone: 'lilac', includes: (w) => w.pos === 'verb' },
  { id: 'przymiotniki', name: 'Przymiotniki', levelLabel: 'A2–C1', description: 'Wszystkie przymiotniki ze słownika.', tone: 'sky', includes: (w) => w.pos === 'adj' },
  { id: 'przyslowki', name: 'Przysłówki', levelLabel: 'A2–C1', description: 'Wszystkie przysłówki ze słownika.', tone: 'butter', includes: (w) => w.pos === 'adv' },
];

export function findDeck(id: string | null | undefined): DeckDefinition | undefined {
  return deckDefinitions.find((deck) => deck.id === id);
}

const deckWordsCache = new WeakMap<readonly Word[], Map<string, readonly Word[]>>();

/** Słowa talii w kolejności nauki (jak w całym słowniku: czołówka listy na końcu). */
export function deckWords(deck: DeckDefinition, words: readonly Word[]): readonly Word[] {
  let byDeck = deckWordsCache.get(words);
  if (!byDeck) {
    byDeck = new Map();
    deckWordsCache.set(words, byDeck);
  }
  let list = byDeck.get(deck.id);
  if (!list) {
    list = learnableWords(words).filter(deck.includes);
    byDeck.set(deck.id, list);
  }
  return list;
}

/** Talia z policzonym postępem — do karty na liście talii. */
export function deckSummary(deck: DeckDefinition, words: readonly Word[], progress: WordProgress): Deck & { mastered: number } {
  const list = deckWords(deck, words);
  const mastered = list.filter((word) => isMastered(progress, word.id)).length;
  return {
    id: deck.id,
    name: deck.name,
    levelLabel: deck.levelLabel,
    wordCount: list.length,
    progress: list.length > 0 ? mastered / list.length : 0,
    tone: deck.tone,
    mastered,
  };
}
