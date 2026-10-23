import { describe, expect, it } from 'vitest';
import { exampleWith, highlightWord, wordForms } from '@/lib/examples';

const matches = (sentence: string, word: string, pos: Parameters<typeof wordForms>[1]) =>
  highlightWord(sentence, word, pos)
    .filter((part) => part.match)
    .map((part) => part.text);

describe('przykłady', () => {
  it('wyróżnia słowo i jego regularne odmiany, bez względu na wielkość liter', () => {
    expect(matches('Running is fun. She runs, but she ran yesterday.', 'run', 'verb')).toEqual(['Running', 'runs']);
    expect(matches('Stop! He stopped and kept stopping.', 'stop', 'verb')).toEqual(['Stop', 'stopped', 'stopping']);
    expect(matches('She studied the cities.', 'study', 'verb')).toEqual(['studied']);
    expect(matches('Two cities and a city.', 'city', 'noun')).toEqual(['cities', 'city']);
  });

  it('nie wyróżnia innych słów o tym samym początku', () => {
    expect(matches('Begin to be brave.', 'be', 'verb')).toEqual(['be']);
  });

  it('wybiera przykład z polskim słowem w dowolnej odmianie', () => {
    const example = (pl: string) => ({ en: '', pl, source: 'tatoeba' as const, tatoebaEn: 1, tatoebaPl: 2 });
    const examples = [example('Mamy dużo miejsca.'), example('Wejdź do pokoju.')];
    expect(exampleWith(examples, 'pokój')?.pl).toBe('Wejdź do pokoju.');
    expect(exampleWith(examples, 'spokój')?.pl).toBe('Mamy dużo miejsca.');
    expect(exampleWith([], 'pokój')).toBeUndefined();
  });

  it('składa zdanie z kawałków bez zmian', () => {
    const sentence = 'I have a kitchen, and the kitchen is big.';
    expect(
      highlightWord(sentence, 'kitchen', 'noun')
        .map((part) => part.text)
        .join(''),
    ).toBe(sentence);
  });
});
