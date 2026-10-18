import { LeagueRow } from '@/components/LeagueRow';
import { league, userStats } from '@/data/mock';
import { cx } from '@/lib/cx';
import anim from '@/styles/animations.module.css';
import styles from './LeaguePage.module.css';

export function LeaguePage() {
  const { name, endsIn, promotionSpots } = userStats.league;

  return (
    <div className={styles.page}>
      <title>Liga · Fliq</title>

      <h1 className={cx(styles.title, anim.rise)}>{name}</h1>
      <p className={styles.info}>
        Top {promotionSpots} awansuje · koniec za {endsIn}
      </p>
      <ol className={styles.board} aria-label={`Ranking: ${name}`}>
        {league.map((entry, i) => (
          <LeagueRow key={entry.position} entry={entry} delay={i * 0.05} />
        ))}
      </ol>
    </div>
  );
}
