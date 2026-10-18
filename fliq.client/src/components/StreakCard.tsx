import { Icon } from './ui';
import styles from './StreakCard.module.css';

interface StreakCardProps {
  days: number;
}

function daysLabel(days: number): string {
  return days === 1 ? 'dzień' : 'dni';
}

export function StreakCard({ days }: StreakCardProps) {
  return (
    <div className={styles.streak}>
      <span className={styles.title}>
        <Icon name="flame" />
        {days} {daysLabel(days)} serii
      </span>
      <span className={styles.sub}>Zrób dziś lekcję, by ją utrzymać.</span>
    </div>
  );
}
