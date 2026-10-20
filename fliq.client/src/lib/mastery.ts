import { randomInt } from '@/lib/random';
import type { Activity } from '@/lib/streak';
import { XP_REWARD } from '@/lib/xp';
import type { Word } from '@/types/models';

/** Ile razy z rzędu trzeba trafić słowo, żeby je zaliczyć. */
export const MASTERY_TARGET = 3;

/** Ile słów jest jednocześnie „w obiegu” quizu. */
const ACTIVE_POOL_SIZE = 5;

/** Cel dnia ustawiony przez użytkownika (lib/goal.ts). */
export interface DailyGoal {
  /** Ile słów zaliczyć dziennie. */
  words: number;
  /** Kiedy ustawiono (ISO) — przy łączeniu dwóch zapisów wygrywa nowszy cel. */
  setAt: string;
}

export interface WordProgress {
  /** Dobre odpowiedzi z rzędu dla słów w trakcie nauki (brak wpisu = 0). */
  streaks: Readonly<Record<string, number>>;
  /** Słowa zaliczone — trafione {@link MASTERY_TARGET} razy z rzędu — z dniem zaliczenia (RRRR-MM-DD). */
  mastered: Readonly<Record<string, string>>;
  /** Słowa dodane ręcznie (np. z wyszukiwarki) — trafiają do quizu przed kolejnymi z listy częstości. */
  queued: readonly string[];
  /** Dobre odpowiedzi w poszczególne dni — z tego liczy się seria dni (lib/streak.ts). */
  activity: Activity;
  /** XP zdobyte w poszczególne dni — z tego serwer liczy miejsce w lidze (lib/xp.ts). */
  xp: Readonly<Record<string, number>>;
  /** Ile razy pomylono słowo (quiz, „Wpisz sam”) — z tego powstaje lista trudnych słów. */
  misses: Readonly<Record<string, number>>;
  /** Brak = cel domyślny. */
  goal?: DailyGoal;
}

export const emptyProgress: WordProgress = { streaks: {}, mastered: {}, queued: [], activity: {}, xp: {}, misses: {} };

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

/** Liczy dobrą odpowiedź do dzisiejszej aktywności (serii dni) i XP — z każdego trybu, nie tylko z quizu. */
export function recordPractice(progress: WordProgress, correct: boolean, xp: number, today = todayKey()): WordProgress {
  if (!correct) return progress;
  return {
    ...progress,
    activity: { ...progress.activity, [today]: (progress.activity[today] ?? 0) + 1 },
    xp: { ...progress.xp, [today]: (progress.xp[today] ?? 0) + xp },
  };
}

export function recordMiss(progress: WordProgress, wordId: string): WordProgress {
  return { ...progress, misses: { ...progress.misses, [wordId]: (progress.misses[wordId] ?? 0) + 1 } };
}

export function missCount(progress: WordProgress, wordId: string): number {
  return progress.misses[wordId] ?? 0;
}

/** Dobra odpowiedź podbija licznik słowa (a na {@link MASTERY_TARGET} je zalicza), błędna go zeruje i liczy się jako pomyłka. */
export function recordAnswer(progress: WordProgress, wordId: string, correct: boolean, today = todayKey()): WordProgress {
  const practiced = correct ? recordPractice(progress, correct, XP_REWARD.quiz, today) : recordMiss(progress, wordId);
  if (isMastered(practiced, wordId)) return practiced;

  const { [wordId]: current = 0, ...streaks } = practiced.streaks;
  if (!correct) return { ...practiced, streaks };

  const next = current + 1;
  if (next >= MASTERY_TARGET) {
    return {
      ...practiced,
      streaks,
      mastered: { ...practiced.mastered, [wordId]: today },
      queued: practiced.queued.filter((id) => id !== wordId),
    };
  }
  return { ...practiced, streaks: { ...streaks, [wordId]: next } };
}

/** Nowszy z dwóch celów dnia (albo ten, który w ogóle jest). */
function newerGoal(a: DailyGoal | undefined, b: DailyGoal | undefined): DailyGoal | undefined {
  if (!a || !b) return a ?? b;
  return b.setAt > a.setAt ? b : a;
}

function mergeRecords<T>(a: Readonly<Record<string, T>>, b: Readonly<Record<string, T>>, pick: (x: T, y: T) => T): Record<string, T> {
  const result: Record<string, T> = { ...a };
  for (const [key, value] of Object.entries(b)) {
    const mine = result[key];
    result[key] = mine === undefined ? value : pick(mine, value);
  }
  return result;
}

/**
 * Łączy dwa zapisy postępu (np. z tej przeglądarki i z konta Google) tak, żeby nic nie przepadło:
 * zaliczone słowa się sumują (z wcześniejszą datą), a liczniki biorą wyższą wartość. Sumować ich nie można —
 * te same odpowiedzi mogły już być w obu zapisach po poprzedniej synchronizacji.
 */
export function mergeProgress(a: WordProgress, b: WordProgress): WordProgress {
  const mastered = mergeRecords(a.mastered, b.mastered, (x, y) => (x < y ? x : y));
  const streaks = Object.fromEntries(
    Object.entries(mergeRecords(a.streaks, b.streaks, Math.max)).filter(([id]) => mastered[id] === undefined),
  );
  const goal = newerGoal(a.goal, b.goal);
  return {
    streaks,
    mastered,
    queued: [...new Set([...a.queued, ...b.queued])].filter((id) => mastered[id] === undefined),
    activity: mergeRecords(a.activity, b.activity, Math.max),
    xp: mergeRecords(a.xp, b.xp, Math.max),
    misses: mergeRecords(a.misses, b.misses, Math.max),
    // Bez pustego klucza — porównanie zapisów przez JSON (AccountProvider) ma widzieć ten sam kształt
    ...(goal && { goal }),
  };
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
 * Wybiera kolejne słowo do quizu z `words` (w kolejności nauki). W obiegu jest kilka
 * niezaliczonych słów: najpierw dodane ręcznie, potem kolejne z listy; zaliczone wypada,
 * a na jego miejsce wchodzi następne. Unika powtórzenia słowa z poprzedniego pytania, jeśli jest z czego wybierać.
 * `findWord` zamienia id z kolejki na słowa — id słów, których nie ma już w słowniku, są pomijane.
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
