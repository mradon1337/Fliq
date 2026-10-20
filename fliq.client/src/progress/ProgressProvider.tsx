import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setDailyGoal } from '@/lib/goal';
import {
  emptyProgress,
  enqueueWord,
  mergeProgress,
  recordAnswer,
  recordMiss,
  recordPractice,
  type WordProgress,
} from '@/lib/mastery';
import { LEGACY_PROGRESS_STORAGE_KEY, PROGRESS_STORAGE_KEY, ProgressContext } from './progressContext';
import { parseProgress } from './progressFormat';

function readStoredProgress(): WordProgress {
  try {
    localStorage.removeItem(LEGACY_PROGRESS_STORAGE_KEY);
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) return parseProgress(JSON.parse(raw)) ?? emptyProgress;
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

  const practice = useCallback((correct: boolean, xp: number) => {
    setProgress((p) => recordPractice(p, correct, xp));
  }, []);

  const miss = useCallback((wordId: string) => {
    setProgress((p) => recordMiss(p, wordId));
  }, []);

  const enqueue = useCallback((wordId: string) => {
    setProgress((p) => enqueueWord(p, wordId));
  }, []);

  const setGoal = useCallback((words: number) => {
    setProgress((p) => setDailyGoal(p, words));
  }, []);

  const merge = useCallback((other: WordProgress) => {
    setProgress((p) => mergeProgress(p, other));
  }, []);

  const replace = useCallback((next: WordProgress) => setProgress(next), []);

  const value = useMemo(
    () => ({ progress, record, practice, miss, enqueue, setGoal, merge, replace }),
    [progress, record, practice, miss, enqueue, setGoal, merge, replace],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
