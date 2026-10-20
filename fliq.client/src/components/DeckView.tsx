import { useState } from 'react';
import { Link } from 'react-router';
import { WordList } from '@/components/WordList';
import { deckGuides } from '@/data/deckGuides';
import { DeckGuide } from './DeckGuide';
import { SeoMeta } from './SeoMeta';
import { Button, Card, ProgressBar } from '@/components/ui';
import { useWords } from '@/hooks/useWords';
import { deckPage, deckSummary, deckWords, isDynamicDeck, type DeckDefinition } from '@/lib/decks';
import { formatNumber, formatPercent, plural } from '@/lib/format';
import { missCount } from '@/lib/mastery';
import { deckMeta } from '@/lib/seo';
import { useWordProgress } from '@/progress/useWordProgress';
import type { Word } from '@/types/models';
import styles from './DeckView.module.css';

/** Ile słów listy pokazujemy naraz — talie mają do kilku tysięcy haseł. */
const PAGE_SIZE = 50;

interface DeckViewProps {
  /** `undefined` = nie ma takiej talii (np. zły adres). */
  deck: DeckDefinition | undefined;
  /** Link powrotu nad kartą — na stronie talii do listy talii; zakładka „Trudne słowa” go nie ma. */
  back?: { to: string; label: string };
}

/** Karta talii z postępem i przyciskami ćwiczeń oraz lista jej słów — dla talii i dla trudnych słów. */
export function DeckView({ deck, back }: DeckViewProps) {
  const words = useWords();
  const { progress } = useWordProgress();
  const [shown, setShown] = useState(PAGE_SIZE);

  const backLink = back && (
    <Link to={back.to} className={styles.back}>
      ← {back.label}
    </Link>
  );

  if (!deck) {
    return (
      <div className={styles.page}>
        <title>Nie znaleziono · Fliq</title>
        {backLink}
        <Card enter="cardIn" className={styles.section}>
          <h1 className={styles.sectionTitle}>Nie ma takiej talii</h1>
        </Card>
      </div>
    );
  }

  const list = deckWords(deck, words, progress);
  const { mastered, wordCount, progress: fraction } = deckSummary(deck, words, progress);
  // W trudnych słowach zaliczone wypadają z listy, więc pasek postępu zawsze stałby na 0% — zamiast niego liczba pomyłek
  const dynamic = isDynamicDeck(deck);
  const misses = (word: Word) => {
    const count = missCount(progress, word.id);
    return <span className={styles.misses}>{`${count}× ${plural(count, 'pomyłka', 'pomyłki', 'pomyłek')}`}</span>;
  };
  const { to: backTo, label: backLabel } = deckPage(deck);

  return (
    <div className={styles.page}>
      {dynamic ? <title>{`${deck.name} · Fliq`}</title> : <SeoMeta meta={deckMeta(deck, wordCount)} />}
      {backLink}

      <Card tone={deck.tone} enter="cardIn" className={styles.hero}>
        <span className={styles.label}>
          {deck.levelLabel} · {formatNumber(wordCount)} {plural(wordCount, 'słowo', 'słowa', 'słów')}
        </span>
        <h1 className={styles.title}>{deck.name}</h1>
        <p>{deck.description}</p>
        {!dynamic && (
          <>
            <ProgressBar value={fraction} height={10} trackColor="var(--ink-15)" fillColor="var(--ink)" label={`Postęp talii ${deck.name}`} />
            <span className={styles.progressText}>
              {formatNumber(mastered)} z {formatNumber(wordCount)} zaliczonych · {formatPercent(fraction)}
            </span>
          </>
        )}
        {list.length > 0 && (
          <div className={styles.actions}>
            <Button variant="ink" to={`/quiz?talia=${deck.id}`}>
              Ćwicz w quizie
            </Button>
            <Button variant="ink" to={`/fiszki?talia=${deck.id}`}>
              Fiszki
            </Button>
          </div>
        )}
      </Card>

      {list.length > 0 ? (
        <WordList words={list.slice(0, shown)} linkState={{ backTo, backLabel }} extra={dynamic ? misses : undefined} />
      ) : (
        <Card className={styles.section}>
          <h2 className={styles.sectionTitle}>Na razie pusto</h2>
          <p className={styles.muted}>Tu trafią słowa, przy których pomylisz się w quizie albo w „Wpisz sam”.</p>
        </Card>
      )}

      {shown < list.length && (
        <Button variant="outline" className={styles.more} onClick={() => setShown((n) => n + PAGE_SIZE)}>
          Pokaż więcej ({formatNumber(list.length - shown)} {plural(list.length - shown, 'zostało', 'zostały', 'zostało')})
        </Button>
      )}

      {deckGuides[deck.id] && <DeckGuide name={deck.name} guide={deckGuides[deck.id]!} />}
    </div>
  );
}
