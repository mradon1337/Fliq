import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { isMastered } from '@/lib/mastery';
import type { WordLinkState } from '@/lib/wordLink';
import { cefrLevel, partOfSpeechLabel, wordPath } from '@/lib/words';
import { useWordProgress } from '@/progress/useWordProgress';
import type { Word } from '@/types/models';
import styles from './WordList.module.css';

interface WordListProps {
  words: readonly Word[];
  linkState?: WordLinkState;
  /** Dodatkowa informacja po prawej, np. liczba pomyłek. */
  extra?: (word: Word) => ReactNode;
}

/** Lista haseł: słowo, tłumaczenia, poziom, część mowy i znaczek „zaliczone”; każde prowadzi do strony słowa. */
export function WordList({ words, linkState, extra }: WordListProps) {
  const { progress } = useWordProgress();

  return (
    <ul className={styles.list}>
      {words.map((word) => {
        const others = word.plAll.slice(1);
        return (
          <li key={word.id}>
            <Link to={wordPath(word)} state={linkState} className={styles.row}>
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
                {extra?.(word)}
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
  );
}
