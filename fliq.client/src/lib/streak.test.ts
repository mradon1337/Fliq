import { describe, expect, it } from 'vitest';
import { STREAK_MIN_CORRECT, bestStreak, currentStreak, currentWeek, isActiveDay, shiftDay, type Activity } from '@/lib/streak';

const done = STREAK_MIN_CORRECT;

describe('shiftDay', () => {
  it('przechodzi przez granice miesięcy, lat i lata przestępne', () => {
    expect(shiftDay('2026-10-31', 1)).toBe('2026-11-01');
    expect(shiftDay('2026-01-01', -1)).toBe('2025-12-31');
    expect(shiftDay('2028-02-28', 1)).toBe('2028-02-29');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('nie gubi dnia przy zmianie czasu', () => {
    expect(shiftDay('2026-03-28', 1)).toBe('2026-03-29');
    expect(shiftDay('2026-03-29', 1)).toBe('2026-03-30');
    expect(shiftDay('2026-10-25', -1)).toBe('2026-10-24');
  });
});

describe('isActiveDay', () => {
  it(`dzień liczy się od ${STREAK_MIN_CORRECT} dobrych odpowiedzi`, () => {
    expect(isActiveDay({ '2026-10-19': done - 1 }, '2026-10-19')).toBe(false);
    expect(isActiveDay({ '2026-10-19': done }, '2026-10-19')).toBe(true);
    expect(isActiveDay({}, '2026-10-19')).toBe(false);
  });
});

describe('currentStreak', () => {
  const activity: Activity = { '2026-10-16': done, '2026-10-17': done, '2026-10-18': done + 5 };

  it('nieskończony dzisiejszy dzień nie przerywa serii', () => {
    expect(currentStreak(activity, '2026-10-19')).toBe(3);
    expect(currentStreak({ ...activity, '2026-10-19': 3 }, '2026-10-19')).toBe(3);
  });

  it('zaliczony dzisiejszy dzień dolicza się do serii', () => {
    expect(currentStreak({ ...activity, '2026-10-19': done }, '2026-10-19')).toBe(4);
  });

  it('cały dzień bez nauki zeruje serię', () => {
    expect(currentStreak(activity, '2026-10-20')).toBe(0);
    expect(currentStreak({}, '2026-10-19')).toBe(0);
  });

  it('dzień ze zbyt małą liczbą odpowiedzi przerywa serię', () => {
    expect(currentStreak({ ...activity, '2026-10-17': done - 1 }, '2026-10-19')).toBe(1);
  });
});

describe('bestStreak', () => {
  it('znajduje najdłuższą serię w historii', () => {
    const activity: Activity = {
      '2026-09-30': done,
      '2026-10-01': done,
      '2026-10-02': done,
      '2026-10-03': 2,
      '2026-10-10': done,
      '2026-10-11': done,
    };
    expect(bestStreak(activity)).toBe(3);
    expect(bestStreak({})).toBe(0);
  });
});

describe('currentWeek', () => {
  it('zaczyna tydzień od poniedziałku i zaznacza dzisiejszy dzień', () => {
    // 2026-10-21 to środa
    const week = currentWeek({ '2026-10-19': done, '2026-10-21': 1 }, '2026-10-21');
    expect(week.map((d) => d.day)).toEqual([
      '2026-10-19',
      '2026-10-20',
      '2026-10-21',
      '2026-10-22',
      '2026-10-23',
      '2026-10-24',
      '2026-10-25',
    ]);
    expect(week.map((d) => d.label)).toEqual(['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd']);
    expect(week.filter((d) => d.done).map((d) => d.label)).toEqual(['Pn']);
    expect(week.find((d) => d.isToday)?.label).toBe('Śr');
  });

  it('w niedzielę pokazuje mijający tydzień', () => {
    expect(currentWeek({}, '2026-10-25')[0]?.day).toBe('2026-10-19');
  });
});
