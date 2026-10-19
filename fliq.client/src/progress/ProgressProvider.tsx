import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { emptyProgress, enqueueWord, recordAnswer, recordMiss, recordPractice, type WordProgress } from '@/lib/mastery';
import { LEGACY_PROGRESS_STORAGE_KEY, PROGRESS_STORAGE_KEY, ProgressContext } from './progressContext';

function isRecordOf<T>(value: unknown, isItem: (item: unknown) => item is T): value is Record<string, T> {
  return typeof value === 'object' && value !== null && Object.values(value).every(isItem);
}

const isNumber = (v: unknown): v is number => typeof v === 'number';
const isString = (v: unknown): v is string => typeof v === 'string';

function readStoredProgress(): WordProgress {
  try {
    localStorage.removeItem(LEGACY_PROGRESS_STORAGE_KEY);
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return emptyProgress;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'streaks' in parsed && 'mastered' in parsed) {
      const { streaks, mastered } = parsed;
      // Kolejka, aktywność i pomyłki doszły później — starsze wpisy ich nie mają
      const queued = 'queued' in parsed && Array.isArray(parsed.queued) ? parsed.queued.filter(isString) : [];
      const activity = 'activity' in parsed && isRecordOf(parsed.activity, isNumber) ? parsed.activity : {};
      const misses = 'misses' in parsed && isRecordOf(parsed.misses, isNumber) ? parsed.misses : {};
      if (isRecordOf(streaks, isNumber) && isRecordOf(mastered, isString)) return { streaks, mastered, queued, activity, misses };
    }
  } catch {
    // Uszkodzony wpis albo brak dostępu do localStorage — zaczynamy od zera.
  }
  return emptyProgress;
}

/**
 * Postęp nauki, zapisywany w localStorage przeglądarki do czasu, aż przejmie go API.
 * Jeden stan dla całej aplikacji, żeby np. seria w panelu bocznym odświeżała się na żywo podczas quizu.
 */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<WordProgress>(readStoredProgress);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Brak dostępu do localStorage — postęp działa do odświeżenia strony.
    }
  }, [progress]);

  const record = useCallback((wordId: string, correct: boolean) => {
    setProgress((p) => recordAnswer(p, wordId, correct));
  }, []);

  const practice = useCallback((correct: boolean) => {
    setProgress((p) => recordPractice(p, correct));
  }, []);

  const miss = useCallback((wordId: string) => {
    setProgress((p) => recordMiss(p, wordId));
  }, []);

  const enqueue = useCallback((wordId: string) => {
    setProgress((p) => enqueueWord(p, wordId));
  }, []);

  const value = useMemo(() => ({ progress, record, practice, miss, enqueue }), [progress, record, practice, miss, enqueue]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
