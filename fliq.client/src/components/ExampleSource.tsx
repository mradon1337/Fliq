import type { WordExample } from '@/data/wordDetails';

/**
 * Źródła pod przykładami: Tatoeba (licencja CC BY wymaga podania źródła) i nasze zdania — te mają przy sobie
 * znacznik „Fliq” (FliqMark).
 */
export function ExampleSource({ examples, className }: { examples: readonly WordExample[]; className?: string }) {
  const tatoeba = examples.some((example) => example.source === 'tatoeba');
  const fliq = examples.some((example) => example.source === 'fliq');
  if (!tatoeba) return fliq ? <p className={className}>Przykłady przygotował Fliq.</p> : null;
  return (
    <p className={className}>
      Zdania z{' '}
      <a href="https://tatoeba.org/pl" target="_blank" rel="noreferrer">
        Tatoeba
      </a>{' '}
      (licencja{' '}
      <a href="https://creativecommons.org/licenses/by/2.0/fr/deed.pl" target="_blank" rel="noreferrer">
        CC BY 2.0 FR
      </a>
      ){fliq ? '; oznaczone „Fliq” przygotował Fliq.' : '.'}
    </p>
  );
}

/**
 * Znacznik przy przykładzie przygotowanym przez Fliq — tylko gdy obok (`among`) są zdania z Tatoeby; gdy wszystkie
 * są nasze, wystarczy podpis pod nimi.
 */
export function FliqMark({ example, among, className }: { example: WordExample; among: readonly WordExample[]; className?: string }) {
  const mixed = among.some((other) => other.source === 'tatoeba');
  return example.source === 'fliq' && mixed ? <span className={className}> · Fliq</span> : null;
}
