import { masteredOn, todayKey, type WordProgress } from '@/lib/mastery';

/** Cel dnia = ile nowych słów zaliczyć danego dnia (słowo zalicza się po 3 dobrych odpowiedziach z rzędu). */
export const DEFAULT_DAILY_GOAL = 10;

export const goalOptions: ReadonlyArray<{ words: number; label: string; hint: string }> = [
  { words: 5, label: 'Na luzie', hint: 'ok. 5 min dziennie' },
  { words: 10, label: 'Normalnie', hint: 'ok. 10 min dziennie' },
  { words: 20, label: 'Ambitnie', hint: 'ok. 20 min dziennie' },
  { words: 30, label: 'Wyzwanie', hint: 'pół godziny i więcej' },
];

const MAX_GOAL = 100;

export function isValidGoal(words: number): boolean {
  return Number.isInteger(words) && words > 0 && words <= MAX_GOAL;
}

export function dailyGoal(progress: WordProgress): number {
  return progress.goal?.words ?? DEFAULT_DAILY_GOAL;
}

/** Zmienia cel; data zmiany rozstrzyga przy łączeniu postępu z dwóch urządzeń, który cel jest nowszy. */
export function setDailyGoal(progress: WordProgress, words: number, now = new Date()): WordProgress {
  if (!isValidGoal(words) || words === progress.goal?.words) return progress;
  return { ...progress, goal: { words, setAt: now.toISOString() } };
}

export interface GoalStatus {
  target: number;
  /** Słowa zaliczone danego dnia. */
  done: number;
  left: number;
  reached: boolean;
  /** 0–1, do paska postępu. */
  fraction: number;
}

export function goalStatus(progress: WordProgress, day = todayKey()): GoalStatus {
  const target = dailyGoal(progress);
  const done = masteredOn(progress, day);
  return { target, done, left: Math.max(target - done, 0), reached: done >= target, fraction: Math.min(done / target, 1) };
}
