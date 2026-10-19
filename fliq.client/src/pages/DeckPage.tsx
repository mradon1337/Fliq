import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { WordList } from '@/components/WordList';
import { Button, Card, ProgressBar } from '@/components/ui';
import { useWords } from '@/hooks/useWords';
import { deckSummary, deckWords, findDeck } from '@/lib/decks';
import { formatNumber, formatPercent, plural } from '@/lib/format';
import { useWordProgress } from '@/progress/useWordProgress';
import styles from './DeckPage.module.css';

/** Ile słów listy pokazujemy naraz — talie mają do kilku tysięcy haseł. */
const PAGE_SIZE = 50;

export function DeckPage() {
  const { id } = useParams();
  const deck = findDeck(id);
  const words = useWords();
  const { progress } = useWordProgress();
  const [shown, setShown] = useState(PAGE_SIZE);

  const backLink = (
    <Link to="/talie" className={styles.back}>
      ← Wszystkie talie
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

  const list = deckWords(deck, words);
  const { mastered, wordCount, progress: fraction } = deckSummary(deck, words, progress);

  return (
    <div className={styles.page}>
      <title>{`${deck.name} · Talie · Fliq`}</title>
      {backLink}

      <Card tone={deck.tone} enter="cardIn" className={styles.hero}>
        <span className={styles.label}>
          {deck.levelLabel} · {formatNumber(wordCount)} {plural(wordCount, 'słowo', 'słowa', 'słów')}
        </span>
        <h1 className={styles.title}>{deck.name}</h1>
        <p>{deck.description}</p>
        <ProgressBar value={fraction} height={10} trackColor="var(--ink-15)" fillColor="var(--ink)" label={`Postęp talii ${deck.name}`} />
        <span className={styles.progressText}>
          {formatNumber(mastered)} z {formatNumber(wordCount)} zaliczonych · {formatPercent(fraction)}
        </span>
        <div className={styles.actions}>
          <Button variant="ink" to={`/quiz?talia=${deck.id}`}>
            Ćwicz w quizie
          </Button>
          <Button variant="ink" to={`/fiszki?talia=${deck.id}`}>
            Fiszki
          </Button>
        </div>
      </Card>

      <WordList words={list.slice(0, shown)} linkState={{ backTo: `/talie/${deck.id}`, backLabel: `Wróć do talii „${deck.name}”` }} />

      {shown < list.length && (
        <Button variant="outline" className={styles.more} onClick={() => setShown((n) => n + PAGE_SIZE)}>
          Pokaż więcej ({formatNumber(list.length - shown)} {plural(list.length - shown, 'zostało', 'zostały', 'zostało')})
        </Button>
      )}
    </div>
  );
}
