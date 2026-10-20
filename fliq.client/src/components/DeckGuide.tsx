import type { DeckGuide as Guide } from '@/data/deckGuides';
import { Card } from './ui';
import styles from './DeckGuide.module.css';

/** Opis talii pod listą słów: wstęp, zwroty, pułapki i wskazówka (teksty w data/deckGuides.ts). */
export function DeckGuide({ name, guide }: { name: string; guide: Guide }) {
  return (
    <Card as="section" className={styles.guide} aria-labelledby="o-talii">
      <h2 id="o-talii" className={styles.title}>
        O talii „{name}”
      </h2>
      {guide.intro.map((paragraph) => (
        <p key={paragraph.slice(0, 24)}>{paragraph}</p>
      ))}

      <h3 className={styles.subtitle}>Przydatne zwroty</h3>
      <dl className={styles.examples}>
        {guide.examples.map((example) => (
          <div key={example.en} className={styles.example}>
            <dt lang="en">{example.en}</dt>
            <dd>{example.pl}</dd>
          </div>
        ))}
      </dl>

      <h3 className={styles.subtitle}>Uwaga na</h3>
      <ul className={styles.pitfalls}>
        {guide.pitfalls.map((pitfall) => (
          <li key={pitfall.en}>
            <strong lang="en">{pitfall.en}</strong> — {pitfall.note}
          </li>
        ))}
      </ul>

      <h3 className={styles.subtitle}>Jak się uczyć</h3>
      <p>{guide.tip}</p>
    </Card>
  );
}
