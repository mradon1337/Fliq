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

  it('znajduje słowa z tej samej rodziny', () => {
    // bedroom = bed + room: złożenie, gdy oba człony są w słowniku
    expect(relatedWords(room, [...words, word('110', 'bed', 'łóżko')]).map((w) => w.en)).toEqual(['bedroom']);
    expect(relatedWords(room, words).map((w) => w.en)).toEqual([]);
    const family = [
      word('201', 'happy', 'szczęśliwy', 'adj'),
      word('202', 'happiness', 'szczęście'),
      word('203', 'unhappy', 'nieszczęśliwy', 'adj'),
      word('204', 'happen', 'zdarzyć się', 'verb'),
      word('205', 'recent', 'niedawny', 'adj'),
      word('206', 'recently', 'niedawno', 'adv'),
      word('207', 'cent', 'cent'),
      word('208', 'car', 'samochód'),
      word('209', 'card', 'karta'),
      word('210', 'pet', 'zwierzę domowe'),
      word('211', 'carpet', 'dywan'),
      word('212', 'travel', 'podróżować', 'verb'),
      word('213', 'traveller', 'podróżnik'),
    ];
    const related = (en: string) => relatedWords(family.find((w) => w.en === en)!, family).map((w) => w.en);
    expect(related('happy')).toEqual(['happiness', 'unhappy']);
    expect(related('recently')).toEqual(['recent']);
    expect(related('car')).toEqual([]);
    expect(related('travel')).toEqual(['traveller']);
  });

  it('słowo z kilkoma wspólnymi tłumaczeniami jest tylko w pierwszej grupie', () => {
    const make = word('301', 'make', 'robić|zrobić', 'verb');
    const doWord = word('302', 'do', 'robić|zrobić', 'verb');
    expect(translationGroups(make, [make, doWord]).map((g) => [g.pl, g.words.map((w) => w.en)])).toEqual([['robić', ['do']]]);
  });
});
