import { useState } from 'react';
import { GoalPicker } from '@/components/GoalPicker';
import { LeagueRow } from '@/components/LeagueRow';
import { ModeCard } from '@/components/ModeCard';
import { Button, Card, ProgressBar, ProgressRing, type IconName } from '@/components/ui';
import { league, userStats } from '@/data/mock';
import { useWordProgress } from '@/progress/useWordProgress';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { formatNumber, formatPercent, plural } from '@/lib/format';
import { goalStatus } from '@/lib/goal';
import { isMastered, nextToLearn } from '@/lib/mastery';
import { cefrLevel, learnableWords } from '@/lib/words';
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
  const words = useWords();
  const { progress } = useWordProgress();
  const miniLeague = league.slice(3, 6);

  const learnable = learnableWords(words);
  const totalWords = learnable.length;
  // Tylko słowa obecne w słowniku — zaliczenia usuniętych słów funkcyjnych (np. „and”) się nie liczą
  const learnedWords = learnable.filter((word) => isMastered(progress, word.id)).length;
  const mastered = totalWords > 0 ? learnedWords / totalWords : 0;
  // Poziom = poziom słowa, na którym użytkownik teraz jest na liście częstości
  const current = nextToLearn(learnable, progress);
  const level = current ? cefrLevel(current) : 'C1';

  const goal = goalStatus(progress);
  const [choosingGoal, setChoosingGoal] = useState(false);
  const wordsLeft = totalWords - learnedWords;

  return (
    <div className={styles.page}>
      <title>Start · Fliq</title>

      <div className={cx(styles.header, anim.rise)}>
        <div className={styles.greeting}>
          <span className={styles.hello}>Hej, gotowy na rundę?</span>
          <h1 className={styles.title}>
            {goal.reached ? 'Cel dnia zrobiony!' : `Dziś ${goal.left} ${plural(goal.left, 'słówko', 'słówka', 'słówek')} do celu`}
          </h1>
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
            <span className={styles.lead}>
              {formatNumber(wordsLeft)} {plural(wordsLeft, 'słówko', 'słówka', 'słówek')} przed Tobą
            </span>
            <span className={styles.muted}>
              Poziom {level} · {formatPercent(mastered)} opanowane
            </span>
          </div>
        </Card>

        <Card as="section" tone="p1" enter="rise" delay={0.1} className={styles.goal} aria-labelledby="cel-dnia">
          <div className={styles.goalHeader}>
            <h2 id="cel-dnia" className={styles.cardTitle}>
              Cel dnia
            </h2>
            <button
              type="button"
              className={styles.goalChange}
              aria-expanded={choosingGoal}
              aria-controls="wybor-celu"
              onClick={() => setChoosingGoal((open) => !open)}
            >
              {choosingGoal ? 'Gotowe' : 'Zmień'}
            </button>
          </div>
          <span className={styles.goalValue}>
            {goal.done}
            <span className={styles.goalTarget}>
              {' '}
              / {goal.target} {plural(goal.target, 'słowo', 'słowa', 'słów')}
            </span>
          </span>
          <ProgressBar
            value={goal.fraction}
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

      {choosingGoal && (
        <Card as="section" enter="rise" id="wybor-celu" className={styles.goalPicker} aria-labelledby="wybor-celu-tytul">
          <h2 id="wybor-celu-tytul" className={styles.cardTitle}>
            Ile słów chcesz zaliczać dziennie?
          </h2>
          <p className={styles.muted}>Słowo zaliczasz, trafiając je 3 razy z rzędu. Cel możesz zmienić w każdej chwili.</p>
          <GoalPicker onPicked={() => setChoosingGoal(false)} />
        </Card>
      )}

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
