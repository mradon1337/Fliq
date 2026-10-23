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
};

/** Tyle najczęstszych słów idzie na koniec nauki — „be”, „have”, „not”, „do” zna każdy, więc nie zaczynamy od nich. */
const BASICS_LAST = 100;

const learnableCache = new WeakMap<readonly Word[], readonly Word[]>();

/**
 * Wszystkie słowa w kolejności nauki: wg listy częstości, ale z samą czołówką na końcu.
 * Słów funkcyjnych (spójniki, przyimki…) słownik już nie ma — zastąpiły je hasła 10001+.
 */
export function learnableWords(words: readonly Word[]): readonly Word[] {
  let learnable = learnableCache.get(words);
  if (!learnable) {
    learnable = [...words.filter((word) => word.rank > BASICS_LAST), ...words.filter((word) => word.rank <= BASICS_LAST)];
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
  bySlug: Map<string, Word>;
  /** Hasła od najczęstszego i miejsce każdego na tej liście (sąsiednie słowa). */
  ranked: Word[];
  position: Map<string, number>;
  /** Angielskie hasła małymi literami (słowa złożone: room → roommate). */
  english: Set<string>;
  /** Polskie słowo (adres strony „po angielsku”) → hasła z tym tłumaczeniem; tworzone dopiero przy pierwszym użyciu. */
  polish?: Map<string, PolishEntry>;
  /** Polskie słowo bez polskich znaków → właściwy adres (tylko gdy jednoznaczny: nie „moc”, bo też „móc”). */
  polishAscii?: Map<string, string>;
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
    const ranked = [...words].sort((a, b) => a.rank - b.rank);
    index = {
      byPos: new Map(),
      byPosLevel: new Map(),
      byPl: new Map(),
      byId: new Map(),
      bySlug: new Map(),
      ranked,
      position: new Map(ranked.map((word, i) => [word.id, i])),
      english: new Set(words.map((word) => word.en.toLowerCase())),
    };
    for (const word of words) {
      index.byId.set(word.id, word);
      index.bySlug.set(wordSlug(word), word);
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

/**
 * Część adresu strony słowa: samo słowo małymi literami (/slowka/good). Pisownia haseł jest unikalna (test),
 * a numer z listy częstości w adresie nic nie mówi ani ludziom, ani wyszukiwarkom. Stare adresy z numerem
 * przekierowuje serwer (SpaRoutes) i WordPage.
 */
export function wordSlug(word: Word): string {
  return word.en.toLowerCase();
}

export function wordPath(word: Word): string {
  return `/slowka/${wordSlug(word)}`;
}

export function findWordBySlug(words: readonly Word[], slug: string): Word | undefined {
  return indexOf(words).bySlug.get(slug.toLowerCase());
}

const byRank = (a: Word, b: Word) => a.rank - b.rank;

export interface PolishEntry {
  /** Polskie słowo jak w słowniku, np. „pokój”. */
  pl: string;
  slug: string;
  /** Angielskie hasła z tym tłumaczeniem: najpierw te, dla których to tłumaczenie główne, dalej wg częstości. */
  words: Word[];
}

/**
 * Część adresu strony „pokój po angielsku”: słowo małymi literami, z polskimi znakami (/po-angielsku/pokój) —
 * bez nich zlałyby się różne słowa (moc i móc, los i łoś). Adres bez polskich znaków przekierowuje na właściwy.
 */
export function polishSlug(pl: string): string {
  return pl.trim().toLowerCase().replace(/\s+/g, '-');
}

export function polishPath(pl: string): string {
  return `/po-angielsku/${polishSlug(pl)}`;
}

function polishIndex(words: readonly Word[]): { polish: Map<string, PolishEntry>; polishAscii: Map<string, string> } {
  const index = indexOf(words);
  if (!index.polish || !index.polishAscii) {
    const polish = new Map<string, PolishEntry>();
    for (const word of words) {
      for (const slug of new Set(word.plAll.map(polishSlug))) {
        const entry = polish.get(slug);
        if (entry) entry.words.push(word);
        else polish.set(slug, { pl: '', slug, words: [word] });
      }
    }
    const ascii = new Map<string, string | null>();
    for (const entry of polish.values()) {
      const isMain = (word: Word) => polishSlug(word.pl) === entry.slug;
      entry.words.sort((a, b) => Number(isMain(b)) - Number(isMain(a)) || byRank(a, b));
      entry.pl = entry.words[0]!.plAll.find((pl) => polishSlug(pl) === entry.slug)!.trim();
      const plain = normalizeAnswer(entry.slug);
      if (plain !== entry.slug) ascii.set(plain, ascii.has(plain) ? null : entry.slug);
    }
    index.polish = polish;
    index.polishAscii = new Map([...ascii].filter((pair): pair is [string, string] => pair[1] !== null && !polish.has(pair[0])));
  }
  return { polish: index.polish, polishAscii: index.polishAscii };
}

/** Wszystkie polskie słowa ze słownika z angielskimi odpowiednikami. */
export function polishEntries(words: readonly Word[]): PolishEntry[] {
  return [...polishIndex(words).polish.values()];
}

export function findPolish(words: readonly Word[], slug: string): PolishEntry | undefined {
  return polishIndex(words).polish.get(slug.toLowerCase());
}

/** Polskie słowo wpisane bez polskich znaków (/po-angielsku/pokoj) → właściwy adres (pokój), gdy jednoznaczny. */
export function polishSlugWithoutDiacritics(words: readonly Word[], slug: string): string | undefined {
  return polishIndex(words).polishAscii.get(normalizeAnswer(slug));
}

/** Tłumaczenia słowa w adresach serwera: polskie słowa i ich zapis bez polskich znaków. */
export function polishRoutes(words: readonly Word[]): { slugs: string[]; ascii: Record<string, string> } {
  const { polish, polishAscii } = polishIndex(words);
  return { slugs: [...polish.keys()], ascii: Object.fromEntries(polishAscii) };
}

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
  // Słowo z kilkoma wspólnymi tłumaczeniami (robić, zrobić → make) tylko w pierwszej grupie
  const shown = new Set([word.id]);
  return word.plAll
    .map((pl) => {
      const list = (byPl.get(normalizeAnswer(pl)) ?? []).filter((other) => !shown.has(other.id)).sort(byRank).slice(0, perGroup);
      for (const other of list) shown.add(other.id);
      return { pl, words: list };
    })
    .filter((group) => group.words.length > 0);
}

const SUFFIXES = new Set(
  's es ed d ing er ers r est ly ily ness ment ments ful less able ible al ally ion ions tion ation ity ous ive ise ize y ist ism ship hood ance ence ant ent ic ical ward wards en ery age ish or ee'.split(' '),
);
const PREFIXES = new Set('un re dis in im il ir mis over under pre non out up co de anti inter sub super self'.split(' '));

/**
 * Czy dłuższe słowo powstało z krótszego: końcówka (travel → traveller, happy → happiness), przedrostek
 * (happy → unhappy) albo złożenie z innym słowem ze słownika (room → bedroom; na końcu co najmniej 4 litery,
 * bo car + pet to nie rodzina słów).
 * Reguły są proste i czasem coś przepuszczą (cent → center) — ważniejsze, żeby nie łączyć słów przypadkowych.
 */
function derivedFrom(longer: string, shorter: string, isWord: (en: string) => boolean): boolean {
  const last = shorter.at(-1);
  if (longer.startsWith(shorter)) {
    const rest = longer.slice(shorter.length);
    if (rest === 'd' || rest === 'r') return last === 'e'; // use → used, user (ale nie car → card)
    if (SUFFIXES.has(rest) || (rest.length >= 4 && isWord(rest))) return true;
    // Podwojona spółgłoska przed końcówką od samogłoski: stop → stopped, travel → traveller (ale nie car → carry)
    const ending = rest.slice(1);
    if (rest[0] === last && /^[aeiou]/.test(ending) && SUFFIXES.has(ending)) return true;
  }
  if ((last === 'e' || last === 'y') && shorter.length >= 4) {
    const rest = longer.startsWith(shorter.slice(0, -1)) ? longer.slice(shorter.length - 1) : '';
    // e znika przed samogłoską (make → making), y przechodzi w i (happy → happiness; ale nie happy → happen)
    if (last === 'e' && /^[aeiou]/.test(rest) && SUFFIXES.has(rest)) return true;
    if (last === 'y' && rest.startsWith('i') && SUFFIXES.has(rest.slice(1))) return true;
  }
  if (longer.endsWith(shorter)) {
    const head = longer.slice(0, -shorter.length);
    // Przedrostek dopiero przy dłuższych słowach — przy krótkich to zwykle przypadek (cent → decent)
    if ((shorter.length >= 5 && PREFIXES.has(head)) || (head.length >= 3 && isWord(head))) return true;
  }
  return false;
}

/** Słowa z tej samej rodziny: travel → traveller, travelling; happy → happiness, unhappy. */
export function relatedWords(word: Word, words: readonly Word[], exclude: readonly Word[] = [], limit = 12): Word[] {
  const en = word.en.toLowerCase();
  if (en.length < 3) return [];
  const { english } = indexOf(words);
  const isWord = (candidate: string) => english.has(candidate);
  const skip = new Set([word.id, ...exclude.map((w) => w.id)]);
  return words
    .filter((other) => {
      if (skip.has(other.id)) return false;
      const otherEn = other.en.toLowerCase();
      if (otherEn.length > en.length) return derivedFrom(otherEn, en, isWord);
      return otherEn.length >= 3 && otherEn.length < en.length && derivedFrom(en, otherEn, isWord);
    })
    .sort(byRank)
    .slice(0, limit);
}

/** Poprzednie i następne słowo na liście częstości — linki między stronami słów. */
export function neighborWords(word: Word, words: readonly Word[]): { previous?: Word; next?: Word } {
  const { ranked, position } = indexOf(words);
  const i = position.get(word.id);
  if (i === undefined) return {};
  return { previous: ranked[i - 1], next: ranked[i + 1] };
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
