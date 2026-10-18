export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

/** Stałe pastele z makiety. */
export type Tone = 'lilac' | 'butter' | 'pink' | 'sky' | 'mint' | 'peach';

/** Pastele zależne od motywu (--p1…--p4). */
export type ThemedTone = 'p1' | 'p2' | 'p3' | 'p4';

/** Pasmo częstości ze słownika: 1 = 1–1000, 2 = 1001–3000, 3 = 3001–6000, 4 = 6001+ (z uzupełnieniami 10001–10205). */
export type WordLevel = 1 | 2 | 3 | 4;

export type Lang = 'en' | 'pl';

/** Kierunek nauki: z jakiego języka pytamy, na jaki odpowiadamy. */
export type Direction = 'en-pl' | 'pl-en';

/** Tylko słowa treściowe — słowa funkcyjne (spójniki, przyimki, zaimki…) usunięto ze słownika. */
export type PartOfSpeech = 'noun' | 'verb' | 'adj' | 'adv';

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
  /** Id hasła ze słownika. */
  id: string;
  word: string;
  /** Język pytania; odpowiedzi są w drugim języku. */
  lang: Lang;
  answerLang: Lang;
  ipa?: string;
  level: CefrLevel;
  options: readonly string[];
  correctIndex: number;
}

/** Jedna odpowiedź w rundzie quizu — do podsumowania po rundzie. */
export interface RoundAnswer {
  id: string;
  prompt: string;
  /** Poprawna odpowiedź. */
  answer: string;
  lang: Lang;
  answerLang: Lang;
  correct: boolean;
  /** Ta odpowiedź zaliczyła słowo (trzecia dobra z rzędu). */
  mastered: boolean;
}

export interface TypeTask {
  id: string;
  word: string;
  lang: Lang;
  answerLang: Lang;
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
  lang: Lang;
  translationLang: Lang;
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
  /** Ile słów dziennie zaliczyć (zaliczone słowa liczy przeglądarka, zob. useWordProgress). */
  dailyGoalTarget: number;
  reviewsDue: number;
  league: {
    name: string;
    endsIn: string;
    promotionSpots: number;
  };
}
