import { use } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { PolishSummary } from '@/components/PolishSummary';
import { SeoMeta } from '@/components/SeoMeta';
import { SpeakButton } from '@/components/SpeakButton';
import { Card } from '@/components/ui';
import { loadManyDetails } from '@/data/wordDetails';
import { useWords } from '@/hooks/useWords';
import { exampleWith, highlightWord } from '@/lib/examples';
import { fitText } from '@/lib/fitText';
import { formatNumber } from '@/lib/format';
import { isIndexedPolish, POLISH_WORDS_SHOWN, polishMeta } from '@/lib/seo';
import { cefrLevel, findPolish, partOfSpeechLabel, polishPath, polishSlug, polishSlugWithoutDiacritics, wordPath } from '@/lib/words';
import styles from './WordPage.module.css';

/** Strona „pokój po angielsku”: angielskie słowa z tym tłumaczeniem, każde z wymową, znaczeniami i przykładem. */
export function PolishPage() {
  const { slug = '' } = useParams();
  const location = useLocation();
  const words = useWords();
  const entry = findPolish(words, slug);
  const shown = entry?.words.slice(0, POLISH_WORDS_SHOWN) ?? [];
  const details = use(loadManyDetails(shown.map((word) => word.id)));
  // Wpisane bez polskich znaków (/po-angielsku/pokoj) → /po-angielsku/pokój
  const withDiacritics = entry ? undefined : polishSlugWithoutDiacritics(words, slug);

  const backLink = (
    <Link to="/slowka" className={styles.back}>
      ← Wszystkie słówka
    </Link>
  );

  if (withDiacritics) return <Navigate to={polishPath(withDiacritics)} state={location.state} replace />;

  if (!entry) {
    return (
      <div className={styles.page}>
        <title>Nie znaleziono · Fliq</title>
        <meta name="robots" content="noindex" />
        {backLink}
        <Card enter="cardIn" className={styles.section}>
          <h1 className={styles.sectionTitle}>Nie znamy tego słowa</h1>
          <p className={styles.muted}>Spróbuj je wyszukać — słownik ma {formatNumber(words.length)} haseł.</p>
        </Card>
      </div>
    );
  }

  const main = shown.filter((word) => polishSlug(word.pl) === entry.slug);
  const hasExamples = details.some((d) => d.examples.length > 0);

  return (
    <div className={styles.page}>
      <SeoMeta meta={polishMeta(entry, details)} />
      {!isIndexedPolish(entry, details) && <meta name="robots" content="noindex" />}
      {backLink}

      <Card key={entry.slug} tone="p3" enter="cardIn" className={styles.hero}>
        <h1 className={styles.polishTitle}>
          <span className={styles.word} style={fitText(entry.pl)} lang="pl">
            {entry.pl}
          </span>
          <span className={styles.label}>po angielsku</span>
        </h1>
        <span className={styles.others}>
          <PolishSummary pl={entry.pl} main={main} others={shown.filter((word) => !main.includes(word))} />
        </span>
      </Card>

      <Card as="section" className={styles.section} aria-labelledby="slowa">
        <h2 id="slowa" className={styles.sectionTitle}>
          {shown.length > 1 ? 'Angielskie słowa — które wybrać?' : 'Angielskie słowo'}
        </h2>
        <ul className={styles.candidates}>
          {shown.map((word, i) => {
            const example = exampleWith(details[i]?.examples ?? [], entry.pl);
            return (
              <li key={word.id} className={styles.candidate}>
                <div className={styles.candidateHead}>
                  <Link to={wordPath(word)} className={styles.candidateWord} lang="en">
                    {word.en}
                  </Link>
                  <SpeakButton text={word.en} className={styles.exampleSpeak} />
                  {details[i]?.ipa && <span className={styles.ipa}>{details[i].ipa}</span>}
                </div>
                <span className={styles.muted}>
                  {partOfSpeechLabel(word)} · {cefrLevel(word)} · znaczenia: <span lang="pl">{word.plAll.join(', ')}</span>
                </span>
                {example && (
                  <span className={styles.example}>
                    <span className={styles.exampleEn} lang="en">
                      {highlightWord(example.en, word.en, word.pos).map((part, j) =>
                        part.match ? <b key={j}>{part.text}</b> : part.text,
                      )}
                    </span>
                    <span className={styles.examplePl} lang="pl">
                      {example.pl}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {hasExamples && (
          <p className={styles.source}>
            Zdania z{' '}
            <a href="https://tatoeba.org/pl" target="_blank" rel="noreferrer">
              Tatoeba
            </a>{' '}
            (licencja{' '}
            <a href="https://creativecommons.org/licenses/by/2.0/fr/deed.pl" target="_blank" rel="noreferrer">
              CC BY 2.0 FR
            </a>
            ).
          </p>
        )}
      </Card>

      <p className={styles.external}>
        Więcej:{' '}
        <a href={`https://www.diki.pl/slownik-angielskiego?q=${encodeURIComponent(entry.pl)}`} target="_blank" rel="noreferrer">
          Diki
        </a>
      </p>
    </div>
  );
}
