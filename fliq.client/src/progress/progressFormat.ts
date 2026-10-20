import { isValidGoal } from '@/lib/goal';
import type { DailyGoal, WordProgress } from '@/lib/mastery';

/* Zapisany postęp (localStorage, konto na serwerze) to niezaufany JSON — sprawdzamy kształt, zanim trafi do aplikacji. */

function isRecordOf<T>(value: unknown, isItem: (item: unknown) => item is T): value is Record<string, T> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && Object.values(value).every(isItem);
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isString = (v: unknown): v is string => typeof v === 'string';

function isGoal(value: unknown): value is DailyGoal {
  return (
    typeof value === 'object' &&
    value !== null &&
    'words' in value &&
    isNumber(value.words) &&
    isValidGoal(value.words) &&
    'setAt' in value &&
    isString(value.setAt)
  );
}

/** Postęp z JSON-a albo `null`, gdy dane są uszkodzone lub w nieznanym formacie. */
export function parseProgress(value: unknown): WordProgress | null {
  if (typeof value !== 'object' || value === null || !('streaks' in value) || !('mastered' in value)) return null;
  const { streaks, mastered } = value;
  if (!isRecordOf(streaks, isNumber) || !isRecordOf(mastered, isString)) return null;
  // Kolejka, aktywność, XP i pomyłki doszły później — starsze wpisy ich nie mają
  const queued = 'queued' in value && Array.isArray(value.queued) ? value.queued.filter(isString) : [];
  const activity = 'activity' in value && isRecordOf(value.activity, isNumber) ? value.activity : {};
  const xp = 'xp' in value && isRecordOf(value.xp, isNumber) ? value.xp : {};
  const misses = 'misses' in value && isRecordOf(value.misses, isNumber) ? value.misses : {};
  const goal = 'goal' in value && isGoal(value.goal) ? { words: value.goal.words, setAt: value.goal.setAt } : undefined;
  return { streaks, mastered, queued, activity, xp, misses, ...(goal && { goal }) };
}
