import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  fetchCurrentUser,
  fetchLoginConfig,
  loadServerProgress,
  logout,
  saveServerProgress,
  takeLoginResult,
  UnauthorizedError,
  type AccountUser,
  type LoginResult,
} from '@/lib/accountApi';
import { emptyProgress, mergeProgress, type WordProgress } from '@/lib/mastery';
import { parseProgress } from '@/progress/progressFormat';
import { useWordProgress } from '@/progress/useWordProgress';
import { ACCOUNT_STORAGE_KEY, AccountContext, type AccountStatus } from './accountContext';

/** Zmiany zbierane przez chwilę i zapisywane jednym żądaniem, a nie po każdej odpowiedzi w quizie. */
const SAVE_DELAY_MS = 2000;
/** Po błędzie sieci zapis i łączenie ponawiamy same, bez klikania. */
const RETRY_DELAY_MS = 30_000;

const LOGIN_MESSAGES: Record<Exclude<LoginResult, 'ok'>, string> = {
  anulowano: 'Logowanie anulowane — postęp dalej jest w tej przeglądarce.',
  blad: 'Nie udało się zalogować przez Google. Spróbuj ponownie.',
};

const SESSION_ENDED = 'Sesja wygasła — zaloguj się ponownie. Postęp jest w tej przeglądarce.';

function readStoredUser(): AccountUser | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    const user: unknown = raw ? JSON.parse(raw) : null;
    if (typeof user === 'object' && user !== null && 'id' in user && typeof user.id === 'string' && 'name' in user && typeof user.name === 'string') {
      const email = 'email' in user && typeof user.email === 'string' ? user.email : '';
      const picture = 'picture' in user && typeof user.picture === 'string' ? user.picture : undefined;
      return { id: user.id, name: user.name, email, picture };
    }
  } catch {
    // Uszkodzony wpis albo brak dostępu do localStorage — traktujemy jak brak zapamiętanego konta.
  }
  return null;
}

function storeUser(user: AccountUser | null) {
  try {
    if (user) localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(ACCOUNT_STORAGE_KEY);
  } catch {
    // Bez localStorage konto działa do odświeżenia strony.
  }
}

