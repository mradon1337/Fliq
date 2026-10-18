import type { CSSProperties } from 'react';
import { cx } from '@/lib/cx';
import styles from './ProgressBar.module.css';

interface ProgressBarProps {
  /** 0–1 */
  value: number;
  height?: number;
  /** Kolory jako wartości CSS, np. `var(--on-p)`. */
  trackColor?: string;
  fillColor?: string;
  /** Z etykietą pasek jest progressbarem dla czytników ekranu; bez niej — dekoracją. */
  label?: string;
  className?: string;
}

export function ProgressBar({ value, height, trackColor, fillColor, label, className }: ProgressBarProps) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  const vars = {
    '--bar-height': height !== undefined ? `${height}px` : undefined,
    '--bar-track': trackColor,
    '--bar-fill': fillColor,
  } as CSSProperties;
  const a11y = label
    ? { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': percent }
    : { 'aria-hidden': true };

  return (
    <span {...a11y} className={cx(styles.track, className)} style={vars}>
      <span className={styles.fill} style={{ width: `${percent}%` }} />
    </span>
  );
}
