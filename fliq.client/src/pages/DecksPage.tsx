import { DeckCard } from '@/components/DeckCard';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { deckDefinitions, deckSummary, isDynamicDeck } from '@/lib/decks';
import { useWordProgress } from '@/progress/useWordProgress';
import anim from '@/styles/animations.module.css';
import styles from './DecksPage.module.css';

export function DecksPage() {
  const words = useWords();
  const { progress } = useWordProgress();
  const decks = deckDefinitions.map((deck) => ({ ...deckSummary(deck, words, progress), dynamic: isDynamicDeck(deck) }));

  return (
    <div className={styles.page}>
      <title>Talie · Fliq</title>

      <h1 className={cx(styles.title, anim.rise)}>Talie</h1>
      <ul className={styles.grid}>
        {decks.map((deck, i) => (
          <li key={deck.id} className={styles.item}>
            <DeckCard deck={deck} to={`/talie/${deck.id}`} delay={i * 0.05} hideProgress={deck.dynamic} />
          </li>
        ))}
      </ul>
    </div>
  );
}
