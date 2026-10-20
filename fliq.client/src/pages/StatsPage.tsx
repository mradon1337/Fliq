import { useState } from 'react';
import { Link } from 'react-router';
import { DailyChart, type ChartMetric } from '@/components/DailyChart';
import { GoalPicker } from '@/components/GoalPicker';
import { Button, Card, ProgressBar, Segmented } from '@/components/ui';
import { useWords } from '@/hooks/useWords';
import { deckWords, hardWordsDeck } from '@/lib/decks';
import { formatNumber, formatPercent, plural } from '@/lib/format';
import { wordPath } from '@/lib/words';
import { dailyGoal } from '@/lib/goal';
import { missCount } from '@/lib/mastery';
import { dailySeries, goalDays, levelProgress, totals } from '@/lib/stats';
import { bestStreak, currentStreak } from '@/lib/streak';
import { useWordProgress } from '@/progress/useWordProgress';
import styles from './StatsPage.module.css';

type Range = '7' | '30' | '90';

const ranges: ReadonlyArray<{ value: Range; label: string; name: string; during: string }> = [
  { value: '7', label: '7 dni', name: 'Ostatnie 7 dni', during: 'ostatnich 7 dni' },
  { value: '30', label: '30 dni', name: 'Ostatnie 30 dni', during: 'ostatnich 30 dni' },
  { value: '90', label: '90 dni', name: 'Ostatnie 90 dni', during: 'ostatnich 90 dni' },
];

const metrics: ReadonlyArray<{ value: ChartMetric; label: string }> = [
  { value: 'mastered', label: 'Zaliczone słowa' },
  { value: 'correct', label: 'Dobre odpowiedzi' },
];

