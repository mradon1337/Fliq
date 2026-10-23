import { DeckCard } from '@/components/DeckCard';
import { SeoMeta } from '@/components/SeoMeta';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { deckDefinitions, deckGroups, deckSummary } from '@/lib/decks';
import { decksMeta } from '@/lib/seo';
import { useWordProgress } from '@/progress/useWordProgress';
import anim from '@/styles/animations.module.css';
import styles from './DecksPage.module.css';

export function DecksPage() {
  const words = useWords();
  const { progress } = useWordProgress();

  return (
    <div className={styles.page}>
      <SeoMeta meta={decksMeta} />

      <h1 className={cx(styles.title, anim.rise)}>
        Talie <span className={styles.subtitle}>Angielskie słówka według poziomu, części mowy i tematu</span>
      </h1>
      {deckGroups.map((group, g) => {
        const decks = deckDefinitions.filter((deck) => deck.group === group.id);
        return (
          <section key={group.id} className={styles.group} aria-labelledby={`talie-${group.id}`}>
            <h2 id={`talie-${group.id}`} className={cx(styles.groupTitle, anim.rise)} style={{ animationDelay: `${g * 0.1}s` }}>
              {group.title}
            </h2>
            <ul className={styles.grid}>
              {decks.map((deck, i) => (
                <li key={deck.id} className={cx(styles.item, deck.featured && styles.featured)}>
                  <DeckCard
                    deck={deckSummary(deck, words, progress)}
                    to={`/talie/${deck.id}`}
                    delay={g * 0.1 + i * 0.04}
                    description={deck.featured ? deck.description : undefined}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
