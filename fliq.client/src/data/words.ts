import type { PartOfSpeech, Word, WordLevel } from '@/types/models';

/* Słownik 10 000 słów z words.csv (kolumny: id,rank,level,en,pos,pl_main,pl_all).
   Plik ładuje się leniwie jako osobny chunk, żeby nie powiększać głównego bundla. */

const partsOfSpeech: ReadonlySet<string> = new Set<PartOfSpeech>(['noun', 'verb', 'adj', 'adv', 'prep', 'pron', 'conj', 'num', 'intj']);

function isLevel(value: number): value is WordLevel {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

function isPartOfSpeech(value: string): value is PartOfSpeech {
  return partsOfSpeech.has(value);
}

export function parseWordsCsv(csv: string): Word[] {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim() !== '');
  // Pierwsza linia to nagłówek
  return lines.slice(1).map((line, i) => {
    const fields = line.split(',');
    const [id, rank, level, en, pos, pl, plAll] = fields;
    const levelNumber = Number(level);
    if (
      fields.length !== 7 ||
      !id ||
      !en ||
      !pl ||
      !plAll ||
      !isLevel(levelNumber) ||
      pos === undefined ||
      !isPartOfSpeech(pos)
    ) {
      throw new Error(`words.csv: niepoprawny wiersz ${i + 2}: „${line}”.`);
    }
    return {
      id,
      rank: Number(rank),
      level: levelNumber,
      en,
      pos,
      pl,
      plAll: plAll.split('|'),
    };
  });
}

let wordsPromise: Promise<readonly Word[]> | undefined;

/** Wczytuje słownik raz i zwraca tę samą obietnicę przy kolejnych wywołaniach (pod `use()` w React). */
export function loadWords(): Promise<readonly Word[]> {
  wordsPromise ??= import('./words.csv?raw')
    .then((module) => parseWordsCsv(module.default))
    .catch((error: unknown) => {
      // Pozwól spróbować ponownie, np. po chwilowym braku sieci
      wordsPromise = undefined;
      throw error;
    });
  return wordsPromise;
}