/**
 * Konto (logowanie przez Google) i zapis postępu na serwerze. Bez logowania postęp jest tylko w przeglądarce.
 * Sesję trzyma Fliq.Server w ciasteczku, więc po odświeżeniu czy na drugi dzień konto łączy się samo.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const { progress, replace } = useWordProgress();
  const [enabled, setEnabled] = useState(false);
  const [testMode, setTestMode] = useState(false);
  // Zapamiętane konto: od pierwszego renderu „łączę”, a nie mignięcie stanu niezalogowanego (np. w Lidze)
  const [user, setUser] = useState<AccountUser | null>(readStoredUser);
  const [status, setStatus] = useState<AccountStatus>(() => (user ? 'connecting' : 'signed-out'));
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Kiedy ponowić nieudany zapis (ms) — 0 = bez czekania. */
  const [retryAt, setRetryAt] = useState(0);

  /** Ostatnio zapisany na koncie stan — porównanie referencji mówi, czy są niezapisane zmiany. */
  const savedRef = useRef<WordProgress | null>(null);
  const progressRef = useRef(progress);
  const startedRef = useRef(false);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const endSession = useCallback((message: string | null) => {
    savedRef.current = null;
    setUser(null);
    setStatus('signed-out');
    setLastSavedAt(null);
    setError(message);
  }, []);

  /** Sprawdza sesję i łączy postęp z przeglądarki z tym z konta (nic nie przepada). */
  const connect = useCallback(async () => {
    const remembered = readStoredUser();
    setUser(remembered);
    setStatus('connecting');
    try {
      const current = await fetchCurrentUser();
      if (!current) {
        // Brak sesji: zwykły niezalogowany stan; komunikat tylko, jeśli konto było wcześniej połączone
        endSession(remembered ? SESSION_ENDED : null);
        return;
      }
      const remote = parseProgress(await loadServerProgress());
      // Inne konto niż ostatnio: postęp w przeglądarce należy do poprzedniego — nie mieszamy go z nowym
      const local = remembered && remembered.id !== current.id ? emptyProgress : progressRef.current;
      const merged = remote ? mergeProgress(local, remote) : local;
      // Zwykłe otwarcie strony bez nowych postępów nie musi nic zapisywać
      if (!remote || JSON.stringify(merged) !== JSON.stringify(remote)) await saveServerProgress(merged);
      savedRef.current = merged;
      replace(merged);
      setUser(current);
      storeUser(current);
      setLastSavedAt(Date.now());
      setError(null);
      setStatus('connected');
    } catch (cause) {
      if (cause instanceof UnauthorizedError) {
        endSession(SESSION_ENDED);
        return;
      }
      setStatus(remembered ? 'unavailable' : 'signed-out');
      setError(remembered ? 'Serwer chwilowo nie odpowiada — postęp zapisuje się w przeglądarce, spróbuję ponownie za chwilę.' : null);
    }
  }, [endSession, replace]);

  const save = useCallback(
    async (snapshot: WordProgress) => {
      setSaving(true);
      try {
        await saveServerProgress(snapshot);
        savedRef.current = snapshot;
        setLastSavedAt(Date.now());
        setError(null);
        setRetryAt(0);
      } catch (cause) {
        if (cause instanceof UnauthorizedError) {
          endSession(SESSION_ENDED);
          return;
        }
        setError('Nie udało się zapisać na koncie — spróbuję ponownie za chwilę.');
        setRetryAt(Date.now() + RETRY_DELAY_MS);
      } finally {
        setSaving(false);
      }
    },
    [endSession],
  );

  // Start: wynik powrotu z logowania, czy logowanie jest włączone i — jeśli jest sesja — połączenie bez klikania
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const result = takeLoginResult();
    void (async () => {
      const config = await fetchLoginConfig();
      if (!config.enabled) {
        endSession(null);
        return;
      }
      setEnabled(true);
      setTestMode(config.test);
      await connect();
      // Po connect(), bo udane połączenie czyści komunikaty
      if (result && result !== 'ok') setError(LOGIN_MESSAGES[result]);
    })();
  }, [connect, endSession]);

  // Serwer chwilowo niedostępny: kolejna próba sama, po chwili
  useEffect(() => {
    if (status !== 'unavailable') return;
    const timer = setTimeout(() => void connect(), RETRY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [status, connect]);

  // Każda zmiana postępu trafia na konto po chwili spokoju (po błędzie — po dłuższej przerwie)
  useEffect(() => {
    if (status !== 'connected' || progress === savedRef.current) return;
    const delay = Math.max(retryAt - Date.now(), SAVE_DELAY_MS);
    const timer = setTimeout(() => void save(progress), delay);
    return () => clearTimeout(timer);
  }, [status, progress, retryAt, save]);

  // Zamknięcie karty albo przejście do innej aplikacji: zapisz od razu, bez czekania na opóźnienie
  useEffect(() => {
    if (status !== 'connected') return;
    const onHide = () => {
      if (document.visibilityState === 'hidden' && progressRef.current !== savedRef.current) void save(progressRef.current);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [status, save]);

  const retry = useCallback(() => void connect(), [connect]);

  const signOut = useCallback(() => {
    if (status === 'unavailable' && !window.confirm('Serwer chwilowo nie odpowiada, więc ostatnie postępy mogą nie być zapisane na koncie. Wylogować i wyczyścić tę przeglądarkę?')) {
      return;
    }
    void (async () => {
      // Najpierw dopisz na konto to, co jeszcze czeka — po wylogowaniu przeglądarka zostanie wyczyszczona
      if (status === 'connected' && progressRef.current !== savedRef.current) await save(progressRef.current);
      try {
        await logout();
      } catch {
        // Serwer niedostępny — ciasteczko wygaśnie samo; lokalnie i tak kończymy sesję
      }
      storeUser(null);
      endSession(null);
      // Postęp należy do konta — kolejna osoba przy tym komputerze zaczyna od zera
      replace(emptyProgress);
    })();
  }, [status, save, endSession, replace]);

  const value = useMemo(
    () => ({ enabled, testMode, status, user, saving, lastSavedAt, error, signOut, retry }),
    [enabled, testMode, status, user, saving, lastSavedAt, error, signOut, retry],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
