import { dailyGoal } from '@/lib/goal';
import { isMastered, todayKey, type WordProgress } from '@/lib/mastery';
import { shiftDay } from '@/lib/streak';
import { cefrLevel, learnableWords } from '@/lib/words';
import type { CefrLevel, Word } from '@/types/models';

/* Statystyki liczone z zapisanego postępu — bez osobnej historii, więc działają też dla starszych zapisów. */

export interface DayStats {
  /** RRRR-MM-DD */
  day: string;
  /** Słowa zaliczone tego dnia. */
  mastered: number;
  /** Dobre odpowiedzi tego dnia (quiz + „Wpisz sam”). */
  correct: number;
}

/** Ostatnie `days` dni do dziś włącznie, od najstarszego. */
export function dailySeries(progress: WordProgress, days: number, today = todayKey()): DayStats[] {
  const masteredByDay = new Map<string, number>();
  for (const day of Object.values(progress.mastered)) masteredByDay.set(day, (masteredByDay.get(day) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const day = shiftDay(today, i - days + 1);
    return { day, mastered: masteredByDay.get(day) ?? 0, correct: progress.activity[day] ?? 0 };
  });
}

export interface Totals {
  mastered: number;
  /** Słowa zaczęte, ale jeszcze nie zaliczone (1–2 dobre odpowiedzi z rzędu). */
  inProgress: number;
  correct: number;
  mistakes: number;
  /** Odsetek dobrych odpowiedzi; `null`, gdy nie było jeszcze odpowiedzi. */
  accuracy: number | null;
  /** Dni z co najmniej jedną dobrą odpowiedzią. */
  learningDays: number;
}

const sum = (values: Iterable<number>) => [...values].reduce((a, b) => a + b, 0);

export function totals(progress: WordProgress): Totals {
  const correct = sum(Object.values(progress.activity));
  const mistakes = sum(Object.values(progress.misses));
  const answers = correct + mistakes;
  return {
    mastered: Object.keys(progress.mastered).length,
    inProgress: Object.values(progress.streaks).filter((n) => n > 0).length,
    correct,
    mistakes,
    accuracy: answers > 0 ? correct / answers : null,
    learningDays: Object.values(progress.activity).filter((n) => n > 0).length,
  };
}

/** W ilu dniach z listy osiągnięto obecny cel dnia. */
export function goalDays(progress: WordProgress, series: readonly DayStats[]): number {
  const target = dailyGoal(progress);
  return series.filter((d) => d.mastered >= target).length;
}

export interface LevelProgress {
  level: CefrLevel;
  mastered: number;
  total: number;
}

/** Postęp w każdym poziomie słownika (A2–C1), w kolejności poziomów. */
export function levelProgress(words: readonly Word[], progress: WordProgress): LevelProgress[] {
  const byLevel = new Map<CefrLevel, LevelProgress>();
  for (const word of learnableWords(words)) {
    const level = cefrLevel(word);
    const entry = byLevel.get(level) ?? { level, mastered: 0, total: 0 };
    entry.total++;
    if (isMastered(progress, word.id)) entry.mastered++;
    byLevel.set(level, entry);
  }
  return [...byLevel.values()].sort((a, b) => a.level.localeCompare(b.level));
}
