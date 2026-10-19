import { DeckCard } from '@/components/DeckCard';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { deckDefinitions, deckGroups, deckSummary } from '@/lib/decks';
import { useWordProgress } from '@/progress/useWordProgress';
import anim from '@/styles/animations.module.css';
import styles from './DecksPage.module.css';

export function DecksPage() {
  const words = useWords();
  const { progress } = useWordProgress();

  return (
    <div className={styles.page}>
      <title>Talie · Fliq</title>

      <h1 className={cx(styles.title, anim.rise)}>Talie</h1>
      {deckGroups.map((group, g) => {
        const decks = deckDefinitions.filter((deck) => deck.group === group.id).map((deck) => deckSummary(deck, words, progress));
        return (
          <section key={group.id} className={styles.group} aria-labelledby={`talie-${group.id}`}>
            <h2 id={`talie-${group.id}`} className={cx(styles.groupTitle, anim.rise)} style={{ animationDelay: `${g * 0.1}s` }}>
              {group.title}
            </h2>
            <ul className={styles.grid}>
              {decks.map((deck, i) => (
                <li key={deck.id} className={styles.item}>
                  <DeckCard deck={deck} to={`/talie/${deck.id}`} delay={g * 0.1 + i * 0.04} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
