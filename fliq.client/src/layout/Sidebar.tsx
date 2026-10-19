import { Link, NavLink } from 'react-router';
import { AccountCard } from '@/components/AccountCard';
import { StreakCard } from '@/components/StreakCard';
import { Icon, Toggle } from '@/components/ui';
import { useDirection } from '@/direction/useDirection';
import { cx } from '@/lib/cx';
import { canSpeak, type Accent } from '@/lib/speech';
import { useAccent } from '@/speech/useAccent';
import { useTheme } from '@/theme/useTheme';
import tones from '@/styles/tones.module.css';
import { navItems } from './navItems';
import styles from './Sidebar.module.css';

const accents: ReadonlyArray<{ value: Accent; label: string; name: string }> = [
  { value: 'en-GB', label: 'UK', name: 'Brytyjska' },
  { value: 'en-US', label: 'US', name: 'Amerykańska' },
];

export function Sidebar() {
  const { theme, setTheme } = useTheme();
  const { direction, toggleDirection } = useDirection();
  const [from, to] = direction === 'en-pl' ? ['EN', 'PL'] : ['PL', 'EN'];
  const directionLabel = direction === 'en-pl' ? 'z angielskiego na polski' : 'z polskiego na angielski';
  const { accent, accentAvailable, setAccent } = useAccent();

  return (
    <aside className={styles.aside}>
      <Link to="/" className={styles.logo} aria-label="Fliq — strona główna">
        fliq<span className={styles.logoDot}>.</span>
      </Link>

      <nav aria-label="Główna nawigacja" className={styles.nav}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => cx(styles.link, isActive && styles.active)}
          >
            <span className={cx(styles.dot, tones[item.tone])}>
              <Icon name={item.icon} size={16} />
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <StreakCard />

      <div className={styles.settingRow}>
        <span className={styles.settingLabel}>
          <Icon name="swap" />
          Kierunek
        </span>
        <button
          type="button"
          onClick={toggleDirection}
          aria-label={`Kierunek nauki: ${directionLabel}. Zmień kierunek`}
          className={styles.direction}
        >
          {from}
          <span className={styles.arrow} aria-hidden="true">
            →
          </span>
          {to}
        </button>
      </div>

      {canSpeak && (
        <div className={styles.settingRow}>
          <span className={styles.settingLabel} id="wymowa">
            <Icon name="speaker" />
            Wymowa
          </span>
          <div role="group" aria-labelledby="wymowa" className={styles.segmented}>
            {accents.map(({ value, label, name }) => (
              <button
                key={value}
                type="button"
                aria-pressed={accent === value}
                aria-label={name}
                onClick={() => setAccent(value)}
                className={cx(styles.segment, accent === value && styles.segmentOn)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {canSpeak && !accentAvailable && (
        <p className={styles.settingHint}>
          Ta przeglądarka nie ma głosu {accent === 'en-GB' ? 'brytyjskiego' : 'amerykańskiego'} — czytam innym angielskim.
        </p>
      )}

      <div className={styles.settingRow}>
        <span className={styles.settingLabel}>
          <Icon name="moon" />
          Tryb ciemny
        </span>
        <Toggle label="Tryb ciemny" checked={theme === 'dark'} onChange={(on) => setTheme(on ? 'dark' : 'light')} />
      </div>

      <AccountCard />
    </aside>
  );
}
