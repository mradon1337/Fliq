import type { PartOfSpeech, Word, WordLevel } from '@/types/models';

/* Słownik 10 000 słów z words.csv. Wtyczka build/compactWordsCsv.ts przy budowaniu sprawdza plik i zostawia tylko
   „rank,level,en,pos,pl_all” (id = rank, główne tłumaczenie = pierwsze z pl_all).
   Plik ładuje się leniwie jako osobny chunk, żeby nie powiększać głównego bundla. */

const partsOfSpeech: ReadonlySet<string> = new Set<PartOfSpeech>(['noun', 'verb', 'adj', 'adv']);

function isLevel(value: number): value is WordLevel {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

function isPartOfSpeech(value: string): value is PartOfSpeech {
  return partsOfSpeech.has(value);
}

export function parseWords(compact: string): Word[] {
  return compact.split('\n').map((line, i) => {
    const fields = line.split(',');
    const [rank, level, en, pos, plAll] = fields;
    const levelNumber = Number(level);
    const translations = plAll?.split('|') ?? [];
    const pl = translations[0];
    if (fields.length !== 5 || !rank || !en || !pl || !isLevel(levelNumber) || pos === undefined || !isPartOfSpeech(pos)) {
      throw new Error(`words.csv: niepoprawne hasło nr ${i + 1}: „${line}”.`);
    }
    return { id: rank, rank: Number(rank), level: levelNumber, en, pos, pl, plAll: translations };
  });
}

let wordsPromise: Promise<readonly Word[]> | undefined;

/** Wczytuje słownik raz i zwraca tę samą obietnicę przy kolejnych wywołaniach (pod `use()` w React). */
export function loadWords(): Promise<readonly Word[]> {
  if (!wordsPromise) {
    const promise = import('./words.csv?compact')
      .then((module) => parseWords(module.default))
      .catch((error: unknown) => {
        // Pozwól spróbować ponownie, np. po chwilowym braku sieci
        wordsPromise = undefined;
        throw error;
      });
    // `use()` w React od razu bierze wynik obietnicy ze statusem „fulfilled” — inaczej zawiesza się na jedną klatkę
    // i po wczytaniu słownika miga „Ładuję słówka…”
    promise.then(
      (words) => Object.assign(promise, { status: 'fulfilled', value: words }),
      () => {},
    );
    wordsPromise = promise;
  }
  return wordsPromise;
}
