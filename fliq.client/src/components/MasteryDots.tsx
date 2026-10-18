import { cx } from '@/lib/cx';
import styles from './MasteryDots.module.css';

interface MasteryDotsProps {
  value: number;
  max: number;
  className?: string;
}

/** Subtelny licznik dobrych odpowiedzi z rzędu dla jednego słowa. */
export function MasteryDots({ value, max, className }: MasteryDotsProps) {
  const label = value >= max ? 'Słowo zaliczone' : `Dobre odpowiedzi z rzędu: ${value} z ${max}`;
  return (
    <span role="img" aria-label={label} title={`Trafiaj słowo ${max} razy z rzędu, by je zaliczyć`} className={cx(styles.dots, className)}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={cx(styles.dot, i < value && styles.on)} />
      ))}
    </span>
  );
}
