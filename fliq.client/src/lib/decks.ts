import { categoryWords, type CategoryId } from '@/data/categories';
import { isMastered, missCount, type WordProgress } from '@/lib/mastery';
import { findWord, learnableWords } from '@/lib/words';
import type { Deck, Tone, Word } from '@/types/models';

interface DeckInfo {
  id: string;
  name: string;
  levelLabel: string;
  description: string;
  tone: Tone;
  /** Na liście talii zajmuje cały wiersz nad resztą grupy, żeby pozostałe układały się równo po cztery. */
  featured?: boolean;
}

/**
 * Talia = wycinek słownika wyznaczony regułą, więc liczby i postęp są zawsze prawdziwe.
 * Stała reguła (`includes`) albo lista zależna od postępu użytkownika (`pick`, np. trudne słowa).
 */
export type DeckDefinition = DeckInfo &
  ({ includes: (word: Word) => boolean } | { pick: (words: readonly Word[], progress: WordProgress) => readonly Word[] });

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

export type DeckGroup = 'poziom' | 'czesc-mowy' | 'kategoria';

export const deckGroups: ReadonlyArray<{ id: DeckGroup; title: string }> = [
  { id: 'poziom', title: 'Poziomy trudności' },
  { id: 'czesc-mowy', title: 'Części mowy' },
  { id: 'kategoria', title: 'Kategorie' },
];

const ALL_LEVELS = 'A2–C1';

/**
 * Pozycja na liście częstości setnego słowa w słowniku — słowa funkcyjne (the, and…) usunięto, więc 100 najczęstszych
 * słów treściowych sięga dalej niż do miejsca 100. Test w decks.test.ts pilnuje, żeby talia miała dokładnie 100 słów.
 */
export const TOP_100_LAST_RANK = 163;

/** Talia tematyczna: słowa z ręcznie przygotowanej listy w data/categories.ts. */
function category(id: CategoryId, name: string, description: string, tone: Tone): DeckDefinition & { group: DeckGroup } {
  let members: ReadonlySet<string> | undefined;
  return {
    id,
    group: 'kategoria',
    name,
    levelLabel: ALL_LEVELS,
    description,
    tone,
    includes: (w) => {
      // Zbiór budowany przy pierwszym użyciu, a nie przy starcie aplikacji
      members ??= new Set(categoryWords[id].split(/\s+/).filter(Boolean));
      return members.has(w.en.toLowerCase());
    },
  };
}

export const deckDefinitions: ReadonlyArray<DeckDefinition & { group: DeckGroup }> = [
  { id: '100-najczestszych', group: 'poziom', name: '100 najczęstszych', levelLabel: 'A2', description: 'Sto najczęściej używanych słów — na sam początek.', tone: 'mint', featured: true, includes: (w) => w.rank <= TOP_100_LAST_RANK },
  { id: 'a2', group: 'poziom', name: 'Podstawy', levelLabel: 'A2', description: 'Najczęstsze słowa — pierwszy tysiąc z listy.', tone: 'butter', includes: (w) => w.level === 1 },
  { id: 'b1', group: 'poziom', name: 'Średni poziom', levelLabel: 'B1', description: 'Słowa z miejsc 1001–3000 na liście częstości.', tone: 'sky', includes: (w) => w.level === 2 },
  { id: 'b2', group: 'poziom', name: 'Wyższy średni', levelLabel: 'B2', description: 'Słowa z miejsc 3001–6000 na liście częstości.', tone: 'pink', includes: (w) => w.level === 3 },
  { id: 'c1', group: 'poziom', name: 'Zaawansowane', levelLabel: 'C1', description: 'Rzadsze słowa z końca listy częstości.', tone: 'lilac', includes: (w) => w.level === 4 },

  { id: 'rzeczowniki', group: 'czesc-mowy', name: 'Rzeczowniki', levelLabel: ALL_LEVELS, description: 'Wszystkie rzeczowniki ze słownika.', tone: 'mint', includes: (w) => w.pos === 'noun' },
  { id: 'czasowniki', group: 'czesc-mowy', name: 'Czasowniki', levelLabel: ALL_LEVELS, description: 'Wszystkie czasowniki ze słownika.', tone: 'peach', includes: (w) => w.pos === 'verb' },
  { id: 'przymiotniki', group: 'czesc-mowy', name: 'Przymiotniki', levelLabel: ALL_LEVELS, description: 'Wszystkie przymiotniki ze słownika.', tone: 'sky', includes: (w) => w.pos === 'adj' },
  { id: 'przyslowki', group: 'czesc-mowy', name: 'Przysłówki', levelLabel: ALL_LEVELS, description: 'Wszystkie przysłówki ze słownika.', tone: 'butter', includes: (w) => w.pos === 'adv' },

  category('codziennosc', 'Dom i codzienność', 'Mieszkanie, sprzęty, ubrania, rodzina i domowe czynności.', 'butter'),
  category('jedzenie', 'Jedzenie i kuchnia', 'Potrawy, produkty, smaki i kuchenne przybory.', 'peach'),
  category('podroze', 'Podróże i miasto', 'Transport, miejsca w mieście, wyjazdy i kierunki.', 'sky'),
  category('emocje', 'Emocje i charakter', 'Uczucia, nastroje i cechy charakteru.', 'pink'),
  category('technologia', 'Technologia i rozrywka', 'Komputer, internet, gry, muzyka i filmy.', 'lilac'),
  category('szkola', 'Szkoła i praca', 'Nauka w szkole i na studiach, zawody i biuro.', 'butter'),
  category('przyroda', 'Przyroda i zwierzęta', 'Pogoda, krajobraz, rośliny i zwierzęta.', 'mint'),
  category('zdrowie', 'Ciało i zdrowie', 'Części ciała, choroby, leczenie i forma.', 'peach'),
];

/** Stałe talie, w których jest słowo — linki ze strony słowa. */
export function decksWith(word: Word): Array<DeckDefinition & { group: DeckGroup }> {
  return deckDefinitions.filter((deck) => 'includes' in deck && deck.includes(word));
}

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
