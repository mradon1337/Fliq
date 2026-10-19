import { useLocation } from 'react-router';
import { useAccount } from '@/account/useAccount';
import { Button } from './ui';
import styles from './AccountCard.module.css';

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
}

/** Konto w panelu bocznym: gdzie zapisuje się postęp, a bez logowania — przejście do strony logowania. */
export function AccountCard() {
  const { status, user, saving, lastSavedAt, error, signOut, retry } = useAccount();
  const location = useLocation();

  // Przy starcie aplikacja sama sprawdza sesję — bez zapamiętanego konta wygląda to jak zwykły stan „niezalogowany”
  const signedIn = user !== null && status !== 'signed-out';
  const where =
    status === 'connected'
      ? saving
        ? 'Zapisuję na koncie…'
        : `Postęp na koncie${lastSavedAt ? ` · zapisano ${formatTime(lastSavedAt)}` : ''}`
      : status === 'unavailable'
        ? 'Serwer chwilowo niedostępny — postęp czeka w przeglądarce.'
        : status === 'connecting' && signedIn
          ? 'Łączę z kontem…'
          : 'Postęp zapisywany tylko w tej przeglądarce.';

  return (
    <section className={styles.card} aria-label="Konto i zapis postępu">
      {signedIn && (
        <div className={styles.user}>
          {user.picture ? (
            <img className={styles.avatar} src={user.picture} alt="" referrerPolicy="no-referrer" width={32} height={32} />
          ) : (
            <span className={styles.avatar} aria-hidden="true">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className={styles.identity}>
            <span className={styles.name}>{user.name}</span>
            {user.email && <span className={styles.email}>{user.email}</span>}
          </span>
        </div>
      )}

      <p className={styles.where} role="status">
        {where}
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {signedIn ? (
        <span className={styles.links}>
          {status === 'unavailable' && (
            <button type="button" className={styles.link} onClick={retry}>
              Spróbuj teraz
            </button>
          )}
          <button type="button" className={styles.link} onClick={signOut} disabled={status === 'connecting'}>
            Wyloguj
          </button>
        </span>
      ) : (
        // Strona logowania wraca potem tam, gdzie użytkownik był
        location.pathname !== '/logowanie' && (
          <Button variant="outline" to="/logowanie" state={{ from: location.pathname + location.search }} block>
            Zaloguj się
          </Button>
        )
      )}
    </section>
  );
}
