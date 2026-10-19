import { useId, useState, type KeyboardEvent } from 'react';
import { plural } from '@/lib/format';
import type { DayStats } from '@/lib/stats';
import { cx } from '@/lib/cx';
import styles from './DailyChart.module.css';

export type ChartMetric = 'mastered' | 'correct';

const metricText: Record<ChartMetric, (n: number) => string> = {
  mastered: (n) => `${n} ${plural(n, 'zaliczone słowo', 'zaliczone słowa', 'zaliczonych słów')}`,
  correct: (n) => `${n} ${plural(n, 'dobra odpowiedź', 'dobre odpowiedzi', 'dobrych odpowiedzi')}`,
};

const WEEKDAYS = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'so'];

function parseDay(day: string): Date {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function shortDate(day: string): string {
  const date = parseDay(day);
  return `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function longDate(day: string): string {
  return `${WEEKDAYS[parseDay(day).getDay()]} ${shortDate(day)}`;
}

/** Zaokrągla górę osi do „ładnej” liczby: 7 → 8, 23 → 25, 140 → 150. */
function niceMax(value: number): number {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= value) ?? 10;
  return step * magnitude;
}

interface DailyChartProps {
  series: readonly DayStats[];
  metric: ChartMetric;
  /** Linia celu (tylko dla zaliczonych słów). */
  goal?: number;
  /** Opis wykresu dla czytników ekranu, np. „Zaliczone słowa w ostatnich 30 dniach”. */
  label: string;
}

/**
 * Słupki dzień po dniu. Jedna seria = jeden kolor, bez legendy (nazwę mówi tytuł karty).
 * Wartość dnia: najechanie albo strzałki na wykresie; wszystkie wartości także w tabeli pod spodem.
 */
export function DailyChart({ series, metric, goal, label }: DailyChartProps) {
  const values = series.map((d) => d[metric]);
  const peak = Math.max(...values, 0);
  const top = niceMax(Math.max(peak, goal ?? 0));
  const [active, setActive] = useState<number | null>(null);
  const tooltipId = useId();
  const dense = series.length > 14;
  const shown = active !== null ? series[active] : undefined;
  // Jedna etykieta przy słupku: najwyższa wartość (ostatnia z równych — najświeższa)
  const peakIndex = peak > 0 ? values.lastIndexOf(peak) : -1;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = series.length - 1;
    const moves: Record<string, number> = {
      ArrowLeft: Math.max((active ?? last + 1) - 1, 0),
      ArrowRight: Math.min((active ?? -1) + 1, last),
      Home: 0,
      End: last,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  };

  const xLabel = (i: number) => {
    const isLast = i === series.length - 1;
    if (isLast) return 'dziś';
    if (!dense) return WEEKDAYS[parseDay(series[i]?.day ?? '').getDay()];
    // Przy 30/90 dniach co tydzień / co miesiąc — od końca, żeby „dziś” zawsze miało miejsce
    const every = series.length > 40 ? 28 : 7;
    return (series.length - 1 - i) % every === 0 && series.length - 1 - i >= every / 2 ? shortDate(series[i]?.day ?? '') : '';
  };

  return (
    <div className={styles.chart}>
      <div
        className={styles.plot}
        role="group"
        aria-label={`${label}. Strzałki w lewo i prawo pokazują kolejne dni.`}
        aria-describedby={shown ? tooltipId : undefined}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        <div className={styles.grid} aria-hidden="true">
          {[1, 0.5, 0].map((f) => (
            <span key={f} className={styles.gridLine} style={{ bottom: `${f * 100}%` }}>
              <span className={styles.tick}>{Math.round(top * f)}</span>
            </span>
          ))}
          {goal !== undefined && goal > 0 && (
            <span className={styles.goalLine} style={{ bottom: `${(goal / top) * 100}%` }}>
              <span className={styles.goalLabel}>cel {goal}</span>
            </span>
          )}
        </div>

        <ol className={styles.bars} aria-hidden="true">
          {series.map((d, i) => {
            const value = d[metric];
            return (
              <li
                key={d.day}
                className={cx(styles.slot, i === active && styles.active)}
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
              >
                <span className={styles.bar} style={{ height: `${(value / top) * 100}%` }}>
                  {i === peakIndex && <span className={styles.peak}>{value}</span>}
                </span>
              </li>
            );
          })}
        </ol>

        {shown && active !== null && (
          <div
            id={tooltipId}
            role="status"
            className={styles.tooltip}
            // Przy brzegach podpowiedź przesuwa się do środka, żeby nie wychodziła poza kartę
            style={{
              left: `${((active + 0.5) / series.length) * 100}%`,
              transform: `translate(-${((active + 0.5) / series.length) * 100}%, -100%)`,
            }}
          >
            <b className={styles.tooltipValue}>{metricText[metric](shown[metric])}</b>
            <span className={styles.tooltipDay}>{active === series.length - 1 ? 'dzisiaj' : longDate(shown.day)}</span>
          </div>
        )}
      </div>

      <ol className={styles.axis} aria-hidden="true">
        {series.map((d, i) => (
          <li key={d.day} className={styles.axisLabel}>
            {xLabel(i)}
          </li>
        ))}
      </ol>

      <details className={styles.table}>
        <summary>Pokaż jako tabelę</summary>
        <table>
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr>
              <th scope="col">Dzień</th>
              <th scope="col">Zaliczone słowa</th>
              <th scope="col">Dobre odpowiedzi</th>
            </tr>
          </thead>
          <tbody>
            {[...series].reverse().map((d) => (
              <tr key={d.day}>
                <th scope="row">{longDate(d.day)}</th>
                <td>{d.mastered}</td>
                <td>{d.correct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
