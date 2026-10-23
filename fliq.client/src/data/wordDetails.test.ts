import { describe, expect, it } from 'vitest';
import { detailsFile, loadWordDetails, parseWordDetails } from '@/data/wordDetails';
import { loadWords } from '@/data/words';

describe('szczegóły słów', () => {
  it('czyta wymowę i przykłady z linii pliku', () => {
    const details = parseWordDetails('9\t/hæv/\tWe have time.\tMamy czas.\t10:20\n5\t\n7\t/x/\r\n');
    expect(details.get('9')).toEqual({
      ipa: '/hæv/',
      examples: [{ en: 'We have time.', pl: 'Mamy czas.', source: 'tatoeba', tatoebaEn: 10, tatoebaPl: 20 }],
    });
    // Przykład przygotowany przez Fliq: zamiast numerów zdań „fliq”
    expect(parseWordDetails('9\t\tI have a dog.\tMam psa.\tfliq').get('9')?.examples).toEqual([
      { en: 'I have a dog.', pl: 'Mam psa.', source: 'fliq' },
    ]);
    expect(details.get('5')).toEqual({ ipa: '', examples: [] });
    expect(details.get('7')?.ipa).toBe('/x/');
    expect(() => parseWordDetails('9\t/hæv/\tWe have time.')).toThrow();
  });

  it('plik po 250 miejsc listy częstości', () => {
    expect([1, 250, 251, 10500].map(detailsFile)).toEqual([
      './details/01.tsv',
      './details/01.tsv',
      './details/02.tsv',
      './details/42.tsv',
    ]);
  });

  it('każdy wpis w plikach to słowo ze słownika, we właściwym pliku', async () => {
    const ranks = new Map((await loadWords()).map((word) => [word.id, word.rank]));
    const files = import.meta.glob<string>('./details/*.tsv', { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(files).length).toBeGreaterThan(0);
    for (const [file, text] of Object.entries(files)) {
      for (const [id, entry] of parseWordDetails(text)) {
        expect(ranks.has(id), `${file}: ${id}`).toBe(true);
        expect(detailsFile(ranks.get(id)!), id).toBe(file);
        expect(entry.examples.length).toBeLessThanOrEqual(3);
      }
    }
  });

  it('wczytuje słowo leniwie, zawsze tą samą obietnicą; nieznane id daje puste szczegóły', async () => {
    const have = await loadWordDetails('9');
    expect(have.ipa).toBe('/hæv/');
    expect(have.examples.length).toBeGreaterThan(0);
    expect(loadWordDetails('9')).toBe(loadWordDetails('9'));
    expect(await loadWordDetails('abc')).toEqual({ ipa: '', examples: [] });
  });
});
