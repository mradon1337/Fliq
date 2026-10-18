import { use } from 'react';
import { loadWords } from '@/data/words';
import type { Word } from '@/types/models';

/** Słownik 10 000 słów. Zawiesza komponent (Suspense), dopóki plik się nie wczyta. */
export function useWords(): readonly Word[] {
  return use(loadWords());
}
