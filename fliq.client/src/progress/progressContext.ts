import { createContext } from 'react';
import type { WordProgress } from '@/lib/mastery';

export interface ProgressContextValue {
  progress: WordProgress;
  /** Odpowiedź w quizie: licznik słowa, zaliczenie i aktywność dnia. */
  record: (wordId: string, correct: boolean) => void;
  /** Odpowiedź w trybie bez zaliczania słów (np. „Wpisz sam”) — liczy się do serii dni i XP. */
  practice: (correct: boolean, xp: number) => void;
  /** Pomyłka poza quizem (np. „Wpisz sam”) — słowo trafia na listę trudnych. */
  miss: (wordId: string) => void;
  enqueue: (wordId: string) => void;
  /** Nowy cel dnia (ile słów zaliczyć dziennie). */
  setGoal: (words: number) => void;
  /** Dołącza postęp z innego źródła (np. z konta Google) — bez gubienia niczego z obu stron. */
  merge: (other: WordProgress) => void;
  /** Podmienia cały postęp — po synchronizacji z kontem albo po wylogowaniu. */
  replace: (next: WordProgress) => void;
}

export const ProgressContext = createContext<ProgressContextValue | null>(null);

/* v2: zaliczone słowa z datą zaliczenia (do celu dnia). Wpis z v1 nie miał dat, więc jest porzucany. */
export const PROGRESS_STORAGE_KEY = 'fliq-progress-v2';
export const LEGACY_PROGRESS_STORAGE_KEY = 'fliq-progress';
