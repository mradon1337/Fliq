import { DeckCard } from '@/components/DeckCard';
import { decks } from '@/data/mock';
import { cx } from '@/lib/cx';
import anim from '@/styles/animations.module.css';
import styles from './DecksPage.module.css';

export function DecksPage() {
  return (
    <div className={styles.page}>
      <title>Talie · Fliq</title>

      <h1 className={cx(styles.title, anim.rise)}>Talie</h1>
      <ul className={styles.grid}>
        {decks.map((deck, i) => (
          <li key={deck.id} className={styles.item}>
            <DeckCard deck={deck} to="/fiszki" delay={i * 0.05} />
          </li>
        ))}
      </ul>
    </div>
  );
}
