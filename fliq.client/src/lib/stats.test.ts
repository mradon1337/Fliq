import { describe, expect, it } from 'vitest';
import { setDailyGoal } from '@/lib/goal';
import { emptyProgress, recordAnswer, type WordProgress } from '@/lib/mastery';
import { dailySeries, goalDays, levelProgress, totals } from '@/lib/stats';
import { word } from '@/test/fixtures';

function answers(progress: WordProgress, id: string, day: string, ...results: boolean[]): WordProgress {
  return results.reduce((p, correct) => recordAnswer(p, id, correct, day), progress);
}

const progress = answers(
  answers(answers(emptyProgress, '101', '2026-10-17', true, true, true), '102', '2026-10-19', true, false, true, true, true),
  '103',
  '2026-10-19',
  true,
);

describe('dailySeries', () => {
  it('zwraca kolejne dni do dziś, z zaliczeniami i dobrymi odpowiedziami', () => {
    expect(dailySeries(progress, 3, '2026-10-19')).toEqual([
      { day: '2026-10-17', mastered: 1, correct: 3 },
      { day: '2026-10-18', mastered: 0, correct: 0 },
      { day: '2026-10-19', mastered: 1, correct: 5 },
    ]);
  });

  it('przechodzi przez granicę miesiąca', () => {
    expect(dailySeries(emptyProgress, 3, '2026-11-01').map((d) => d.day)).toEqual(['2026-10-30', '2026-10-31', '2026-11-01']);
  });
});

describe('totals', () => {
  it('liczy zaliczone, zaczęte, skuteczność i dni nauki', () => {
    expect(totals(progress)).toEqual({
      mastered: 2,
      inProgress: 1,
      correct: 8,
      mistakes: 1,
      accuracy: 8 / 9,
      learningDays: 2,
    });
  });

  it('bez odpowiedzi skuteczność jest nieznana', () => {
    expect(totals(emptyProgress).accuracy).toBeNull();
  });
});

describe('goalDays', () => {
  it('liczy dni z osiągniętym obecnym celem', () => {
    const series = dailySeries(setDailyGoal(progress, 1), 7, '2026-10-19');
    expect(goalDays(setDailyGoal(progress, 1), series)).toBe(2);
    expect(goalDays(progress, series)).toBe(0);
  });
});

describe('levelProgress', () => {
  it('grupuje słowa po poziomach w kolejności', () => {
    const words = [word('101', 'a', 'a', 'noun', 1), word('102', 'b', 'b', 'noun', 1), word('7001', 'c', 'c', 'noun', 4)];
    expect(levelProgress(words, progress)).toEqual([
      { level: 'A2', mastered: 2, total: 2 },
      { level: 'C1', mastered: 0, total: 1 },
    ]);
  });
});
