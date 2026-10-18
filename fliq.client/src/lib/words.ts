import { normalizeAnswer } from '@/lib/normalize';
import { randomInt } from '@/lib/random';
import type { CefrLevel, Direction, FlashcardData, Lang, PartOfSpeech, QuizQuestion, TypeTask, Word, WordLevel } from '@/types/models';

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

/** Słowa funkcyjne tłumaczą się niejednoznacznie („to” → do/na/…) i są zbyt podstawowe, żeby je ćwiczyć. */
const functionWordPos: ReadonlySet<PartOfSpeech> = new Set<PartOfSpeech>(['prep', 'conj', 'pron', 'intj', 'num']);

/** Tyle najczęstszych słów pomijamy w nauce — „be”, „have”, „not”, „do” zna każdy. */
const SKIP_MOST_FREQUENT = 100;

const learnableCache = new WeakMap<readonly Word[], readonly Word[]>();

/**
 * Słowa, których się uczy: bez słów funkcyjnych i bez samej czołówki listy częstości.
 * Pełny słownik zostaje do dobierania błędnych odpowiedzi i tłumaczeń PL → EN.
 */
export function learnableWords(words: readonly Word[]): readonly Word[] {
  let learnable = learnableCache.get(words);
  if (!learnable) {
    learnable = words.filter((word) => word.rank > SKIP_MOST_FREQUENT && !functionWordPos.has(word.pos));
    learnableCache.set(words, learnable);
  }
  return learnable;
}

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
  /** Znormalizowane polskie tłumaczenie → wszystkie hasła, które je mają. */
  byPl: Map<string, Word[]>;
  byId: Map<string, Word>;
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
    index = { byPos: new Map(), byPosLevel: new Map(), byPl: new Map(), byId: new Map() };
    for (const word of words) {
      index.byId.set(word.id, word);
      addTo(index.byPos, word.pos, word);
      addTo(index.byPosLevel, `${word.pos}:${word.level}`, word);
      for (const pl of new Set(word.plAll.map(normalizeAnswer))) addTo(index.byPl, pl, word);
    }
    indexes.set(words, index);
  }
  return index;
}

/** Angielskie słowa, które tłumaczą się na główne tłumaczenie hasła (np. „pokój” → peace, room). */
function englishFor(word: Word, words: readonly Word[]): string[] {
  const matches = indexOf(words).byPl.get(normalizeAnswer(word.pl)) ?? [];
  // Samo hasło zawsze na początku, potem pozostałe
  return Array.from(new Set([word.en, ...matches.map((match) => match.en)]));
}

export function findWord(words: readonly Word[], id: string): Word | undefined {
  return indexOf(words).byId.get(id);
}

const byRank = (a: Word, b: Word) => a.rank - b.rank;

export interface TranslationGroup {
  pl: string;
  words: Word[];
}

/**
 * Inne hasła z tym samym tłumaczeniem, osobno dla każdego znaczenia — „pokój” → peace, „miejsce” → place, site.
 * Grupy zamiast jednej listy, bo wspólne tłumaczenie nie znaczy, że słowa są synonimami (room ≠ peace).
 */
export function translationGroups(word: Word, words: readonly Word[], perGroup = 8): TranslationGroup[] {
  const { byPl } = indexOf(words);
  return word.plAll
    .map((pl) => ({
      pl,
      words: (byPl.get(normalizeAnswer(pl)) ?? []).filter((other) => other.id !== word.id).sort(byRank).slice(0, perGroup),
    }))
    .filter((group) => group.words.length > 0);
}

/** Słowa o podobnej pisowni po angielsku: room → bedroom, roommate; traveller → travel. */
export function relatedWords(word: Word, words: readonly Word[], exclude: readonly Word[] = [], limit = 12): Word[] {
  const en = word.en.toLowerCase();
  if (en.length < 3) return [];
  const skip = new Set([word.id, ...exclude.map((w) => w.id)]);
  return words
    .filter((other) => {
      if (skip.has(other.id)) return false;
      const otherEn = other.en.toLowerCase();
      return otherEn.includes(en) || (otherEn.length >= 4 && en.includes(otherEn));
    })
    .sort(byRank)
    .slice(0, limit);
}

const isEnToPl = (direction: Direction) => direction === 'en-pl';

/**
 * Dobiera błędne odpowiedzi: najpierw ta sama część mowy i poziom, potem ta sama część mowy, potem cokolwiek.
 * Odrzuca słowa, których tłumaczenia pokrywają się z poprawną odpowiedzią — inaczej pytanie miałoby dwie dobre opcje.
 */
function pickDistractors(word: Word, words: readonly Word[], direction: Direction, count: number): string[] {
  const { byPos, byPosLevel } = indexOf(words);
  const correctMain = normalizeAnswer(word.pl);
  const correct = new Set((isEnToPl(direction) ? word.plAll : englishFor(word, words)).map(normalizeAnswer));
  const chosen = new Set<string>();
  const result: string[] = [];

  const pools = [byPosLevel.get(`${word.pos}:${word.level}`) ?? [], byPos.get(word.pos) ?? [], words];
  for (const pool of pools) {
    for (let attempt = 0; attempt < 60 && result.length < count && pool.length > 0; attempt++) {
      const candidate = pool[randomInt(pool.length)];
      if (!candidate || candidate.id === word.id) continue;
      const option = isEnToPl(direction) ? candidate.pl : candidate.en;
      const label = normalizeAnswer(option);
      if (correct.has(label) || chosen.has(label)) continue;
      if (candidate.plAll.some((pl) => normalizeAnswer(pl) === correctMain)) continue;
      chosen.add(label);
      result.push(option);
    }
  }
  return result;
}

function languages(direction: Direction): { lang: Lang; answerLang: Lang } {
  return isEnToPl(direction) ? { lang: 'en', answerLang: 'pl' } : { lang: 'pl', answerLang: 'en' };
}

export function buildQuizQuestion(word: Word, words: readonly Word[], direction: Direction, optionCount = 4): QuizQuestion {
  const distractors = pickDistractors(word, words, direction, optionCount - 1);
  const correctIndex = randomInt(distractors.length + 1);
  const options = [...distractors];
  options.splice(correctIndex, 0, isEnToPl(direction) ? word.pl : word.en);
  return {
    id: word.id,
    word: isEnToPl(direction) ? word.en : word.pl,
    ...languages(direction),
    level: cefrLevel(word),
    options,
    correctIndex,
  };
}

export function buildTypeTask(word: Word, words: readonly Word[], direction: Direction): TypeTask {
  return {
    id: word.id,
    word: isEnToPl(direction) ? word.en : word.pl,
    ...languages(direction),
    partOfSpeech: partOfSpeechLabel(word),
    level: cefrLevel(word),
    answer: isEnToPl(direction) ? word.pl : word.en,
    accepted: isEnToPl(direction) ? word.plAll : englishFor(word, words),
  };
}

export function buildFlashcard(word: Word, words: readonly Word[], direction: Direction): FlashcardData {
  const translations = isEnToPl(direction) ? word.plAll : englishFor(word, words);
  const { lang, answerLang } = languages(direction);
  return {
    id: word.id,
    word: isEnToPl(direction) ? word.en : word.pl,
    lang,
    translationLang: answerLang,
    translation: translations[0] ?? '',
    otherMeanings: translations.slice(1),
  };
}

export function randomWord(words: readonly Word[]): Word {
  const word = words[randomInt(words.length)];
  if (!word) {
    throw new Error('randomWord: słownik jest pusty.');
  }
  return word;
}
