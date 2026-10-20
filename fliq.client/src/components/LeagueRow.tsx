import { cx } from '@/lib/cx';
import { formatNumber } from '@/lib/format';
import type { LeagueEntry } from '@/types/models';
import anim from '@/styles/animations.module.css';
import tones from '@/styles/tones.module.css';
import styles from './LeagueRow.module.css';

interface LeagueRowProps {
  entry: LeagueEntry;
  variant?: 'full' | 'mini';
  /** Opóźnienie animacji wejścia (tylko wariant pełny). */
  delay?: number;
}

export function LeagueRow({ entry, variant = 'full', delay }: LeagueRowProps) {
  const full = variant === 'full';
  return (
    <li
      className={cx(styles.row, styles[variant], entry.isMe && styles.me, entry.zone && styles[entry.zone], full && anim.rise)}
      style={delay !== undefined ? { animationDelay: `${delay}s` } : undefined}
      aria-current={entry.isMe ? 'true' : undefined}
    >
      <span className={styles.pos}>
        <span className="sr-only">Miejsce </span>
        {entry.position}
        {entry.zone && <span className="sr-only">{entry.zone === 'up' ? ', strefa awansu' : ', strefa spadku'}</span>}
      </span>
      {full && (
        <span className={cx(styles.avatar, tones[entry.avatarTone])} aria-hidden="true">
          {entry.initials}
        </span>
      )}
      <span className={styles.name}>{entry.name}</span>
      <span className={styles.xp}>
        {formatNumber(entry.xp)}
        {full ? ' XP' : <span className="sr-only"> XP</span>}
      </span>
    </li>
  );
}
