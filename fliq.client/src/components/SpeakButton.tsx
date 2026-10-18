import { Icon } from '@/components/ui';
import { cx } from '@/lib/cx';
import { canSpeak } from '@/lib/speech';
import { useAccent } from '@/speech/useAccent';
import styles from './SpeakButton.module.css';

interface SpeakButtonProps {
  /** Angielskie słowo do przeczytania. */
  text: string;
  /** Widoczny podpis obok ikony; bez niego przycisk jest okrągłą ikoną. */
  label?: string;
  className?: string;
}

/** Czyta słowo wybranym akcentem (UK/US z panelu bocznego). Bez syntezy mowy w przeglądarce się nie pokazuje. */
export function SpeakButton({ text, label, className }: SpeakButtonProps) {
  const { say } = useAccent();
  if (!canSpeak) return null;

  return (
    <button
      type="button"
      onClick={() => say(text)}
      aria-label={`Posłuchaj wymowy: ${text}`}
      className={cx(styles.button, label !== undefined && styles.withLabel, className)}
    >
      <Icon name="speaker" size={20} />
      {label}
    </button>
  );
}
