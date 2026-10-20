import { describe, expect, it } from 'vitest';
import {
  MASTERY_TARGET,
  emptyProgress,
  enqueueWord,
  isMastered,
  masteredOn,
  mergeProgress,
  pickNextWord,
  recordAnswer,
  recordPractice,
  todayKey,
  wordStreak,
  type WordProgress,
} from '@/lib/mastery';
import { XP_REWARD } from '@/lib/xp';
import { word } from '@/test/fixtures';

const DAY = '2026-10-19';

function answer(progress: WordProgress, id: string, ...results: boolean[]): WordProgress {
  return results.reduce((p, correct) => recordAnswer(p, id, correct, DAY), progress);
}

describe('recordAnswer', () => {
  it(`zalicza słowo po ${MASTERY_TARGET} dobrych odpowiedziach z rzędu`, () => {
    const twice = answer(emptyProgress, '7', true, true);
    expect(isMastered(twice, '7')).toBe(false);
    expect(wordStreak(twice, '7')).toBe(2);

    const done = answer(twice, '7', true);
    expect(done.mastered).toEqual({ '7': DAY });
    expect(done.streaks).toEqual({});
    expect(wordStreak(done, '7')).toBe(MASTERY_TARGET);
  });

  it('błąd zeruje licznik i liczy się jako pomyłka', () => {
    const p = answer(emptyProgress, '7', true, true, false);
    expect(wordStreak(p, '7')).toBe(0);
    expect(p.misses).toEqual({ '7': 1 });
    expect(isMastered(answer(p, '7', true, true), '7')).toBe(false);
  });

  it('dobra odpowiedź liczy się do dzisiejszej aktywności, zła nie', () => {
    const p = answer(emptyProgress, '7', true, false, true);
    expect(p.activity).toEqual({ [DAY]: 2 });
  });

  it('zaliczone słowo zostaje zaliczone także po błędzie', () => {
    const p = answer(emptyProgress, '7', true, true, true, false);
    expect(isMastered(p, '7')).toBe(true);
    expect(p.misses).toEqual({ '7': 1 });
  });

  it('zaliczenie usuwa słowo z kolejki', () => {
    const queued = enqueueWord(enqueueWord(emptyProgress, '7'), '8');
    expect(answer(queued, '7', true, true, true).queued).toEqual(['8']);
  });

  it('nie zmienia przekazanego obiektu', () => {
    const before = answer(emptyProgress, '7', true);
    const snapshot = JSON.stringify(before);
    answer(before, '7', true, false);
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe('recordPractice i masteredOn', () => {
  it('liczy dobre odpowiedzi z innych trybów i zaliczenia danego dnia', () => {
    let p = recordPractice(recordPractice(emptyProgress, true, XP_REWARD.type, DAY), false, XP_REWARD.type, DAY);
    expect(p.activity).toEqual({ [DAY]: 1 });
    expect(p.xp).toEqual({ [DAY]: XP_REWARD.type });
    p = answer(answer(p, '1', true, true, true), '2', true, true, true);
    expect(masteredOn(p, DAY)).toBe(2);
    expect(p.xp).toEqual({ [DAY]: XP_REWARD.type + 6 * XP_REWARD.quiz });
    expect(masteredOn(p, '2026-10-18')).toBe(0);
  });
});

describe('enqueueWord', () => {
  it('nie dubluje słów i pomija zaliczone', () => {
    const mastered = answer(emptyProgress, '1', true, true, true);
    const p = enqueueWord(enqueueWord(enqueueWord(mastered, '2'), '2'), '1');
    expect(p.queued).toEqual(['2']);
  });
});

describe('mergeProgress', () => {
  const a: WordProgress = {
    streaks: { '1': 2, '2': 1 },
    mastered: { '3': '2026-10-05', '4': '2026-10-10' },
    queued: ['5', '3'],
    activity: { '2026-10-19': 4, '2026-10-01': 12 },
    xp: { '2026-10-19': 40, '2026-10-01': 120 },
    misses: { '6': 1 },
  };
  const b: WordProgress = {
    streaks: { '1': 1, '4': 2 },
    mastered: { '3': '2026-10-01', '2': '2026-10-12' },
    queued: ['5', '7'],
    activity: { '2026-10-19': 7 },
    xp: { '2026-10-19': 85 },
    misses: { '6': 3, '8': 1 },
  };

  it('sumuje zaliczone słowa z wcześniejszą datą', () => {
    expect(mergeProgress(a, b).mastered).toEqual({ '3': '2026-10-01', '4': '2026-10-10', '2': '2026-10-12' });
  });

  it('liczniki biorą wyższą wartość, a słowa zaliczone gdziekolwiek tracą licznik', () => {
    const merged = mergeProgress(a, b);
    expect(merged.streaks).toEqual({ '1': 2 });
    expect(merged.activity).toEqual({ '2026-10-19': 7, '2026-10-01': 12 });
    expect(merged.xp).toEqual({ '2026-10-19': 85, '2026-10-01': 120 });
    expect(merged.misses).toEqual({ '6': 3, '8': 1 });
  });

  it('łączy kolejki bez powtórzeń i bez zaliczonych', () => {
    expect(mergeProgress(a, b).queued).toEqual(['5', '7']);
  });

  it('jest przemienny i idempotentny', () => {
    const ab = mergeProgress(a, b);
    expect(mergeProgress(b, a).mastered).toEqual(ab.mastered);
    expect(mergeProgress(ab, ab)).toEqual(ab);
    expect(mergeProgress(ab, emptyProgress)).toEqual(ab);
  });
});

describe('pickNextWord', () => {
  const words = Array.from({ length: 20 }, (_, i) => word(String(i + 1), `w${i + 1}`, `s${i + 1}`));
  const find = (id: string) => words.find((w) => w.id === id);

  it('losuje tylko z pierwszych 5 niezaliczonych słów', () => {
    const p = answer(answer(emptyProgress, '1', true, true, true), '3', true, true, true);
    const allowed = new Set(['2', '4', '5', '6', '7']);
    for (let i = 0; i < 200; i++) expect(allowed.has(pickNextWord(words, p).id)).toBe(true);
  });

  it('słowa z kolejki idą przed resztą listy', () => {
    let p = emptyProgress;
    for (const id of ['20', '19', '18', '17', '16']) p = enqueueWord(p, id);
    const allowed = new Set(['16', '17', '18', '19', '20']);
    for (let i = 0; i < 200; i++) expect(allowed.has(pickNextWord(words, p, undefined, find).id)).toBe(true);
  });

  it('nie powtarza poprzedniego słowa, gdy jest z czego wybierać', () => {
    for (let i = 0; i < 200; i++) expect(pickNextWord(words, emptyProgress, '1').id).not.toBe('1');
  });

  it('pomija z kolejki id, których nie ma w słowniku', () => {
    const p = enqueueWord(emptyProgress, '999');
    for (let i = 0; i < 50; i++) expect(pickNextWord(words, p, undefined, find).id).not.toBe('999');
  });

  it('gdy wszystko zaliczone, losuje powtórki z całej listy', () => {
    const all = words.reduce((p, w) => answer(p, w.id, true, true, true), emptyProgress);
    expect(words).toContain(pickNextWord(words, all));
  });

  it('rzuca dla pustej listy', () => {
    expect(() => pickNextWord([], emptyProgress)).toThrow();
  });
});

describe('todayKey', () => {
  it('formatuje datę lokalną jako RRRR-MM-DD', () => {
    expect(todayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
