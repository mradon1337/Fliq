import { useAccount } from '@/account/useAccount';
import styles from './AccountCard.module.css';

/** Wielokolorowe „G” wg wytycznych Google dla przycisków logowania. */
function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
}

/** Gdzie jest zapisywany postęp: w tej przeglądarce albo na koncie Google. Bez konfiguracji na serwerze karta się nie pokazuje. */
export function AccountCard() {
  const { enabled, status, user, saving, lastSavedAt, error, signIn, signOut, retry } = useAccount();
  if (!enabled) return null;

  // Przy starcie aplikacja sama sprawdza sesję — bez zapamiętanego konta wygląda to jak zwykły stan „niezalogowany”
  const signedIn = user !== null && status !== 'signed-out';
  const where =
    status === 'connected'
      ? saving
        ? 'Zapisuję na koncie Google…'
        : `Postęp na koncie Google${lastSavedAt ? ` · zapisano ${formatTime(lastSavedAt)}` : ''}`
      : status === 'unavailable'
        ? 'Konto chwilowo niedostępne — postęp czeka w przeglądarce.'
        : status === 'connecting' && signedIn
          ? 'Łączę z kontem Google…'
          : 'Postęp zapisywany w tej przeglądarce.';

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

      {!signedIn && (
        <button type="button" className={styles.google} onClick={signIn}>
          <GoogleLogo />
          Zaloguj przez Google
        </button>
      )}
      {signedIn && (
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
      )}
    </section>
  );
}
