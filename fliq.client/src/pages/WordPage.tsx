import { use } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { MasteryDots } from '@/components/MasteryDots';
import { SeoMeta } from '@/components/SeoMeta';
import { SpeakButton } from '@/components/SpeakButton';
import { loadWordDetails } from '@/data/wordDetails';
import { highlightWord } from '@/lib/examples';
import { isIndexedWord, wordMeta } from '@/lib/seo';
import { readWordLinkState } from '@/lib/wordLink';
import { Button, Card } from '@/components/ui';
import { useWordProgress } from '@/progress/useWordProgress';
import { useWords } from '@/hooks/useWords';
import { formatNumber, plural } from '@/lib/format';
import { isMastered, isQueued, MASTERY_TARGET, missCount, wordStreak } from '@/lib/mastery';
import { cx } from '@/lib/cx';
import { decksWith } from '@/lib/decks';
import {
  cefrLevel,
  findWord,
  findWordBySlug,
  neighborWords,
  partOfSpeechLabel,
  polishPath,
  relatedWords,
  translationGroups,
  wordPath,
} from '@/lib/words';
import type { Word } from '@/types/models';
import styles from './WordPage.module.css';
import { fitText } from '@/lib/fitText';

/** „2026-10-19” → „19.10.2026”. */
function formatDay(day: string): string {
  return day.split('-').reverse().join('.');
}

