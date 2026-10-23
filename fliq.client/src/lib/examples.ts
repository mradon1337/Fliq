import type { WordExample } from '@/data/wordDetails';
import { normalizeAnswer } from '@/lib/normalize';
import type { PartOfSpeech } from '@/types/models';

/**
 * Przykład, w którym polskie zdanie ma dane polskie słowo (w dowolnej odmianie: pokój → pokoju, pokoje) — na stronie
 * „pokój po angielsku” pokazuje, że room i peace to różne znaczenia. Odmianę łapie z grubsza: po początku słowa
 * bez końcówki. Bez takiego zdania — pierwszy przykład.
 */
export function exampleWith(examples: readonly WordExample[], pl: string): WordExample | undefined {
  const first = normalizeAnswer(pl).split(/\s+/)[0] ?? '';
  const stem = first.slice(0, Math.max(3, first.length - (first.length >= 7 ? 2 : 1)));
  const pattern = new RegExp(`(^|[^a-z])${stem.replace(/[^a-z]/g, '')}`);
  return examples.find((example) => pattern.test(normalizeAnswer(example.pl))) ?? examples[0];
}

/** Hasło i regularne odmiany (runs, walked, studying…) — jak przy doborze przykładów w tools/word_details.py. */
export function wordForms(word: string, pos: PartOfSpeech): Set<string> {
  const w = word.toLowerCase();
  const forms = new Set([w]);
  if (pos === 'verb' || pos === 'noun') {
    forms.add(`${w}s`).add(`${w}es`);
    if (w.endsWith('y')) forms.add(`${w.slice(0, -1)}ies`);
  }
  if (pos === 'verb') {
    forms.add(`${w}ed`).add(`${w}d`).add(`${w}ing`);
    if (w.endsWith('e')) forms.add(`${w.slice(0, -1)}ing`);
    if (w.endsWith('y')) forms.add(`${w.slice(0, -1)}ied`);
    const [a, b, c] = [w.at(-3), w.at(-2), w.at(-1)];
    if (a && b && c && !'aeiouwxy'.includes(c) && 'aeiou'.includes(b) && !'aeiou'.includes(a)) {
      forms.add(`${w}${c}ed`).add(`${w}${c}ing`);
    }
  }
  return forms;
}

export interface SentencePart {
  text: string;
  /** Czy to ćwiczone słowo (do wyróżnienia). */
  match: boolean;
}

/** Dzieli zdanie na kawałki z wyróżnionym słowem i jego odmianami. Formy nieregularnej (ran) nie wyróżnia. */
export function highlightWord(sentence: string, word: string, pos: PartOfSpeech): SentencePart[] {
  const forms = wordForms(word, pos);
  const parts: SentencePart[] = [];
  let last = 0;
  for (const found of sentence.matchAll(/[A-Za-z]+(?:'[A-Za-z]+)?/g)) {
    if (!forms.has(found[0].toLowerCase())) continue;
    if (found.index > last) parts.push({ text: sentence.slice(last, found.index), match: false });
    parts.push({ text: found[0], match: true });
    last = found.index + found[0].length;
  }
  if (last < sentence.length) parts.push({ text: sentence.slice(last), match: false });
  return parts;
}
