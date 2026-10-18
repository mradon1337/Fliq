import { useDeferredValue, useId } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useWordProgress } from '@/progress/useWordProgress';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { formatNumber, plural } from '@/lib/format';
import { isMastered } from '@/lib/mastery';
import { searchWords } from '@/lib/search';
import { cefrLevel, partOfSpeechLabel } from '@/lib/words';
import anim from '@/styles/animations.module.css';
import styles from './WordsPage.module.css';

const RESULT_LIMIT = 50;

export function WordsPage() {
  const words = useWords();
  const { progress } = useWordProgress();
  const inputId = useId();

  // Zapytanie w adresie (?q=…), żeby wynik przetrwał odświeżenie i dało się go podlinkować
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const deferredQuery = useDeferredValue(query);
  const { words: results, total } = searchWords(words, deferredQuery, RESULT_LIMIT);

  const setQuery = (value: string) => setParams(value ? { q: value } : {}, { replace: true });

  const summary =
    deferredQuery.trim() === ''
      ? ''
      : total === 0
        ? `Brak wyników dla „${deferredQuery.trim()}”`
        : `${formatNumber(total)} ${plural(total, 'wynik', 'wyniki', 'wyników')}${total > RESULT_LIMIT ? ` · pokazuję ${RESULT_LIMIT} najczęstszych` : ''}`;

  return (
    <div className={styles.page}>
      <title>Słówka · Fliq</title>

      <h1 className={cx(styles.title, anim.rise)}>Słówka</h1>

      <div role="search" className={styles.search}>
        <label htmlFor={inputId} className="sr-only">
          Szukaj słowa po angielsku lub po polsku
        </label>
        <input
          id={inputId}
          type="search"
          className={styles.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="szukaj po angielsku lub po polsku…"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
        />
      </div>

      <p className={styles.summary} aria-live="polite">
        {summary || `Przeszukaj ${formatNumber(words.length)} haseł — np. „journey” albo „podróż”.`}
      </p>

      {results.length > 0 && (
        <ul className={styles.results}>
          {results.map((word) => {
            const others = word.plAll.slice(1);
            return (
              <li key={word.id}>
                <Link to={`/slowka/${word.id}`} state={{ q: query }} className={styles.row}>
                  <span className={styles.main}>
                    <span className={styles.en} lang="en">
                      {word.en}
                    </span>
                    <span className={styles.pl} lang="pl">
                      {word.pl}
                    </span>
                    {others.length > 0 && (
                      <span className={styles.others}>
                        też: <span lang="pl">{others.join(', ')}</span>
                      </span>
                    )}
                  </span>
                  <span className={styles.meta}>
                    {isMastered(progress, word.id) && <span className={styles.mastered}>zaliczone</span>}
                    <span>
                      {cefrLevel(word)} · {partOfSpeechLabel(word)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
