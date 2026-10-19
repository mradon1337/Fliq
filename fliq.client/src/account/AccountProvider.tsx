import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { fetchGoogleUser, GOOGLE_CLIENT_ID, GoogleAuthError, requestGoogleToken, revokeGoogleToken, type GoogleToken, type GoogleUser } from '@/lib/googleAuth';
import { DriveUnauthorizedError, findProgressFile, readProgressFile, writeProgressFile } from '@/lib/googleDrive';
import { emptyProgress, mergeProgress, type WordProgress } from '@/lib/mastery';
import { parseProgress } from '@/progress/progressFormat';
import { useWordProgress } from '@/progress/useWordProgress';
import { ACCOUNT_STORAGE_KEY, AccountContext, type AccountStatus } from './accountContext';

/** Zmiany zbierane przez chwilę i zapisywane jednym żądaniem, a nie po każdej odpowiedzi w quizie. */
const SAVE_DELAY_MS = 2000;

function readStoredUser(): GoogleUser | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    const user: unknown = raw ? JSON.parse(raw) : null;
    if (typeof user === 'object' && user !== null && 'id' in user && typeof user.id === 'string' && 'name' in user && typeof user.name === 'string') {
      const email = 'email' in user && typeof user.email === 'string' ? user.email : '';
      const picture = 'picture' in user && typeof user.picture === 'string' ? user.picture : undefined;
      return { id: user.id, name: user.name, email, picture };
    }
  } catch {
    // Uszkodzony wpis albo brak dostępu do localStorage — traktujemy jak niezalogowanego.
  }
  return null;
}

function storeUser(user: GoogleUser | null) {
  try {
    if (user) localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(ACCOUNT_STORAGE_KEY);
  } catch {
    // Bez localStorage konto działa do odświeżenia strony.
  }
}

/**
 * Logowanie przez Google i zapis postępu na koncie (Dysk Google). Bez logowania postęp jest tylko w przeglądarce.
 * Po zalogowaniu przeglądarka trzyma kopię roboczą, a każda zmiana trafia na konto z krótkim opóźnieniem.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const { progress, replace } = useWordProgress();
  const [user, setUser] = useState(readStoredUser);
  // Zapamiętane konto po odświeżeniu: token Google nie przetrwał, więc trzeba połączyć się ponownie
  const [status, setStatus] = useState<AccountStatus>(() => (user ? 'reconnect' : 'signed-out'));
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const tokenRef = useRef<GoogleToken | null>(null);
  const fileIdRef = useRef<string | undefined>(undefined);
  /** Ostatnio zapisany na koncie stan — porównanie referencji mówi, czy są niezapisane zmiany. */
  const savedRef = useRef<WordProgress | null>(null);
  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const handleError = useCallback((cause: unknown) => {
    if (cause instanceof DriveUnauthorizedError) {
      tokenRef.current = null;
      setStatus('reconnect');
      return;
    }
    if (cause instanceof GoogleAuthError && cause.cancelled) return;
    setError(cause instanceof Error ? cause.message : 'Coś poszło nie tak przy zapisie na koncie Google.');
  }, []);

  const save = useCallback(
    async (snapshot: WordProgress) => {
      const token = tokenRef.current;
      if (!token) return;
      if (Date.now() >= token.expiresAt) {
        tokenRef.current = null;
        setStatus('reconnect');
        return;
      }
      setSaving(true);
      try {
        fileIdRef.current = await writeProgressFile(token.accessToken, snapshot, fileIdRef.current);
        savedRef.current = snapshot;
        setLastSavedAt(Date.now());
        setError(null);
      } catch (cause) {
        handleError(cause);
      } finally {
        setSaving(false);
      }
    },
    [handleError],
  );

  const signIn = useCallback(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const clientId = GOOGLE_CLIENT_ID;
    const remembered = user;
    setStatus('connecting');
    setError(null);
    void (async () => {
      try {
        const token = await requestGoogleToken(clientId, remembered?.email || undefined);
        const profile = await fetchGoogleUser(token.accessToken);
        const fileId = await findProgressFile(token.accessToken);
        const remote = fileId ? parseProgress(await readProgressFile(token.accessToken, fileId)) : null;
        // Inne konto niż zapamiętane: postęp w przeglądarce należy do poprzedniego — nie mieszamy go z nowym
        const local = remembered && remembered.id !== profile.id ? emptyProgress : progressRef.current;
        const merged = remote ? mergeProgress(local, remote) : local;
        fileIdRef.current = await writeProgressFile(token.accessToken, merged, fileId);
        tokenRef.current = token;
        savedRef.current = merged;
        replace(merged);
        setUser(profile);
        storeUser(profile);
        setLastSavedAt(Date.now());
        setStatus('connected');
      } catch (cause) {
        setStatus(remembered ? 'reconnect' : 'signed-out');
        handleError(cause);
      }
    })();
  }, [user, replace, handleError]);

  const signOut = useCallback(() => {
    if (status === 'reconnect' && !window.confirm('Sesja Google wygasła, więc ostatnie postępy mogą nie być zapisane na koncie. Wylogować i wyczyścić tę przeglądarkę?')) {
      return;
    }
    void (async () => {
      // Najpierw dopisz na konto to, co jeszcze czeka — po wylogowaniu przeglądarka zostanie wyczyszczona
      if (status === 'connected' && progressRef.current !== savedRef.current) await save(progressRef.current);
      if (tokenRef.current) revokeGoogleToken(tokenRef.current.accessToken);
      tokenRef.current = null;
      fileIdRef.current = undefined;
      savedRef.current = null;
      setUser(null);
      storeUser(null);
      setStatus('signed-out');
      setError(null);
      setLastSavedAt(null);
      // Postęp należy do konta — kolejna osoba przy tym komputerze zaczyna od zera
      replace(emptyProgress);
    })();
  }, [status, save, replace]);

  // Każda zmiana postępu trafia na konto po chwili spokoju
  useEffect(() => {
    if (status !== 'connected' || progress === savedRef.current) return;
    const timer = setTimeout(() => void save(progress), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [status, progress, save]);

  // Token Google żyje ok. godziny — potem trzeba połączyć się ponownie
  useEffect(() => {
    const token = tokenRef.current;
    if (status !== 'connected' || !token) return;
    const timer = setTimeout(() => {
      tokenRef.current = null;
      setStatus('reconnect');
    }, Math.max(token.expiresAt - Date.now(), 0));
    return () => clearTimeout(timer);
  }, [status]);

  // Zamknięcie karty albo przejście do innej aplikacji: zapisz od razu, bez czekania na opóźnienie
  useEffect(() => {
    if (status !== 'connected') return;
    const onHide = () => {
      if (document.visibilityState === 'hidden' && progressRef.current !== savedRef.current) void save(progressRef.current);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [status, save]);

  const value = useMemo(
    () => ({ enabled: GOOGLE_CLIENT_ID !== undefined, status, user, saving, lastSavedAt, error, signIn, signOut }),
    [status, user, saving, lastSavedAt, error, signIn, signOut],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
