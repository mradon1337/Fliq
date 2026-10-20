import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useWords } from '@/hooks/useWords';
import { XP_REWARD } from '@/lib/xp';
import { cx } from '@/lib/cx';
import { plural } from '@/lib/format';
import { goalStatus } from '@/lib/goal';
import { todayKey } from '@/lib/mastery';
import { correctOn, currentStreak, isActiveDay, STREAK_MIN_CORRECT } from '@/lib/streak';
import { findWord, wordPath } from '@/lib/words';
import { useWordProgress } from '@/progress/useWordProgress';
import type { RoundAnswer } from '@/types/models';
import anim from '@/styles/animations.module.css';
import { Button, Card } from './ui';
import styles from './RoundSummary.module.css';

interface RoundSummaryProps {
  results: readonly RoundAnswer[];
  onAgain: () => void;
}

function verdict(fraction: number): { title: string; text: string } {
  if (fraction >= 0.9) return { title: 'Ale runda!', text: 'Jesteś w formie.' };
  if (fraction >= 0.7) return { title: 'Dobra robota!', text: 'Tak trzymaj.' };
  if (fraction >= 0.5) return { title: 'Nieźle!', text: 'Powtórz słowa poniżej i lecimy dalej.' };
  return { title: 'Trudna runda', text: 'Każda runda się liczy — słowa z błędami jeszcze wrócą.' };
}

/** Najdłuższa seria dobrych odpowiedzi z rzędu w rundzie. */
function longestRun(results: readonly RoundAnswer[]): number {
  let best = 0;
  let run = 0;
  for (const r of results) {
    run = r.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Każde słowo raz, w kolejności pierwszego wystąpienia. */
function unique(results: readonly RoundAnswer[]): RoundAnswer[] {
  const seen = new Set<string>();
  return results.filter((r) => !seen.has(r.id) && seen.add(r.id));
}

/** Podsumowanie po rundzie quizu (makieta design/project/Result). */
export function RoundSummary({ results, onAgain }: RoundSummaryProps) {
  const { progress } = useWordProgress();
  const words = useWords();
  const { activity } = progress;
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Ekran podmienia quiz — przenieś fokus na wynik, żeby czytnik ekranu go odczytał
  useEffect(() => titleRef.current?.focus(), []);

  const total = results.length;
  const correct = results.filter((r) => r.correct).length;
  const { title, text } = verdict(total > 0 ? correct / total : 0);
  const mastered = unique(results.filter((r) => r.mastered));
  // Do powtórki tylko słowa, które w tej rundzie nie zostały ostatecznie zaliczone
  const masteredIds = new Set(mastered.map((r) => r.id));
  const toRepeat = unique(results.filter((r) => !r.correct && !masteredIds.has(r.id)));

  const today = todayKey();
  const streakDays = currentStreak(activity, today);
  const left = STREAK_MIN_CORRECT - correctOn(activity, today);
  const streakLine = isActiveDay(activity, today)
    ? `Dzień zaliczony — seria: ${streakDays} ${plural(streakDays, 'dzień', 'dni', 'dni')}`
    : `Do zaliczenia dnia brakuje ${left} ${plural(left, 'dobrej odpowiedzi', 'dobrych odpowiedzi', 'dobrych odpowiedzi')}`;

  const goal = goalStatus(progress, today);
  const goalLine = goal.reached
    ? `Cel dnia zrobiony: ${goal.done} ${plural(goal.done, 'słowo', 'słowa', 'słów')} zaliczone dzisiaj`
    : `Do celu dnia: jeszcze ${goal.left} ${plural(goal.left, 'słowo', 'słowa', 'słów')} (${goal.done}/${goal.target})`;

  const pathOf = (id: string) => {
    const word = findWord(words, id);
    return word ? wordPath(word) : '/slowka';
  };
  const wordChips = (list: readonly RoundAnswer[]) => (
    <ul className={styles.chips}>
      {list.map((r) => (
        <li key={r.id}>
          <Link to={pathOf(r.id)} className={styles.chip}>
            <b lang={r.lang}>{r.prompt}</b> <span lang={r.answerLang}>{r.answer}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.page}>
      <title>Podsumowanie rundy · Fliq</title>

      <Card tone="p4" enter="cardIn" className={styles.hero}>
        <span className={styles.score}>
          {correct}/{total}
        </span>
        <span className={styles.scoreLabel}>{plural(correct, 'trafienie', 'trafienia', 'trafień')}</span>
        <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
          {title}
        </h1>
        <p>{text}</p>
      </Card>

      <div className={styles.stats}>
        <Card enter="rise" delay={0.1} className={styles.stat}>
          <span className={styles.statValue}>+{correct * XP_REWARD.quiz}</span>
          <span className={styles.statLabel}>XP</span>
        </Card>
        <Card enter="rise" delay={0.15} className={styles.stat}>
          <span className={styles.statValue}>{longestRun(results)}x</span>
          <span className={styles.statLabel}>najdłuższa seria</span>
        </Card>
        <Card enter="rise" delay={0.2} className={styles.stat}>
          <span className={styles.statValue}>+{mastered.length}</span>
          <span className={styles.statLabel}>{plural(mastered.length, 'zaliczone słowo', 'zaliczone słowa', 'zaliczonych słów')}</span>
        </Card>
      </div>

      <p className={cx(styles.streak, anim.rise)}>
        {goalLine}
        <br />
        {streakLine}
      </p>

      {toRepeat.length > 0 && (
        <Card as="section" className={styles.section} aria-labelledby="do-powtorki">
          <h2 id="do-powtorki" className={styles.sectionTitle}>
            Do powtórki
          </h2>
          {wordChips(toRepeat)}
        </Card>
      )}

      {mastered.length > 0 && (
        <Card as="section" className={styles.section} aria-labelledby="zaliczone">
          <h2 id="zaliczone" className={styles.sectionTitle}>
            Zaliczone w tej rundzie
          </h2>
          {wordChips(mastered)}
        </Card>
      )}

      <div className={styles.actions}>
        <Button size="lg" onClick={onAgain}>
          Jeszcze jedna runda
        </Button>
        <Button variant="outline" size="lg" to="/">
          Wróć do startu
        </Button>
      </div>
    </div>
  );
}
