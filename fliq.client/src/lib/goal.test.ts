import { describe, expect, it } from 'vitest';
import { DEFAULT_DAILY_GOAL, dailyGoal, goalOptions, goalStatus, isValidGoal, setDailyGoal } from '@/lib/goal';
import { emptyProgress, mergeProgress, recordAnswer, type WordProgress } from '@/lib/mastery';
import { parseProgress } from '@/progress/progressFormat';

const DAY = '2026-10-19';

function masterWords(progress: WordProgress, ids: readonly string[], day = DAY): WordProgress {
  return ids.reduce((p, id) => [1, 2, 3].reduce((q) => recordAnswer(q, id, true, day), p), progress);
}

describe('cel dnia', () => {
  it('bez ustawienia jest domyślny', () => {
    expect(dailyGoal(emptyProgress)).toBe(DEFAULT_DAILY_GOAL);
    expect(goalOptions.map((o) => o.words)).toContain(DEFAULT_DAILY_GOAL);
  });

  it('liczy słowa zaliczone danego dnia', () => {
    const p = masterWords(setDailyGoal(emptyProgress, 5), ['1', '2', '3']);
    expect(goalStatus(p, DAY)).toEqual({ target: 5, done: 3, left: 2, reached: false, fraction: 0.6 });
    expect(goalStatus(masterWords(p, ['4', '5', '6']), DAY)).toMatchObject({ done: 6, left: 0, reached: true, fraction: 1 });
    expect(goalStatus(p, '2026-10-20').done).toBe(0);
  });

  it('odrzuca nieprawidłowe wartości i nie zmienia daty przy tym samym celu', () => {
    expect(setDailyGoal(emptyProgress, 0)).toBe(emptyProgress);
    expect(setDailyGoal(emptyProgress, 2.5)).toBe(emptyProgress);
    expect(isValidGoal(101)).toBe(false);
    const p = setDailyGoal(emptyProgress, 20);
    expect(setDailyGoal(p, 20)).toBe(p);
  });

  it('przy łączeniu dwóch urządzeń wygrywa nowszy cel', () => {
    const older = setDailyGoal(emptyProgress, 5, new Date('2026-10-01T10:00:00Z'));
    const newer = setDailyGoal(emptyProgress, 30, new Date('2026-10-02T10:00:00Z'));
    expect(dailyGoal(mergeProgress(older, newer))).toBe(30);
    expect(dailyGoal(mergeProgress(newer, older))).toBe(30);
    expect(dailyGoal(mergeProgress(emptyProgress, older))).toBe(5);
    expect('goal' in mergeProgress(emptyProgress, emptyProgress)).toBe(false);
  });

  it('przetrwa zapis i odczyt, a uszkodzony cel jest pomijany', () => {
    const p = setDailyGoal(emptyProgress, 20);
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(parseProgress({ ...emptyProgress, goal: { words: -3, setAt: 'x' } })).toEqual(emptyProgress);
  });
});
