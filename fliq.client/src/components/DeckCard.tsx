import { Link } from 'react-router';
import { cx } from '@/lib/cx';
import { formatNumber, formatPercent, plural } from '@/lib/format';
import type { Deck } from '@/types/models';
import anim from '@/styles/animations.module.css';
import tones from '@/styles/tones.module.css';
import { ProgressBar } from './ui';
import styles from './DeckCard.module.css';

interface DeckCardProps {
  deck: Deck;
  to: string;
  delay?: number;
  /** Bez paska postępu — np. trudne słowa, z których zaliczone same wypadają. */
  hideProgress?: boolean;
}

export function DeckCard({ deck, to, delay = 0, hideProgress = false }: DeckCardProps) {
  return (
    <Link
      to={to}
      className={cx(styles.deck, tones[deck.tone], anim.rise, anim.lift)}
      style={{ animationDelay: `${delay}s` }}
    >
      <span className={styles.meta}>
        <span>{deck.levelLabel}</span>
        <span>
          {formatNumber(deck.wordCount)} {plural(deck.wordCount, 'słowo', 'słowa', 'słów')}
        </span>
      </span>
      <span className={styles.name}>{deck.name}</span>
      {!hideProgress && (
        <>
          <ProgressBar value={deck.progress} height={8} trackColor="var(--ink-15)" fillColor="var(--ink)" />
          <span className="sr-only">{formatPercent(deck.progress)} opanowane</span>
        </>
      )}
    </Link>
  );
}
