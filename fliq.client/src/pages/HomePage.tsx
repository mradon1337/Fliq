import { LeagueRow } from '@/components/LeagueRow';
import { ModeCard } from '@/components/ModeCard';
import { Button, Card, ProgressBar, ProgressRing, type IconName } from '@/components/ui';
import { league, userStats } from '@/data/mock';
import { cx } from '@/lib/cx';
import { formatNumber, formatPercent } from '@/lib/format';
import type { ThemedTone } from '@/types/models';
import anim from '@/styles/animations.module.css';
import styles from './HomePage.module.css';

interface Mode {
  to: string;
  title: string;
  subtitle: string;
  icon: IconName;
  tone: ThemedTone;
}

const modes: readonly Mode[] = [
  { to: '/quiz', title: 'Szybki wybór', subtitle: '4 odpowiedzi', icon: 'quiz', tone: 'p4' },
  { to: '/wpisz', title: 'Wpisz sam', subtitle: 'tryb dla mistrzów', icon: 'type', tone: 'p2' },
  { to: '/fiszki', title: 'Fiszki', subtitle: `${userStats.reviewsDue} powtórki na dziś`, icon: 'flip', tone: 'p3' },
];

export function HomePage() {
  const { learnedWords, totalWords, level, mastered, wordsToGoal, dailyGoal } = userStats;
  const miniLeague = league.slice(3, 6);

  return (
    <div className={styles.page}>
      <title>Start · Fliq</title>

      <div className={cx(styles.header, anim.rise)}>
        <div className={styles.greeting}>
          <span className={styles.hello}>Hej, gotowy na rundę?</span>
          <h1 className={styles.title}>Dziś {wordsToGoal} słówek do celu</h1>
        </div>
        <Button to="/quiz">Szybka runda</Button>
      </div>

      <div className={styles.stats}>
        <Card as="section" enter="rise" delay={0.05} className={styles.collection} aria-label="Kolekcja">
          <ProgressRing
            value={learnedWords}
            max={totalWords}
            label={`Postęp: ${formatNumber(learnedWords)} z ${formatNumber(totalWords)} słów`}
          />
          <div className={styles.collectionText}>
            <span className={styles.eyebrow}>Kolekcja</span>
            <span className={styles.lead}>{formatNumber(totalWords - learnedWords)} słówek przed Tobą</span>
            <span className={styles.muted}>
              Poziom {level} · {formatPercent(mastered)} opanowane
            </span>
          </div>
        </Card>

        <Card as="section" tone="p1" enter="rise" delay={0.1} className={styles.goal} aria-labelledby="cel-dnia">
          <h2 id="cel-dnia" className={styles.cardTitle}>
            Cel dnia
          </h2>
          <span className={styles.goalValue}>
            {dailyGoal.done}
            <span className={styles.goalTarget}> / {dailyGoal.target}</span>
          </span>
          <ProgressBar
            value={dailyGoal.done / dailyGoal.target}
            height={14}
            trackColor="var(--ink-15)"
            fillColor="var(--on-p)"
            label="Cel dnia"
          />
        </Card>

        <Card as="section" enter="rise" delay={0.15} className={styles.league} aria-labelledby="mini-liga">
          <h2 id="mini-liga" className={styles.cardTitle}>
            {userStats.league.name}
          </h2>
          <ol className={styles.leagueList}>
            {miniLeague.map((entry) => (
              <LeagueRow key={entry.position} entry={entry} variant="mini" />
            ))}
          </ol>
        </Card>
      </div>

      <h2 className={cx(styles.sectionTitle, anim.rise)} style={{ animationDelay: '.2s' }}>
        Wybierz tryb
      </h2>
      <div className={styles.modes}>
        {modes.map((mode, i) => (
          <ModeCard key={mode.to} {...mode} delay={0.25 + i * 0.05} />
        ))}
      </div>
    </div>
  );
}
