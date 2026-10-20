import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { LeagueRow } from '@/components/LeagueRow';
import { Button, Card, Icon } from '@/components/ui';
import { useLeague } from '@/hooks/useLeague';
import { cx } from '@/lib/cx';
import { plural } from '@/lib/format';
import { lastWeekMessage, leagueEntries, leagueTiers, tierOf, timeLeft, type LeagueStanding } from '@/lib/league';
import { XP_REWARD } from '@/lib/xp';
import anim from '@/styles/animations.module.css';
import tones from '@/styles/tones.module.css';
import styles from './LeaguePage.module.css';

export function LeaguePage() {
  const league = useLeague();
  const location = useLocation();

  return (
    <div className={styles.page}>
      <title>Liga · Fliq</title>

      {league.status === 'ready' ? (
        <Standing standing={league.standing} />
      ) : (
        <>
          <h1 className={cx(styles.title, anim.rise)}>Liga</h1>
          <Card as="section" enter="rise" className={styles.intro}>
            {league.status === 'signed-out' ? (
              <>
                <p className={styles.lead}>Co tydzień rywalizujesz z innymi uczącymi się o XP.</p>
                <p className={styles.muted}>
                  Najlepsi w grupie awansują do wyższej ligi, ostatni spadają. Liga jest dla zalogowanych — tak ranking
                  wie, kto jest kim, a Twój postęp jest na każdym urządzeniu.
                </p>
                {league.loginEnabled ? (
                  <Button to="/logowanie" state={{ from: location.pathname }} className={styles.introButton}>
                    Zaloguj się i dołącz
                  </Button>
                ) : (
                  <p className={styles.muted}>Logowanie jest chwilowo niedostępne.</p>
                )}
              </>
            ) : (
              <p className={styles.muted} role="status">
                {league.status === 'loading' ? 'Wczytuję ranking…' : 'Serwer chwilowo nie odpowiada — ranking pokażę, gdy wróci.'}
              </p>
            )}
          </Card>
          <TierLadder current={-1} />
          <Rules />
        </>
      )}
    </div>
  );
}

function Standing({ standing }: { standing: LeagueStanding }) {
  const tier = tierOf(standing.tier);
  const entries = leagueEntries(standing);
  const result = standing.lastWeek && lastWeekMessage(standing.lastWeek);
  const now = useNow();

  const info = [
    standing.promote > 0 && `Top ${standing.promote} awansuje`,
    standing.demote > 0 && `${standing.demote} ${plural(standing.demote, 'ostatnia osoba spada', 'ostatnie osoby spadają', 'ostatnich osób spada')}`,
    `koniec za ${timeLeft(standing.endsAt, now)}`,
  ].filter(Boolean);

  return (
    <>
      <div className={cx(styles.header, anim.rise)}>
        <span className={cx(styles.badge, tones[tier.tone])} aria-hidden="true">
          <Icon name="league" size={26} />
        </span>
        <div>
          <h1 className={styles.title}>{tier.name}</h1>
          <p className={styles.info}>{info.join(' · ')}</p>
        </div>
      </div>

      {result && (
        <Card as="section" tone={standing.lastWeek!.outcome > 0 ? 'mint' : 'surface'} enter="rise" className={styles.result}>
          <strong>{result.title}</strong>
          <span>{result.text}</span>
        </Card>
      )}

      {entries.length > 0 ? (
        <ol className={styles.board} aria-label={`Ranking: ${tier.name}`}>
          {entries.map((entry, i) => (
            <LeagueRow key={entry.position} entry={entry} delay={Math.min(i, 10) * 0.04} />
          ))}
        </ol>
      ) : (
        <Card as="section" enter="rise" className={styles.intro}>
          <p className={styles.lead}>Zdobądź pierwsze XP w tym tygodniu</p>
          <p className={styles.muted}>Pierwsza dobra odpowiedź zapisze Cię do grupy w {tier.locative}.</p>
          <Button to="/quiz" className={styles.introButton}>
            Zagraj rundę
          </Button>
        </Card>
      )}

      <TierLadder current={standing.tier} />
      <Rules />
    </>
  );
}

/** Wszystkie ligi od najniższej; bieżąca wyróżniona. */
function TierLadder({ current }: { current: number }) {
  return (
    <ol className={styles.ladder} aria-label="Ligi od najniższej">
      {leagueTiers.map((tier, i) => (
        <li key={tier.name} className={cx(styles.step, i === current && styles.current)} aria-current={i === current ? 'step' : undefined}>
          <span className={cx(styles.stepDot, tones[tier.tone])} aria-hidden="true">
            <Icon name="league" size={14} />
          </span>
          {tier.name.replace('Liga ', '')}
        </li>
      ))}
    </ol>
  );
}

function Rules() {
  return (
    <p className={styles.rules}>
      {XP_REWARD.quiz} XP za dobrą odpowiedź w quizie, {XP_REWARD.type} XP w „Wpisz sam”. Tydzień trwa od poniedziałku do
      niedzieli, w grupie jest do 30 osób. W rankingu inni widzą tylko Twoje imię z inicjałem nazwiska.
    </p>
  );
}

/** Bieżący czas odświeżany co minutę — do odliczania końca tygodnia. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
