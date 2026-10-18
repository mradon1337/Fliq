import { todayKey } from '@/lib/mastery';

/** Ile dobrych odpowiedzi (quiz + „Wpisz sam”) trzeba danego dnia, żeby dzień liczył się do serii. */
export const STREAK_MIN_CORRECT = 10;

/** Dobre odpowiedzi w poszczególne dni, klucz RRRR-MM-DD. */
export type Activity = Readonly<Record<string, number>>;

export function correctOn(activity: Activity, day: string): number {
  return activity[day] ?? 0;
}

export function isActiveDay(activity: Activity, day: string): boolean {
  return correctOn(activity, day) >= STREAK_MIN_CORRECT;
}

/** Przesuwa dzień RRRR-MM-DD o `delta` dni w kalendarzu lokalnym (bez pułapek ze zmianą czasu). */
export function shiftDay(day: string, delta: number): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + delta));
}

/**
 * Bieżąca seria dni z rzędu. Dzisiejszy dzień jeszcze trwa, więc dopóki nie jest zaliczony,
 * seria liczy się do wczoraj — przepada dopiero, gdy minie cały dzień bez nauki.
 */
export function currentStreak(activity: Activity, today = todayKey()): number {
  let day = isActiveDay(activity, today) ? today : shiftDay(today, -1);
  let days = 0;
  while (isActiveDay(activity, day)) {
    days++;
    day = shiftDay(day, -1);
  }
  return days;
}

/** Najdłuższa seria w historii. */
export function bestStreak(activity: Activity): number {
  const days = Object.keys(activity)
    .filter((day) => isActiveDay(activity, day))
    .sort();
  let best = 0;
  let run = 0;
  let previous: string | undefined;
  for (const day of days) {
    run = previous !== undefined && shiftDay(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

export interface WeekDay {
  label: string;
  day: string;
  done: boolean;
  isToday: boolean;
}

const WEEK_LABELS = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];

/** Bieżący tydzień od poniedziałku, z zaznaczeniem dni zaliczonych do serii. */
export function currentWeek(activity: Activity, today = todayKey()): WeekDay[] {
  const [y = 0, m = 1, d = 1] = today.split('-').map(Number);
  // getDay(): 0 = niedziela; w Polsce tydzień zaczyna się w poniedziałek
  const fromMonday = (new Date(y, m - 1, d).getDay() + 6) % 7;
  const monday = shiftDay(today, -fromMonday);
  return WEEK_LABELS.map((label, i) => {
    const day = shiftDay(monday, i);
    return { label, day, done: isActiveDay(activity, day), isToday: day === today };
  });
}
