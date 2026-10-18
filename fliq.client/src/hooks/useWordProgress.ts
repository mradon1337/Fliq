import { useCallback, useEffect, useState } from 'react';
import { emptyProgress, enqueueWord, recordAnswer, type WordProgress } from '@/lib/mastery';

/* v2: zaliczone słowa z datą zaliczenia (do celu dnia). Wpis z v1 nie miał dat, więc jest porzucany. */
const STORAGE_KEY = 'fliq-progress-v2';
const LEGACY_STORAGE_KEY = 'fliq-progress';

function isRecordOf<T>(value: unknown, isItem: (item: unknown) => item is T): value is Record<string, T> {
  return typeof value === 'object' && value !== null && Object.values(value).every(isItem);
}

const isNumber = (v: unknown): v is number => typeof v === 'number';
const isString = (v: unknown): v is string => typeof v === 'string';

function readStoredProgress(): WordProgress {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'streaks' in parsed && 'mastered' in parsed) {
      const { streaks, mastered } = parsed;
      // Kolejka doszła później — starsze wpisy jej nie mają
      const queued = 'queued' in parsed && Array.isArray(parsed.queued) ? parsed.queued.filter(isString) : [];
      if (isRecordOf(streaks, isNumber) && isRecordOf(mastered, isString)) return { streaks, mastered, queued };
    }
  } catch {
    // Uszkodzony wpis albo brak dostępu do localStorage — zaczynamy od zera.
  }
  return emptyProgress;
}

/** Postęp zaliczania słów, zapisywany w localStorage przeglądarki do czasu, aż przejmie go API. */
export function useWordProgress() {
  const [progress, setProgress] = useState<WordProgress>(readStoredProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Brak dostępu do localStorage — postęp działa do odświeżenia strony.
    }
  }, [progress]);

  const record = useCallback((wordId: string, correct: boolean) => {
    setProgress((p) => recordAnswer(p, wordId, correct));
  }, []);

  const enqueue = useCallback((wordId: string) => {
    setProgress((p) => enqueueWord(p, wordId));
  }, []);

  return { progress, record, enqueue };
}
