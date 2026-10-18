import type { Ref } from 'react';
import { cx } from '@/lib/cx';
import type { FlashcardData } from '@/types/models';
import anim from '@/styles/animations.module.css';
import styles from './Flashcard.module.css';

interface FlashcardProps {
  card: FlashcardData;
  flipped: boolean;
  onFlip: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
  className?: string;
}

/**
 * Fiszka obracana w 3D. Niewidoczna strona jest ukryta przed czytnikami ekranu,
 * więc nazwą przycisku jest zawsze treść aktualnie widocznej strony.
 */
export function Flashcard({ card, flipped, onFlip, buttonRef, className }: FlashcardProps) {
  return (
    <div className={cx(styles.scene, anim.cardIn, className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={onFlip}
        aria-pressed={flipped}
        className={cx(styles.flipper, flipped && styles.flipped)}
      >
        <span className={cx(styles.face, styles.front)} aria-hidden={flipped}>
          <span className={styles.word} lang="en">
            {card.word}
          </span>
          {card.ipa && <span className={styles.ipa}>{card.ipa}</span>}
          <span className={styles.hint}>kliknij, by odwrócić</span>
        </span>
        <span className={cx(styles.face, styles.back)} aria-hidden={!flipped}>
          <span className={cx(styles.translation, card.translation.length > 14 && styles.long)}>{card.translation}</span>
          {card.example ? (
            <span className={styles.example}>
              <b lang="en">{card.example}</b>
              <br />
              {card.examplePl}
            </span>
          ) : (
            card.otherMeanings &&
            card.otherMeanings.length > 0 && <span className={styles.example}>też: {card.otherMeanings.join(', ')}</span>
          )}
        </span>
      </button>
    </div>
  );
}
