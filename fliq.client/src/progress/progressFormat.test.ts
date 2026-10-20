import { describe, expect, it } from 'vitest';
import { emptyProgress } from '@/lib/mastery';
import { parseProgress } from '@/progress/progressFormat';

describe('parseProgress', () => {
  it('przyjmuje pełny zapis', () => {
    const value = { streaks: { '1': 2 }, mastered: { '2': '2026-10-19' }, queued: ['3'], activity: { '2026-10-19': 5 }, xp: { '2026-10-19': 50 }, misses: { '4': 1 } };
    expect(parseProgress(JSON.parse(JSON.stringify(value)))).toEqual(value);
  });

  it('uzupełnia pola, których starsze zapisy nie miały', () => {
    expect(parseProgress({ streaks: {}, mastered: {} })).toEqual(emptyProgress);
  });

  it('odrzuca uszkodzone dane', () => {
    expect(parseProgress(null)).toBeNull();
    expect(parseProgress('tekst')).toBeNull();
    expect(parseProgress({ streaks: { '1': 'dwa' }, mastered: {} })).toBeNull();
    expect(parseProgress({ streaks: {}, mastered: { '1': 5 } })).toBeNull();
    expect(parseProgress({ streaks: [], mastered: {} })).toBeNull();
  });

  it('pomija złe wpisy w polach dodatkowych zamiast odrzucać cały zapis', () => {
    expect(parseProgress({ streaks: {}, mastered: {}, queued: ['1', 2], activity: 'x', misses: null })).toEqual({
      ...emptyProgress,
      queued: ['1'],
    });
  });
});
