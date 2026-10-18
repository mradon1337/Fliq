import { randomInt } from '@/lib/random';
import type { Word } from '@/types/models';

/** Ile razy z rzędu trzeba trafić słowo, żeby je zaliczyć. */
export const MASTERY_TARGET = 3;

/** Ile słów jest jednocześnie „w obiegu” quizu. */
const ACTIVE_POOL_SIZE = 5;

export interface WordProgress {
  /** Dobre odpowiedzi z rzędu dla słów w trakcie nauki (brak wpisu = 0). */
  streaks: Readonly<Record<string, number>>;
  /** Słowa zaliczone — trafione {@link MASTERY_TARGET} razy z rzędu — z dniem zaliczenia (RRRR-MM-DD). */
  mastered: Readonly<Record<string, string>>;
  /** Słowa dodane ręcznie (np. z wyszukiwarki) — trafiają do quizu przed kolejnymi z listy częstości. */
  queued: readonly string[];
}

export const emptyProgress: WordProgress = { streaks: {}, mastered: {}, queued: [] };

/** Dzisiejsza data w strefie użytkownika, np. „2026-10-18”. */
export function todayKey(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isMastered(progress: WordProgress, wordId: string): boolean {
  return progress.mastered[wordId] !== undefined;
}

export function wordStreak(progress: WordProgress, wordId: string): number {
  return isMastered(progress, wordId) ? MASTERY_TARGET : (progress.streaks[wordId] ?? 0);
}

export function masteredOn(progress: WordProgress, day: string): number {
  return Object.values(progress.mastered).filter((d) => d === day).length;
}

/** Dobra odpowiedź podbija licznik słowa (a na {@link MASTERY_TARGET} je zalicza), błędna go zeruje. */
export function recordAnswer(progress: WordProgress, wordId: string, correct: boolean, today = todayKey()): WordProgress {
  if (isMastered(progress, wordId)) return progress;

  const { [wordId]: current = 0, ...streaks } = progress.streaks;
  if (!correct) return { ...progress, streaks };

  const next = current + 1;
  if (next >= MASTERY_TARGET) {
    return {
      streaks,
      mastered: { ...progress.mastered, [wordId]: today },
      queued: progress.queued.filter((id) => id !== wordId),
    };
  }
  return { ...progress, streaks: { ...streaks, [wordId]: next } };
}

export function isQueued(progress: WordProgress, wordId: string): boolean {
  return progress.queued.includes(wordId);
}

/** Dodaje słowo na koniec kolejki ręcznie wybranych słów (zaliczonych i już dodanych nie dubluje). */
export function enqueueWord(progress: WordProgress, wordId: string): WordProgress {
  if (isMastered(progress, wordId) || isQueued(progress, wordId)) return progress;
  return { ...progress, queued: [...progress.queued, wordId] };
}

/** Pierwsze niezaliczone słowo z listy, czyli to, na którym użytkownik jest teraz. */
export function nextToLearn(words: readonly Word[], progress: WordProgress): Word | undefined {
  return words.find((word) => !isMastered(progress, word.id));
}

/**
 * Wybiera kolejne słowo do quizu z `words` (uporządkowanych wg częstości). W obiegu jest kilka
 * niezaliczonych słów: najpierw dodane ręcznie, potem najczęstsze z listy; zaliczone wypada,
 * a na jego miejsce wchodzi następne. Unika powtórzenia słowa z poprzedniego pytania, jeśli jest z czego wybierać.
 * `findWord` odnajduje słowa z kolejki — mogą spoza `words` (np. słowa funkcyjne dodane z wyszukiwarki).
 */
export function pickNextWord(
  words: readonly Word[],
  progress: WordProgress,
  previousId?: string,
  findWord?: (id: string) => Word | undefined,
): Word {
  const pool: Word[] = [];
  for (const id of progress.queued) {
    const word = findWord?.(id);
    if (word && !isMastered(progress, id)) pool.push(word);
    if (pool.length === ACTIVE_POOL_SIZE) break;
  }
  for (const word of words) {
    if (pool.length === ACTIVE_POOL_SIZE) break;
    if (!isMastered(progress, word.id) && !pool.includes(word)) pool.push(word);
  }

  const candidates = pool.length > 1 ? pool.filter((word) => word.id !== previousId) : pool;
  // Wszystko zaliczone — dalej losujemy z całej listy jako powtórkę
  const source = candidates.length > 0 ? candidates : words;
  const word = source[randomInt(source.length)];
  if (!word) {
    throw new Error('pickNextWord: lista słów jest pusta.');
  }
  return word;
}
