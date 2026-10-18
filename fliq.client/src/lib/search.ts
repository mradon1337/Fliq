import { normalizeAnswer } from '@/lib/normalize';
import type { Word } from '@/types/models';

interface SearchEntry {
  word: Word;
  /** Znormalizowane angielskie hasło i wszystkie polskie tłumaczenia. */
  terms: readonly string[];
}

const entriesCache = new WeakMap<readonly Word[], readonly SearchEntry[]>();

function entriesOf(words: readonly Word[]): readonly SearchEntry[] {
  let entries = entriesCache.get(words);
  if (!entries) {
    entries = words.map((word) => ({ word, terms: [word.en, ...word.plAll].map(normalizeAnswer) }));
    entriesCache.set(words, entries);
  }
  return entries;
}

/** 0 = dokładnie, 1 = początek, 2 = początek kolejnego wyrazu („domowe” w „gospodarstwo domowe”), 3 = gdziekolwiek. */
function matchScore(term: string, query: string): number | null {
  if (term === query) return 0;
  if (term.startsWith(query)) return 1;
  const at = term.indexOf(query);
  if (at === -1) return null;
  return /[\s-]/.test(term[at - 1] ?? '') ? 2 : 3;
}

export interface SearchResult {
  words: Word[];
  /** Liczba wszystkich trafień, także tych ponad limit. */
  total: number;
}

/**
 * Szuka po angielsku i po polsku naraz, bez wielkich liter i polskich znaków.
 * Najpierw dokładne trafienia, potem początki słów, na końcu reszta; w każdej grupie — od najczęstszych.
 */
export function searchWords(words: readonly Word[], query: string, limit = 50): SearchResult {
  const q = normalizeAnswer(query);
  if (q === '') return { words: [], total: 0 };

  const matches: Array<{ word: Word; score: number }> = [];
  for (const { word, terms } of entriesOf(words)) {
    let best: number | null = null;
    for (const term of terms) {
      const score = matchScore(term, q);
      if (score !== null && (best === null || score < best)) best = score;
      if (best === 0) break;
    }
    if (best !== null) matches.push({ word, score: best });
  }

  matches.sort((a, b) => a.score - b.score || a.word.rank - b.word.rank);
  return { words: matches.slice(0, limit).map((m) => m.word), total: matches.length };
}