/** Statystyki nauki: liczby z całej historii, wykres dzień po dniu, postęp w poziomach i najtrudniejsze słowa. */
export function StatsPage() {
  const words = useWords();
  const { progress } = useWordProgress();
  const [range, setRange] = useState<Range>('30');
  const [metric, setMetric] = useState<ChartMetric>('mastered');

  const all = totals(progress);
  const streak = currentStreak(progress.activity);
  const record = bestStreak(progress.activity);
  const days = Number(range);
  const series = dailySeries(progress, days);
  const goal = dailyGoal(progress);
  const inRange = series.reduce((sum, d) => sum + d[metric], 0);
  const reached = goalDays(progress, series);
  const levels = levelProgress(words, progress);
  const hardest = deckWords(hardWordsDeck, words, progress).slice(0, 5);
  const rangeInfo = ranges.find((r) => r.value === range) ?? ranges[1];
  const metricName = metrics.find((m) => m.value === metric)?.label ?? '';

  const empty = all.correct === 0 && all.mastered === 0;

  return (
    <div className={styles.page}>
      <title>Statystyki · Fliq</title>
      <h1 className={styles.title}>Statystyki</h1>

      {empty && (
        <Card tone="p3" enter="rise" className={styles.empty}>
          <p>Tu zobaczysz swoje postępy — zaliczone słowa, serię dni i skuteczność. Zacznij od pierwszej rundy.</p>
          <Button to="/quiz" variant="ink">
            Zagraj rundę
          </Button>
        </Card>
      )}

      <div className={styles.tiles}>
        <Card enter="rise" className={styles.tile}>
          <span className={styles.tileLabel}>Zaliczone słowa</span>
          <span className={styles.tileValue}>{formatNumber(all.mastered)}</span>
          <span className={styles.tileNote}>
            {all.inProgress > 0
              ? `i ${formatNumber(all.inProgress)} ${plural(all.inProgress, 'zaczęte', 'zaczęte', 'zaczętych')}`
              : 'z 10 000 w słowniku'}
          </span>
        </Card>
        <Card enter="rise" delay={0.05} className={styles.tile}>
          <span className={styles.tileLabel}>Seria dni</span>
          <span className={styles.tileValue}>{streak}</span>
          <span className={styles.tileNote}>
            {record > 0 ? `rekord: ${record} ${plural(record, 'dzień', 'dni', 'dni')}` : 'jeszcze bez serii'}
          </span>
        </Card>
        <Card enter="rise" delay={0.1} className={styles.tile}>
          <span className={styles.tileLabel}>Skuteczność</span>
          <span className={styles.tileValue}>{all.accuracy === null ? '—' : formatPercent(all.accuracy)}</span>
          <span className={styles.tileNote}>
            {formatNumber(all.correct)} dobrych, {formatNumber(all.mistakes)} {plural(all.mistakes, 'błąd', 'błędy', 'błędów')}
          </span>
        </Card>
        <Card enter="rise" delay={0.15} className={styles.tile}>
          <span className={styles.tileLabel}>Dni nauki</span>
          <span className={styles.tileValue}>{formatNumber(all.learningDays)}</span>
          <span className={styles.tileNote}>z co najmniej jedną dobrą odpowiedzią</span>
        </Card>
      </div>

      <section className={styles.section} aria-labelledby="dzien-po-dniu">
        <div className={styles.filters}>
          <h2 id="dzien-po-dniu" className={styles.sectionTitle}>
            Dzień po dniu
          </h2>
          <Segmented options={metrics} value={metric} onChange={setMetric} label="Co pokazać" />
          <Segmented options={ranges} value={range} onChange={setRange} label="Zakres" />
        </div>
        <Card enter="rise" delay={0.2} className={styles.chartCard}>
          <p className={styles.chartSummary}>
            <b>
              {metric === 'mastered'
                ? `${formatNumber(inRange)} ${plural(inRange, 'zaliczone słowo', 'zaliczone słowa', 'zaliczonych słów')}`
                : `${formatNumber(inRange)} ${plural(inRange, 'dobra odpowiedź', 'dobre odpowiedzi', 'dobrych odpowiedzi')}`}
            </b>{' '}
            w ciągu {rangeInfo?.during}
            {metric === 'mastered' && ` · cel dnia (${goal}) osiągnięty ${reached} ${plural(reached, 'raz', 'razy', 'razy')}`}
          </p>
          <DailyChart
            series={series}
            metric={metric}
            goal={metric === 'mastered' ? goal : undefined}
            label={`${metricName} — ${rangeInfo?.during}`}
          />
        </Card>
      </section>

      <div className={styles.columns}>
        <Card as="section" enter="rise" delay={0.25} className={styles.panel} aria-labelledby="poziomy">
          <h2 id="poziomy" className={styles.panelTitle}>
            Postęp w poziomach
          </h2>
          <ul className={styles.levels}>
            {levels.map((level) => (
              <li key={level.level} className={styles.level}>
                <span className={styles.levelName}>{level.level}</span>
                <ProgressBar
                  value={level.total > 0 ? level.mastered / level.total : 0}
                  height={10}
                  fillColor="var(--chart-bar)"
                  label={`Poziom ${level.level}: ${level.mastered} z ${level.total} słów`}
                  className={styles.levelBar}
                />
                <span className={styles.levelCount}>
                  {formatNumber(level.mastered)} / {formatNumber(level.total)}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card as="section" enter="rise" delay={0.3} className={styles.panel} aria-labelledby="najtrudniejsze">
          <h2 id="najtrudniejsze" className={styles.panelTitle}>
            Najczęściej mylone
          </h2>
          {hardest.length > 0 ? (
            <>
              <ol className={styles.hard}>
                {hardest.map((word) => {
                  const misses = missCount(progress, word.id);
                  return (
                    <li key={word.id}>
                      <Link to={wordPath(word)} className={styles.hardWord}>
                        <span>
                          <b lang="en">{word.en}</b> <span lang="pl">{word.pl}</span>
                        </span>
                        <span className={styles.hardCount}>
                          {misses} {plural(misses, 'pomyłka', 'pomyłki', 'pomyłek')}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
              <Button to="/trudne" variant="outline">
                Wszystkie trudne słowa
              </Button>
            </>
          ) : (
            <p className={styles.muted}>Bez pomyłek do poprawienia. Słowa, które pomylisz, pojawią się tutaj.</p>
          )}
        </Card>
      </div>

      <Card as="section" enter="rise" delay={0.35} className={styles.panel} aria-labelledby="cel">
        <h2 id="cel" className={styles.panelTitle}>
          Cel dnia
        </h2>
        <p className={styles.muted}>Ile nowych słów chcesz zaliczać dziennie. Słowo zaliczasz, trafiając je 3 razy z rzędu.</p>
        <GoalPicker />
      </Card>
    </div>
  );
}
