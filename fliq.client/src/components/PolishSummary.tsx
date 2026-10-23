import { Fragment } from 'react';
import type { Word } from '@/types/models';

/** „room, peace albo chamber” z wyróżnionymi słowami. */
function Alternatives({ words }: { words: readonly Word[] }) {
  return words.map((word, i) => (
    <Fragment key={word.id}>
      {i > 0 && (i === words.length - 1 ? ' albo ' : ', ')}
      <b lang="en">{word.en}</b>
    </Fragment>
  ));
}

/**
 * Zdanie na stronie „pokój po angielsku” (aplikacja i statyczny HTML): „to najczęściej room, a w innych znaczeniach
 * chamber”. `main` — słowa, dla których to tłumaczenie główne, `others` — pozostałe.
 */
export function PolishSummary({ pl, main, others }: { pl: string; main: readonly Word[]; others: readonly Word[] }) {
  return (
    <>
      „{pl}” po angielsku to {main.length === 1 && others.length > 0 && 'najczęściej '}
      <Alternatives words={main.length > 0 ? main : others} />
      {main.length > 0 && others.length > 0 && (
        <>
          , a w innych znaczeniach <Alternatives words={others} />
        </>
      )}
      .
    </>
  );
}
