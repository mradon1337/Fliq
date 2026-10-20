import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAccount } from '@/account/useAccount';
import { GoalPicker } from '@/components/GoalPicker';
import { LeagueRow } from '@/components/LeagueRow';
import { ModeCard } from '@/components/ModeCard';
import { SeoMeta } from '@/components/SeoMeta';
import { Button, Card, ProgressBar, ProgressRing, type IconName } from '@/components/ui';
import { userStats } from '@/data/mock';
import { useLeague } from '@/hooks/useLeague';
import { useWordProgress } from '@/progress/useWordProgress';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { formatNumber, formatPercent, plural } from '@/lib/format';
import { goalStatus } from '@/lib/goal';
import { aroundMe, leagueEntries, tierOf } from '@/lib/league';
import { isMastered, nextToLearn } from '@/lib/mastery';
import { homeMeta } from '@/lib/seo';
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
  const account = useAccount();
  const location = useLocation();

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
  // Pierwsza wizyta (także z wyszukiwarki): zamiast panelu powitanie z tym, czym jest Fliq i jak działa
  const newVisitor = learnedWords === 0 && Object.keys(progress.activity).length === 0;
  const loginButton = account.enabled && account.status === 'signed-out' && (
    <Button variant="outline" to="/logowanie" state={{ from: location.pathname }}>
      Zaloguj się
    </Button>
  );

  return (
    <div className={styles.page}>
      <SeoMeta meta={homeMeta} />

      {newVisitor ? (
        <Card as="section" enter="rise" className={styles.welcome} aria-labelledby="powitanie">
          <h1 id="powitanie" className={styles.title}>
            {formatNumber(totalWords)} angielskich słówek za darmo
          </h1>
          <p className={styles.welcomeLead}>
            Krótkie codzienne rundy po polsku: quiz, fiszki i wpisywanie. Bez rejestracji — postęp zapisuje się w tej
            przeglądarce.
          </p>
          <ol className={styles.steps} aria-label="Jak to działa">
            <li>
              <strong>Graj krótkie rundy</strong> — wybierz tłumaczenie z czterech albo wpisz je sam.
            </li>
            <li>
              <strong>Trafiaj 3 razy z rzędu</strong> — wtedy słowo jest zaliczone, a błąd zeruje licznik.
            </li>
            <li>
              <strong>Idź w górę listy</strong> — od najczęstszych słów (A2) do zaawansowanych (C1).
            </li>
          </ol>
          <div className={styles.actions}>
            <Button to="/quiz" size="lg">
              Zacznij — bez rejestracji
            </Button>
            {loginButton}
          </div>
        </Card>
      ) : (
        <div className={cx(styles.header, anim.rise)}>
          <div className={styles.greeting}>
            <span className={styles.hello}>Hej, gotowy na rundę?</span>
            <h1 className={styles.title}>
              {goal.reached ? 'Cel dnia zrobiony!' : `Dziś ${goal.left} ${plural(goal.left, 'słówko', 'słówka', 'słówek')} do celu`}
            </h1>
          </div>
          <div className={styles.actions}>
            {loginButton}
            <Button to="/quiz">Szybka runda</Button>
          </div>
        </div>
      )}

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

        <MiniLeague />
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

/** Karta ligi: miejsca wokół użytkownika, a bez logowania — zaproszenie. */
function MiniLeague() {
  const league = useLeague();
  const ready = league.status === 'ready' ? league.standing : null;
  const entries = ready ? aroundMe(leagueEntries(ready)) : [];

  return (
    <Card as="section" enter="rise" delay={0.15} className={styles.league} aria-labelledby="mini-liga">
      <h2 id="mini-liga" className={styles.cardTitle}>
        <Link to="/liga" className={styles.cardLink}>
          {ready ? tierOf(ready.tier).name : 'Liga'}
        </Link>
      </h2>
      {entries.length > 0 ? (
        <ol className={styles.leagueList}>
          {entries.map((entry) => (
            <LeagueRow key={entry.position} entry={entry} variant="mini" />
          ))}
        </ol>
      ) : (
        <p className={styles.muted}>
          {ready
            ? 'Zdobądź XP w tym tygodniu, a dołączysz do grupy i rankingu.'
            : league.status === 'signed-out'
              ? 'Co tydzień rywalizuj z innymi o XP — liga jest dla zalogowanych.'
              : league.status === 'loading'
                ? 'Wczytuję ranking…'
                : 'Ranking chwilowo niedostępny.'}
        </p>
      )}
    </Card>
  );
}
