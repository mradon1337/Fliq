import { formatNumber } from '@/lib/format';
import styles from './ProgressRing.module.css';

const RADIUS = 86;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface ProgressRingProps {
  value: number;
  max: number;
  size?: number;
  /** Opis dla czytników ekranu, np. „Postęp: 1 248 z 10 000 słów”. */
  label: string;
}

export function ProgressRing({ value, max, size = 128, label }: ProgressRingProps) {
  const fraction = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  const offset = CIRCUMFERENCE * (1 - fraction);

  return (
    <svg className={styles.ring} width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={label}>
      <circle className={styles.track} cx="100" cy="100" r={RADIUS} fill="none" strokeWidth="20" />
      <circle
        className={styles.value}
        cx="100"
        cy="100"
        r={RADIUS}
        fill="none"
        strokeWidth="20"
        strokeLinecap="round"
        strokeDashoffset={offset}
        transform="rotate(-90 100 100)"
      />
      <text className={styles.number} x="100" y="98" textAnchor="middle">
        {formatNumber(value)}
      </text>
      <text className={styles.caption} x="100" y="128" textAnchor="middle">
        / {formatNumber(max)}
      </text>
    </svg>
  );
}
