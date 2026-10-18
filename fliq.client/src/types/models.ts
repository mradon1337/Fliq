export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

/** Stałe pastele z makiety. */
export type Tone = 'lilac' | 'butter' | 'pink' | 'sky' | 'mint' | 'peach';

/** Pastele zależne od motywu (--p1…--p4). */
export type ThemedTone = 'p1' | 'p2' | 'p3' | 'p4';

/** Pasmo częstości ze słownika: 1 = 1–1000, 2 = 1001–3000, 3 = 3001–6000, 4 = 6001–10000. */
export type WordLevel = 1 | 2 | 3 | 4;

export type PartOfSpeech = 'noun' | 'verb' | 'adj' | 'adv' | 'prep' | 'pron' | 'conj' | 'num' | 'intj';

/** Hasło ze słownika 10 000 słów (src/data/words.csv). */
export interface Word {
  id: string;
  /** Pozycja na liście częstości, 1 = najczęstsze. */
  rank: number;
  level: WordLevel;
  en: string;
  pos: PartOfSpeech;
  /** Główne tłumaczenie. */
  pl: string;
  /** Wszystkie poprawne tłumaczenia; pierwsze to zawsze `pl`. */
  plAll: readonly string[];
}

export interface QuizQuestion {
  id: string;
  word: string;
  ipa?: string;
  level: CefrLevel;
  options: readonly string[];
  correctIndex: number;
}

export interface TypeTask {
  id: string;
  word: string;
  ipa?: string;
  partOfSpeech: string;
  level: CefrLevel;
  /** Odpowiedź pokazywana na kafelkach. */
  answer: string;
  /** Wszystkie odpowiedzi uznawane za poprawne (łącznie z `answer`). */
  accepted: readonly string[];
  example?: string;
  examplePl?: string;
}

export interface FlashcardData {
  id: string;
  word: string;
  ipa?: string;
  translation: string;
  /** Pozostałe znaczenia, pokazywane gdy brak przykładu. */
  otherMeanings?: readonly string[];
  example?: string;
  examplePl?: string;
}

export type FlashcardGrade = 'again' | 'hard' | 'good';

export interface Deck {
  id: string;
  name: string;
  levelLabel: string;
  wordCount: number;
  /** 0–1 */
  progress: number;
  tone: Tone;
}

export interface LeagueEntry {
  position: number;
  initials: string;
  name: string;
  xp: number;
  avatarTone: Tone;
  isMe: boolean;
}

export interface UserStats {
  streakDays: number;
  learnedWords: number;
  totalWords: number;
  level: CefrLevel;
  /** 0–1 */
  mastered: number;
  wordsToGoal: number;
  dailyGoal: { done: number; target: number };
  reviewsDue: number;
  league: {
    name: string;
    endsIn: string;
    promotionSpots: number;
  };
}
