import { cx } from '@/lib/cx';
import anim from '@/styles/animations.module.css';
import styles from './OptionButton.module.css';

export type OptionState = 'idle' | 'correct' | 'wrong';

interface OptionButtonProps {
  label: string;
  /** Klawisz skrótu wyświetlany w kwadraciku (1–4). */
  shortcut: string;
  state?: OptionState;
  disabled?: boolean;
  /** Język etykiety, dla czytników ekranu. */
  lang?: string;
  onSelect: () => void;
}

const stateLabel: Record<OptionState, string> = {
  idle: '',
  correct: ' — poprawna odpowiedź',
  wrong: ' — błędna odpowiedź',
};

export function OptionButton({ label, shortcut, state = 'idle', disabled, lang, onSelect }: OptionButtonProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-keyshortcuts={shortcut}
      className={cx(
        styles.option,
        state === 'correct' && cx(styles.correct, anim.ok),
        state === 'wrong' && cx(styles.wrong, anim.bad),
      )}
    >
      <span className={styles.key} aria-hidden="true">
        {shortcut}
      </span>
      <span lang={lang}>{label}</span>
      {state !== 'idle' && <span className="sr-only">{stateLabel[state]}</span>}
    </button>
  );
}
