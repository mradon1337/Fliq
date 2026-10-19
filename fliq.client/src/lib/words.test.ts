import { describe, expect, it } from 'vitest';
import { normalizeAnswer } from '@/lib/normalize';
import {
  buildFlashcard,
  buildQuizQuestion,
  buildTypeTask,
  isAcceptedAnswer,
  learnableWords,
  relatedWords,
  translationGroups,
} from '@/lib/words';
import { word } from '@/test/fixtures';

const room = word('101', 'room', 'pokój|miejsce');
const peace = word('102', 'peace', 'pokój|spokój');
const place = word('103', 'place', 'miejsce');
const words = [
  word('1', 'be', 'być', 'verb'),
  room,
  peace,
  place,
  word('104', 'bedroom', 'sypialnia'),
  word('105', 'house', 'dom'),
  word('106', 'table', 'stół'),
  word('107', 'chair', 'krzesło'),
  word('108', 'window', 'okno'),
  word('109', 'door', 'drzwi'),
];

describe('learnableWords', () => {
  it('przenosi 100 najczęstszych słów na koniec nauki', () => {
    const order = learnableWords(words).map((w) => w.en);
    expect(order[0]).toBe('room');
    expect(order.at(-1)).toBe('be');
    expect(order).toHaveLength(words.length);
  });
});

describe('normalizeAnswer i isAcceptedAnswer', () => {
  it('ignoruje wielkość liter, spacje i polskie znaki', () => {
    expect(normalizeAnswer('  Źdźbło ŁĄKA ')).toBe('zdzblo laka');
    expect(isAcceptedAnswer('podroz', ['podróż'])).toBe(true);
    expect(isAcceptedAnswer('MIEJSCE', room.plAll)).toBe(true);
    expect(isAcceptedAnswer('', room.plAll)).toBe(false);
    expect(isAcceptedAnswer('dom', room.plAll)).toBe(false);
  });
});

describe('buildQuizQuestion', () => {
  it('ma 4 różne odpowiedzi, w tym jedną poprawną pod correctIndex', () => {
    for (let i = 0; i < 100; i++) {
      const q = buildQuizQuestion(room, words, 'en-pl');
      expect(q.word).toBe('room');
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map(normalizeAnswer)).size).toBe(4);
      expect(q.options[q.correctIndex]).toBe('pokój');
    }
  });

  it('nie podsuwa jako błędnej odpowiedzi słowa o tym samym znaczeniu', () => {
    // peace i place też tłumaczą się na „pokój” / „miejsce”
    for (let i = 0; i < 100; i++) {
      const wrong = buildQuizQuestion(room, words, 'en-pl').options.filter((_, idx, all) => all[idx] !== 'pokój');
      expect(wrong).not.toContain('miejsce');
      const reverse = buildQuizQuestion(room, words, 'pl-en');
      expect(reverse.word).toBe('pokój');
      expect(reverse.options[reverse.correctIndex]).toBe('room');
      expect(reverse.options).not.toContain('peace');
    }
  });
});

describe('buildTypeTask i buildFlashcard', () => {
  it('EN→PL przyjmuje każde polskie tłumaczenie', () => {
    expect(buildTypeTask(room, words, 'en-pl').accepted).toEqual(['pokój', 'miejsce']);
  });

  it('PL→EN przyjmuje każde angielskie słowo o tym znaczeniu', () => {
    const task = buildTypeTask(room, words, 'pl-en');
    expect(task.word).toBe('pokój');
    expect(task.accepted).toEqual(['room', 'peace']);
  });

  it('fiszka pokazuje główne tłumaczenie i pozostałe znaczenia', () => {
    const card = buildFlashcard(room, words, 'en-pl');
    expect(card.translation).toBe('pokój');
    expect(card.otherMeanings).toEqual(['miejsce']);
  });
});

describe('translationGroups i relatedWords', () => {
  it('grupuje inne hasła po wspólnym tłumaczeniu', () => {
    expect(translationGroups(room, words).map((g) => [g.pl, g.words.map((w) => w.en)])).toEqual([
      ['pokój', ['peace']],
      ['miejsce', ['place']],
    ]);
  });

  it('znajduje słowa o podobnej pisowni', () => {
    expect(relatedWords(room, words).map((w) => w.en)).toEqual(['bedroom']);
  });
});
