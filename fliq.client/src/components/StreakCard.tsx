import { plural } from '@/lib/format';
import { todayKey } from '@/lib/mastery';
import { bestStreak, correctOn, currentStreak, currentWeek, isActiveDay, STREAK_MIN_CORRECT } from '@/lib/streak';
import { cx } from '@/lib/cx';
import { useWordProgress } from '@/progress/useWordProgress';
import { Icon } from './ui';
import styles from './StreakCard.module.css';

/** Seria dni nauki z rzędu: dzień się liczy po {@link STREAK_MIN_CORRECT} dobrych odpowiedziach. */
export function StreakCard() {
  const { activity } = useWordProgress().progress;
  const today = todayKey();
  const days = currentStreak(activity, today);
  const best = bestStreak(activity);
  const doneToday = isActiveDay(activity, today);
  const left = STREAK_MIN_CORRECT - correctOn(activity, today);
  const week = currentWeek(activity, today);

  const sub = doneToday
    ? 'Dzisiaj zaliczone — wracaj jutro!'
    : `Jeszcze ${left} ${plural(left, 'dobra odpowiedź', 'dobre odpowiedzi', 'dobrych odpowiedzi')}, by ${days > 0 ? 'utrzymać' : 'zacząć'} serię.`;

  return (
    <div className={styles.streak}>
      <span className={styles.title}>
        <Icon name="flame" />
        {days > 0 ? `${days} ${plural(days, 'dzień', 'dni', 'dni')} serii` : 'Zacznij serię'}
      </span>
      <ol className={styles.week} aria-label="Ten tydzień">
        {week.map(({ label, day, done, isToday }) => (
          <li key={day} className={styles.weekDay}>
            <span className={cx(styles.dot, done && styles.done, isToday && styles.today)} aria-hidden="true" />
            <span className={styles.dayLabel}>{label}</span>
            <span className="sr-only">{done ? 'zaliczony' : 'niezaliczony'}</span>
          </li>
        ))}
      </ol>
      <span className={styles.sub}>{sub}</span>
      {best > 1 && (
        <span className={styles.sub}>
          Rekord: {best} {plural(best, 'dzień', 'dni', 'dni')}
          {best === days && ' — to teraz!'}
        </span>
      )}
    </div>
  );
}
