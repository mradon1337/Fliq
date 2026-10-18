import { Link } from 'react-router';
import { cx } from '@/lib/cx';
import type { ThemedTone } from '@/types/models';
import anim from '@/styles/animations.module.css';
import tones from '@/styles/tones.module.css';
import { Icon, type IconName } from './ui';
import styles from './ModeCard.module.css';

interface ModeCardProps {
  to: string;
  title: string;
  subtitle: string;
  icon: IconName;
  tone: ThemedTone;
  delay?: number;
}

export function ModeCard({ to, title, subtitle, icon, tone, delay = 0 }: ModeCardProps) {
  return (
    <Link
      to={to}
      className={cx(styles.mode, tones[tone], anim.rise, anim.lift)}
      style={{ animationDelay: `${delay}s` }}
    >
      <span className={styles.badge}>
        <Icon name={icon} size={24} />
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.sub}>{subtitle}</span>
      </span>
    </Link>
  );
}