export function WordPage() {
  const { slug = '' } = useParams();
  const location = useLocation();
  // Wyszukiwarka i talie przekazują, dokąd wrócić — zostaje to samo przy przechodzeniu między słowami
  const linkState = readWordLinkState(location.state);
  const words = useWords();
  const { progress, enqueue } = useWordProgress();
  const word = findWordBySlug(words, slug);
  const details = use(loadWordDetails(word?.id ?? ''));
  // Stary adres z numerem z listy częstości (/slowka/40) → /slowka/good
  const byOldId = word ? undefined : findWord(words, slug);

  const backLink = (
    <Link to={linkState?.backTo ?? '/slowka'} className={styles.back}>
      ← {linkState?.backLabel ?? 'Wszystkie słówka'}
    </Link>
  );

  if (byOldId) return <Navigate to={wordPath(byOldId)} state={location.state} replace />;

  if (!word) {
    return (
      <div className={styles.page}>
        <title>Nie znaleziono · Fliq</title>
        <meta name="robots" content="noindex" />
        {backLink}
        <Card enter="cardIn" className={styles.section}>
          <h1 className={styles.sectionTitle}>Nie ma takiego słowa</h1>
          <p className={styles.muted}>Spróbuj je wyszukać — słownik ma {formatNumber(words.length)} haseł.</p>
        </Card>
      </div>
    );
  }

  const others = word.plAll.slice(1);
  const groups = translationGroups(word, words);
  const related = relatedWords(word, words, groups.flatMap((group) => group.words));
  const decks = decksWith(word);
  const { previous, next } = neighborWords(word, words);
  const streak = wordStreak(progress, word.id);
  const masteredDay = progress.mastered[word.id];
  const queued = isQueued(progress, word.id);
  const misses = missCount(progress, word.id);

  const state = masteredDay
    ? `Zaliczone ${formatDay(masteredDay)}`
    : streak > 0
      ? `${streak} z ${MASTERY_TARGET} dobrych odpowiedzi z rzędu`
      : queued
        ? 'Czeka w kolejce quizu'
        : misses > 0
          ? 'Licznik od zera po pomyłce'
          : 'Jeszcze nie ćwiczone';
  const status = misses > 0 ? `${state} · ${misses}× ${plural(misses, 'pomyłka', 'pomyłki', 'pomyłek')}` : state;

  const wordList = (list: readonly Word[]) => (
    <ul className={styles.chips}>
      {list.map((other) => (
        <li key={other.id}>
          <Link to={wordPath(other)} state={linkState} className={styles.chip}>
            <b lang="en">{other.en}</b> <span lang="pl">{other.pl}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.page}>
      <SeoMeta meta={wordMeta(word, details)} />
      {!isIndexedWord(word, details) && <meta name="robots" content="noindex" />}
      {backLink}

      <Card key={word.id} tone="p3" enter="cardIn" className={styles.hero}>
        <span className={styles.label}>
          {cefrLevel(word)} · {partOfSpeechLabel(word)} · #{formatNumber(word.rank)} na liście częstości
        </span>
        <div className={styles.wordRow}>
          <h1 className={styles.word} style={fitText(word.en)} lang="en">
            {word.en}
          </h1>
          <SpeakButton text={word.en} label="Posłuchaj" />
        </div>
        {details.ipa && (
          <span className={styles.ipa} title="Wymowa amerykańska (IPA)">
            {details.ipa} <span className={styles.ipaNote}>US</span>
          </span>
        )}
        {/* Tłumaczenia prowadzą do stron „pokój po angielsku” — inne angielskie słowa o tym znaczeniu */}
        <Link to={polishPath(word.pl)} className={styles.translation} lang="pl">
          {word.pl}
        </Link>
        {others.length > 0 && (
          <span className={styles.others}>
            też:{' '}
            {others.map((pl, i) => (
              <span key={pl}>
                {i > 0 && ', '}
                <Link to={polishPath(pl)} className={styles.plLink} lang="pl">
                  {pl}
                </Link>
              </span>
            ))}
          </span>
        )}
      </Card>

      <Card as="section" className={styles.section} aria-labelledby="nauka">
        <div className={styles.learn}>
          <div className={styles.learnText}>
            <h2 id="nauka" className={styles.sectionTitle}>
              Twoja nauka
            </h2>
            <span className={styles.status}>
              <MasteryDots value={streak} max={MASTERY_TARGET} />
              {status}
            </span>
          </div>
          {!isMastered(progress, word.id) &&
            (queued ? (
              <Button to="/quiz">Ćwicz teraz</Button>
            ) : (
              <Button onClick={() => enqueue(word.id)}>Dodaj do nauki</Button>
            ))}
        </div>
        {queued && <p className={styles.muted}>Słowo pojawi się w quizie przed kolejnymi z listy, aż trafisz je {MASTERY_TARGET} razy z rzędu.</p>}
      </Card>

      {details.examples.length > 0 && (
        <Card as="section" className={styles.section} aria-labelledby="przyklady">
          <h2 id="przyklady" className={styles.sectionTitle}>
            Przykłady
          </h2>
          <ul className={styles.examples}>
            {details.examples.map((example) => (
              <li key={example.tatoebaEn} className={styles.example}>
                <span className={styles.exampleEn} lang="en">
                  {highlightWord(example.en, word.en, word.pos).map((part, i) =>
                    part.match ? <b key={i}>{part.text}</b> : part.text,
                  )}{' '}
                  <SpeakButton text={example.en} className={styles.exampleSpeak} />
                </span>
                <span className={styles.examplePl} lang="pl">
                  {example.pl}
                </span>
              </li>
            ))}
          </ul>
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
        </Card>
      )}

      {groups.length > 0 && (
        <Card as="section" className={styles.section} aria-labelledby="tlumaczenia">
          <h2 id="tlumaczenia" className={styles.sectionTitle}>
            Inne słowa z tym tłumaczeniem
          </h2>
          {groups.map((group) => (
            <div key={group.pl} className={styles.group}>
              <Link to={polishPath(group.pl)} className={styles.groupLabel} lang="pl">
                {group.pl} po angielsku →
              </Link>
              {wordList(group.words)}
            </div>
          ))}
        </Card>
      )}

      {related.length > 0 && (
        <Card as="section" className={styles.section} aria-labelledby="podobne">
          <h2 id="podobne" className={styles.sectionTitle}>
            Podobne słowa
          </h2>
          {wordList(related)}
        </Card>
      )}

      {decks.length > 0 && (
        <Card as="section" className={styles.section} aria-labelledby="talie">
          <h2 id="talie" className={styles.sectionTitle}>
            W taliach
          </h2>
          <ul className={styles.chips}>
            {decks.map((deck) => (
              <li key={deck.id}>
                <Link to={`/talie/${deck.id}`} className={styles.chip}>
                  <b>{deck.name}</b> <span>{deck.levelLabel}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <nav className={styles.neighbors} aria-label="Sąsiednie słowa na liście częstości">
        {previous && (
          <Link to={wordPath(previous)} state={linkState} className={styles.neighbor}>
            ← <b lang="en">{previous.en}</b> <span lang="pl">{previous.pl}</span>
          </Link>
        )}
        {next && (
          <Link to={wordPath(next)} state={linkState} className={cx(styles.neighbor, styles.neighborNext)}>
            <b lang="en">{next.en}</b> <span lang="pl">{next.pl}</span> →
          </Link>
        )}
      </nav>

      <p className={styles.external}>
        Więcej przykładów:{' '}
        <a href={`https://www.diki.pl/slownik-angielskiego?q=${encodeURIComponent(word.en)}`} target="_blank" rel="noreferrer">
          Diki
        </a>{' '}
        ·{' '}
        <a
          href={`https://dictionary.cambridge.org/dictionary/english-polish/${encodeURIComponent(word.en.toLowerCase())}`}
          target="_blank"
          rel="noreferrer"
        >
          Cambridge
        </a>
      </p>
    </div>
  );
}
