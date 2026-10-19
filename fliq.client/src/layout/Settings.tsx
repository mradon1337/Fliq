import { Icon, Segmented, Toggle } from '@/components/ui';
import { useDirection } from '@/direction/useDirection';
import { canSpeak, type Accent } from '@/lib/speech';
import { useAccent } from '@/speech/useAccent';
import { useTheme } from '@/theme/useTheme';
import styles from './Settings.module.css';

const accents: ReadonlyArray<{ value: Accent; label: string; name: string }> = [
  { value: 'en-GB', label: 'UK', name: 'Brytyjska' },
  { value: 'en-US', label: 'US', name: 'Amerykańska' },
];

/** Kierunek nauki, wymowa i motyw — w panelu bocznym na komputerze i w arkuszu „Więcej” na telefonie. */
export function Settings() {
  const { theme, setTheme } = useTheme();
  const { accent, accentAvailable, setAccent } = useAccent();

  return (
    <>
      <div className={styles.settingRow}>
        <span className={styles.settingLabel}>
          <Icon name="swap" />
          Kierunek
        </span>
        <DirectionButton />
      </div>

      {canSpeak && (
        <div className={styles.settingRow}>
          <span className={styles.settingLabel} id="wymowa">
            <Icon name="speaker" />
            Wymowa
          </span>
          <Segmented options={accents} value={accent} onChange={setAccent} labelledBy="wymowa" />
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
    </>
  );
}

/** „EN → PL”: przełącza kierunek nauki jednym kliknięciem (także w górnym pasku na telefonie). */
export function DirectionButton({ className }: { className?: string }) {
  const { direction, toggleDirection } = useDirection();
  const [from, to] = direction === 'en-pl' ? ['EN', 'PL'] : ['PL', 'EN'];
  const label = direction === 'en-pl' ? 'z angielskiego na polski' : 'z polskiego na angielski';
  return (
    <button
      type="button"
      onClick={toggleDirection}
      aria-label={`Kierunek nauki: ${label}. Zmień kierunek`}
      className={className ? `${styles.direction} ${className}` : styles.direction}
    >
      {from}
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
      {to}
    </button>
  );
}
