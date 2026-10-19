import { cx } from '@/lib/cx';
import styles from './Segmented.module.css';

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Pełna nazwa dla czytników ekranu, gdy `label` to skrót (np. „UK”). */
  name?: string;
}

interface SegmentedProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Id elementu z nazwą grupy albo sama nazwa. */
  labelledBy?: string;
  label?: string;
  className?: string;
}

/** Przełącznik kilku wartości w jednej „pigułce” (wymowa UK/US, zakres dni w statystykach). */
export function Segmented<T extends string>({ options, value, onChange, labelledBy, label, className }: SegmentedProps<T>) {
  return (
    <div role="group" aria-labelledby={labelledBy} aria-label={label} className={cx(styles.segmented, className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          aria-label={option.name}
          onClick={() => onChange(option.value)}
          className={cx(styles.segment, value === option.value && styles.segmentOn)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
