import { normalizeAnswer } from '@/lib/normalize';
import { randomInt } from '@/lib/random';
import type { CefrLevel, FlashcardData, PartOfSpeech, QuizQuestion, TypeTask, Word, WordLevel } from '@/types/models';

/** Przybliżone poziomy CEFR dla pasm częstości słownika. */
const cefrByLevel: Record<WordLevel, CefrLevel> = { 1: 'A2', 2: 'B1', 3: 'B2', 4: 'C1' };

const posLabels: Record<PartOfSpeech, string> = {
  noun: 'rzeczownik',
  verb: 'czasownik',
  adj: 'przymiotnik',
  adv: 'przysłówek',
  prep: 'przyimek',
  pron: 'zaimek',
  conj: 'spójnik',
  num: 'liczebnik',
  intj: 'wykrzyknik',
};

export function cefrLevel(word: Word): CefrLevel {
  return cefrByLevel[word.level];
}

export function partOfSpeechLabel(word: Word): string {
  return posLabels[word.pos];
}

/** Czy odpowiedź pasuje do któregokolwiek z poprawnych tłumaczeń. */
export function isAcceptedAnswer(value: string, accepted: readonly string[]): boolean {
  const normalized = normalizeAnswer(value);
  return normalized !== '' && accepted.some((answer) => normalizeAnswer(answer) === normalized);
}

interface WordIndex {
  byPos: Map<string, Word[]>;
  byPosLevel: Map<string, Word[]>;
}

const indexes = new WeakMap<readonly Word[], WordIndex>();

function addTo(map: Map<string, Word[]>, key: string, word: Word) {
  const list = map.get(key);
  if (list) list.push(word);
  else map.set(key, [word]);
}

function indexOf(words: readonly Word[]): WordIndex {
  let index = indexes.get(words);
  if (!index) {
    index = { byPos: new Map(), byPosLevel: new Map() };
    for (const word of words) {
      addTo(index.byPos, word.pos, word);
      addTo(index.byPosLevel, `${word.pos}:${word.level}`, word);
    }
    indexes.set(words, index);
  }
  return index;
}

/**
 * Dobiera błędne odpowiedzi: najpierw ta sama część mowy i poziom, potem ta sama część mowy, potem cokolwiek.
 * Odrzuca słowa, których tłumaczenia pokrywają się z poprawną odpowiedzią — inaczej pytanie miałoby dwie dobre opcje.
 */
function pickDistractors(word: Word, words: readonly Word[], count: number): string[] {
  const { byPos, byPosLevel } = indexOf(words);
  const correct = new Set(word.plAll.map(normalizeAnswer));
  const correctMain = normalizeAnswer(word.pl);
  const chosen = new Set<string>();
  const result: string[] = [];

  const pools = [byPosLevel.get(`${word.pos}:${word.level}`) ?? [], byPos.get(word.pos) ?? [], words];
  for (const pool of pools) {
    for (let attempt = 0; attempt < 60 && result.length < count && pool.length > 0; attempt++) {
      const candidate = pool[randomInt(pool.length)];
      if (!candidate || candidate.id === word.id) continue;
      const label = normalizeAnswer(candidate.pl);
      if (correct.has(label) || chosen.has(label)) continue;
      if (candidate.plAll.some((pl) => normalizeAnswer(pl) === correctMain)) continue;
      chosen.add(label);
      result.push(candidate.pl);
    }
  }
  return result;
}

export function buildQuizQuestion(word: Word, words: readonly Word[], optionCount = 4): QuizQuestion {
  const distractors = pickDistractors(word, words, optionCount - 1);
  const correctIndex = randomInt(distractors.length + 1);
  const options = [...distractors];
  options.splice(correctIndex, 0, word.pl);
  return { id: word.id, word: word.en, level: cefrLevel(word), options, correctIndex };
}

export function buildTypeTask(word: Word): TypeTask {
  return {
    id: word.id,
    word: word.en,
    partOfSpeech: partOfSpeechLabel(word),
    level: cefrLevel(word),
    answer: word.pl,
    accepted: word.plAll,
  };
}

export function buildFlashcard(word: Word): FlashcardData {
  return {
    id: word.id,
    word: word.en,
    translation: word.pl,
    otherMeanings: word.plAll.slice(1),
  };
}

export function randomWord(words: readonly Word[]): Word {
  const word = words[randomInt(words.length)];
  if (!word) {
    throw new Error('randomWord: słownik jest pusty.');
  }
  return word;
}
