import { isMastered, missCount, type WordProgress } from '@/lib/mastery';
import { findWord, learnableWords } from '@/lib/words';
import type { Deck, Tone, Word } from '@/types/models';

interface DeckInfo {
  id: string;
  name: string;
  levelLabel: string;
  description: string;
  tone: Tone;
}

/**
 * Talia = wycinek słownika wyznaczony regułą, więc liczby i postęp są zawsze prawdziwe.
 * Stała reguła (`includes`) albo lista zależna od postępu użytkownika (`pick`, np. trudne słowa).
 */
export type DeckDefinition = DeckInfo &
  ({ includes: (word: Word) => boolean } | { pick: (words: readonly Word[], progress: WordProgress) => readonly Word[] });

/** Słowa dopisane do słownika w miejsce słów funkcyjnych (id 10001+) — przedmioty i sprawy codzienne. */
const FIRST_SUPPLEMENT_RANK = 10001;

/** Niezaliczone słowa z pomyłkami — najczęściej mylone na górze. Zaliczone (3× z rzędu) same znikają z listy. */
function hardWords(words: readonly Word[], progress: WordProgress): readonly Word[] {
  return Object.keys(progress.misses)
    .filter((id) => missCount(progress, id) > 0 && !isMastered(progress, id))
    .map((id) => findWord(words, id))
    .filter((word) => word !== undefined)
    .sort((a, b) => missCount(progress, b.id) - missCount(progress, a.id) || a.rank - b.rank);
}

/** Trudne słowa mają własną zakładkę (/trudne), ale do quizu i fiszek trafiają tak samo jak talie (?talia=trudne). */
export const hardWordsDeck: DeckDefinition = {
  id: 'trudne',
  name: 'Trudne słowa',
  levelLabel: 'Twoje',
  description: 'Słowa z pomyłkami w quizie i „Wpisz sam”. Znikają z listy, gdy trafisz je 3 razy z rzędu.',
  tone: 'peach',
  pick: hardWords,
};

export const deckDefinitions: readonly DeckDefinition[] = [
  { id: 'a2', name: 'Podstawy', levelLabel: 'A2', description: 'Najczęstsze słowa — pierwszy tysiąc z listy.', tone: 'butter', includes: (w) => w.level === 1 },
  { id: 'b1', name: 'Średni poziom', levelLabel: 'B1', description: 'Słowa z miejsc 1001–3000 na liście częstości.', tone: 'sky', includes: (w) => w.level === 2 },
  { id: 'b2', name: 'Wyższy średni', levelLabel: 'B2', description: 'Słowa z miejsc 3001–6000 na liście częstości.', tone: 'pink', includes: (w) => w.level === 3 },
  { id: 'c1', name: 'Zaawansowane', levelLabel: 'C1', description: 'Rzadsze słowa z końca listy częstości.', tone: 'lilac', includes: (w) => w.level === 4 },
  {
    id: 'codziennosc',
    name: 'Dom i codzienność',
    levelLabel: 'Nowe',
    description: 'Kuchnia, dom, przyroda, ciało, ubrania — słowa dopisane do słownika.',
    tone: 'mint',
    includes: (w) => w.rank >= FIRST_SUPPLEMENT_RANK,
  },
  { id: 'czasowniki', name: 'Czasowniki', levelLabel: 'A2–C1', description: 'Wszystkie czasowniki ze słownika.', tone: 'peach', includes: (w) => w.pos === 'verb' },
  { id: 'przymiotniki', name: 'Przymiotniki', levelLabel: 'A2–C1', description: 'Wszystkie przymiotniki ze słownika.', tone: 'sky', includes: (w) => w.pos === 'adj' },
  { id: 'przyslowki', name: 'Przysłówki', levelLabel: 'A2–C1', description: 'Wszystkie przysłówki ze słownika.', tone: 'butter', includes: (w) => w.pos === 'adv' },
];

export function findDeck(id: string | null | undefined): DeckDefinition | undefined {
  return id === hardWordsDeck.id ? hardWordsDeck : deckDefinitions.find((deck) => deck.id === id);
}

/** Strona z listą słów talii — tam prowadzą „Wróć” i przyciski z pustego quizu czy fiszek. */
export function deckPage(deck: DeckDefinition): { to: string; label: string } {
  return deck === hardWordsDeck
    ? { to: '/trudne', label: 'Wróć do trudnych słów' }
    : { to: `/talie/${deck.id}`, label: `Wróć do talii „${deck.name}”` };
}

const deckWordsCache = new WeakMap<readonly Word[], Map<string, readonly Word[]>>();

/** Czy lista słów talii zależy od postępu (i może się zmieniać, aż do pustej). */
export function isDynamicDeck(deck: DeckDefinition): boolean {
  return 'pick' in deck;
}

/**
 * Słowa talii w kolejności nauki (jak w całym słowniku: czołówka listy na końcu).
 * Stałe talie liczą się raz i trafiają do pamięci podręcznej; dynamiczne — przy każdym wywołaniu.
 */
export function deckWords(deck: DeckDefinition, words: readonly Word[], progress: WordProgress): readonly Word[] {
  if ('pick' in deck) return deck.pick(words, progress);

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
  const list = deckWords(deck, words, progress);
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
