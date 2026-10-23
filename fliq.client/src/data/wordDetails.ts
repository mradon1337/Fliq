import { fulfilled, trackForUse } from '@/lib/trackPromise';

/*
 * Szczegóły haseł na stronę słowa: wymowa (IPA, amerykańska — z CMUdict) i przykładowe zdania EN–PL z Tatoeby,
 * a dla słów, których Tatoeba nie ma, także nasze (tools/examples). Pliki details/NN.tsv generuje tools/word_details.py,
 * po 250 miejsc listy częstości w pliku (01 = 1–250…), żeby strona słowa pobierała tylko swój kawałek.
 * Linia: id, ipa, potem trójki: zdanie EN, zdanie PL, źródło — „idEN:idPL” z Tatoeby albo „fliq”.
 */

export type WordExample =
  /** Numery zdań w Tatoebie — źródło przykładu (licencja CC BY, podajemy przy przykładach). */
  | { en: string; pl: string; source: 'tatoeba'; tatoebaEn: number; tatoebaPl: number }
  /** Przykład przygotowany przez Fliq. */
  | { en: string; pl: string; source: 'fliq' };

export interface WordDetails {
  /** Np. „/ˈkɪtʃən/”; pusty, gdy CMUdict nie zna słowa. */
  ipa: string;
  examples: readonly WordExample[];
}

export const emptyDetails: WordDetails = { ipa: '', examples: [] };

const files = import.meta.glob<string>('./details/*.tsv', { query: '?raw', import: 'default' });

/** Tyle miejsc listy częstości w jednym pliku (ok. 30 KB po kompresji) — tak samo w tools/word_details.py. */
const FILE_SIZE = 250;

/** Plik z danymi słowa o danym miejscu na liście częstości. */
export function detailsFile(rank: number): string {
  return `./details/${String(Math.floor((rank - 1) / FILE_SIZE) + 1).padStart(2, '0')}.tsv`;
}

export function parseWordDetails(text: string): Map<string, WordDetails> {
  const details = new Map<string, WordDetails>();
  // \r\n po checkoucie na Windows (core.autocrlf) — bez \r na końcu wymowy
  for (const line of text.split(/\r?\n/)) {
    if (line === '') continue;
    const [id, ipa = '', ...rest] = line.split('\t');
    if (!id || rest.length % 3 !== 0) throw new Error(`details: niepoprawna linia „${line}”.`);
    const examples: WordExample[] = [];
    for (let i = 0; i < rest.length; i += 3) {
      const [en = '', pl = '', ids = ''] = rest.slice(i, i + 3);
      if (en && pl && ids === 'fliq') {
        examples.push({ en, pl, source: 'fliq' });
        continue;
      }
      const [tatoebaEn, tatoebaPl] = ids.split(':').map(Number);
      if (!en || !pl || !tatoebaEn || !tatoebaPl) throw new Error(`details: niepoprawny przykład w „${line}”.`);
      examples.push({ en, pl, source: 'tatoeba', tatoebaEn, tatoebaPl });
    }
    details.set(id, { ipa, examples });
  }
  return details;
}

const fileCache = new Map<string, Promise<ReadonlyMap<string, WordDetails>>>();
const wordCache = new Map<string, Promise<WordDetails>>();

function loadFile(file: string): Promise<ReadonlyMap<string, WordDetails>> {
  let promise = fileCache.get(file);
  if (!promise) {
    const load = files[file];
    promise = load
      ? load()
          .then(parseWordDetails)
          .catch((error: unknown) => {
            // Pozwól spróbować ponownie, np. po chwilowym braku sieci
            fileCache.delete(file);
            wordCache.clear();
            throw error;
          })
      : Promise.resolve(new Map());
    fileCache.set(file, promise);
  }
  return promise;
}

/**
 * Szczegóły słowa (id = miejsce na liście częstości) — dla `use()` zawsze ta sama obietnica dla tego samego słowa.
 * Słowo bez danych dostaje puste szczegóły.
 */
export function loadWordDetails(id: string): Promise<WordDetails> {
  let promise = wordCache.get(id);
  if (!promise) {
    const rank = Number(id);
    promise =
      Number.isInteger(rank) && rank > 0
        ? trackForUse(loadFile(detailsFile(rank)).then((details) => details.get(id) ?? emptyDetails))
        : fulfilled(emptyDetails);
    wordCache.set(id, promise);
  }
  return promise;
}

const manyCache = new Map<string, Promise<WordDetails[]>>();

/** Szczegóły kilku słów (strona „pokój po angielsku”), w tej samej kolejności — dla `use()` też zawsze ta sama obietnica. */
export function loadManyDetails(ids: readonly string[]): Promise<WordDetails[]> {
  const key = ids.join(',');
  let promise = manyCache.get(key);
  if (!promise) {
    promise = trackForUse(Promise.all(ids.map(loadWordDetails)));
    promise.catch(() => manyCache.delete(key));
    manyCache.set(key, promise);
  }
  return promise;
}
