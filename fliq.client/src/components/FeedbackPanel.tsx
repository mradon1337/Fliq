import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import anim from '@/styles/animations.module.css';
import tones from '@/styles/tones.module.css';
import styles from './FeedbackPanel.module.css';

interface FeedbackPanelProps {
  tone: 'success' | 'error';
  title: string;
  /** Dodatkowy tekst pod tytułem (panel układa się wtedy w kolumnę). */
  detail?: ReactNode;
  /** Akcja po prawej, np. przycisk „Dalej”. */
  action?: ReactNode;
}

/** Pasek z werdyktem po odpowiedzi — niebieski przy sukcesie, różowy przy błędzie. */
export function FeedbackPanel({ tone, title, detail, action }: FeedbackPanelProps) {
  return (
    <div className={cx(styles.panel, tones[tone === 'success' ? 'sky' : 'pink'], detail !== undefined && styles.stacked, anim.rise)}>
      <span className={styles.title}>{title}</span>
      {detail !== undefined && <span>{detail}</span>}
      {action}
    </div>
  );
}
