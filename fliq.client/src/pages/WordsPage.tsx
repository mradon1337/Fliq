import { useDeferredValue, useId } from 'react';
import { useSearchParams } from 'react-router';
import { SeoMeta } from '@/components/SeoMeta';
import { WordList } from '@/components/WordList';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { formatNumber, plural } from '@/lib/format';
import { searchWords } from '@/lib/search';
import { wordsMeta } from '@/lib/seo';
import anim from '@/styles/animations.module.css';
import styles from './WordsPage.module.css';

const RESULT_LIMIT = 50;

export function WordsPage() {
  const words = useWords();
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
      <SeoMeta meta={wordsMeta} />

      <h1 className={cx(styles.title, anim.rise)}>
        Słówka <span className={styles.subtitle}>{formatNumber(words.length)} najczęstszych angielskich słów z tłumaczeniem</span>
      </h1>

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
        <WordList words={results} linkState={{ backTo: `/slowka?q=${encodeURIComponent(query)}`, backLabel: 'Wróć do wyników' }} />
      )}
    </div>
  );
}
