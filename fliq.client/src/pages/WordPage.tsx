import { Link, useLocation, useParams } from 'react-router';
import { MasteryDots } from '@/components/MasteryDots';
import { SpeakButton } from '@/components/SpeakButton';
import { readWordLinkState } from '@/lib/wordLink';
import { Button, Card } from '@/components/ui';
import { useWordProgress } from '@/progress/useWordProgress';
import { useWords } from '@/hooks/useWords';
import { formatNumber, plural } from '@/lib/format';
import { isMastered, isQueued, MASTERY_TARGET, missCount, wordStreak } from '@/lib/mastery';
import { cefrLevel, findWord, partOfSpeechLabel, relatedWords, translationGroups } from '@/lib/words';
import type { Word } from '@/types/models';
import styles from './WordPage.module.css';
import { fitText } from '@/lib/fitText';

/** „2026-10-19” → „19.10.2026”. */
function formatDay(day: string): string {
  return day.split('-').reverse().join('.');
}

export function WordPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  // Wyszukiwarka i talie przekazują, dokąd wrócić — zostaje to samo przy przechodzeniu między słowami
  const linkState = readWordLinkState(location.state);
  const words = useWords();
  const { progress, enqueue } = useWordProgress();
  const word = findWord(words, id);

  const backLink = (
    <Link to={linkState?.backTo ?? '/slowka'} className={styles.back}>
      ← {linkState?.backLabel ?? 'Wszystkie słówka'}
    </Link>
  );

  if (!word) {
    return (
      <div className={styles.page}>
        <title>Nie znaleziono · Fliq</title>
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
          <Link to={`/slowka/${other.id}`} state={linkState} className={styles.chip}>
            <b lang="en">{other.en}</b> <span lang="pl">{other.pl}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.page}>
      <title>{`${word.en} — ${word.pl} · Fliq`}</title>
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
        <span className={styles.translation} lang="pl">
          {word.pl}
        </span>
        {others.length > 0 && (
          <span className={styles.others}>
            też: <span lang="pl">{others.join(', ')}</span>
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

      {groups.length > 0 && (
        <Card as="section" className={styles.section} aria-labelledby="tlumaczenia">
          <h2 id="tlumaczenia" className={styles.sectionTitle}>
            Inne słowa z tym tłumaczeniem
          </h2>
          {groups.map((group) => (
            <div key={group.pl} className={styles.group}>
              <span className={styles.groupLabel} lang="pl">
                {group.pl}
              </span>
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

      <p className={styles.external}>
        Przykłady użycia:{' '}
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
