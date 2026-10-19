import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  fetchAccessToken,
  fetchGoogleUser,
  isGoogleLoginEnabled,
  logoutGoogle,
  startGoogleLogin,
  takeLoginResult,
  type GoogleToken,
  type GoogleUser,
  type LoginResult,
} from '@/lib/googleAuth';
import { DriveUnauthorizedError, findProgressFile, readProgressFile, writeProgressFile } from '@/lib/googleDrive';
import { emptyProgress, mergeProgress, type WordProgress } from '@/lib/mastery';
import { parseProgress } from '@/progress/progressFormat';
import { useWordProgress } from '@/progress/useWordProgress';
import { ACCOUNT_STORAGE_KEY, AccountContext, type AccountStatus } from './accountContext';

/** Zmiany zbierane przez chwilę i zapisywane jednym żądaniem, a nie po każdej odpowiedzi w quizie. */
const SAVE_DELAY_MS = 2000;
/** Po błędzie sieci zapis i łączenie ponawiamy same, bez klikania. */
const RETRY_DELAY_MS = 30_000;
/** Token odświeżamy chwilę przed końcem ważności, żeby nie trafić na odmowę w trakcie zapisu. */
const TOKEN_MARGIN_MS = 60_000;

const LOGIN_MESSAGES: Record<Exclude<LoginResult, 'ok'>, string> = {
  anulowano: 'Logowanie anulowane — postęp dalej jest w tej przeglądarce.',
  blad: 'Nie udało się zalogować przez Google. Spróbuj ponownie.',
  'brak-dysku': 'Bez zgody na dostęp do Dysku Google nie zapiszę postępu na koncie. Zaloguj się ponownie i zaznacz tę zgodę.',
};

const SESSION_ENDED = 'Sesja Google wygasła — zaloguj się ponownie. Postęp jest w tej przeglądarce.';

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
    // Uszkodzony wpis albo brak dostępu do localStorage — traktujemy jak brak zapamiętanego konta.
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
 * Sesję trzyma Fliq.Server w ciasteczku, więc po odświeżeniu czy na drugi dzień konto łączy się samo.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const { progress, replace } = useWordProgress();
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<AccountStatus>('signed-out');
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Kiedy ponowić nieudany zapis (ms) — 0 = bez czekania. */
  const [retryAt, setRetryAt] = useState(0);

  const tokenRef = useRef<GoogleToken | null>(null);
  const fileIdRef = useRef<string | undefined>(undefined);
  /** Ostatnio zapisany na koncie stan — porównanie referencji mówi, czy są niezapisane zmiany. */
  const savedRef = useRef<WordProgress | null>(null);
  const progressRef = useRef(progress);
  const startedRef = useRef(false);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const getToken = useCallback(async (): Promise<string | null> => {
    const current = tokenRef.current;
    if (current && current.expiresAt - TOKEN_MARGIN_MS > Date.now()) return current.accessToken;
    tokenRef.current = await fetchAccessToken();
    return tokenRef.current?.accessToken ?? null;
  }, []);

  /** Operacja na Dysku z tokenem; odrzucony token odświeża raz i ponawia. `null` = nie ma już sesji. */
  const withDrive = useCallback(
    async <T,>(run: (accessToken: string) => Promise<T>): Promise<T | null> => {
      for (let attempt = 0; attempt < 2; attempt++) {
        const token = await getToken();
        if (!token) return null;
        try {
          return await run(token);
        } catch (cause) {
          if (!(cause instanceof DriveUnauthorizedError) || attempt > 0) throw cause;
          tokenRef.current = null;
        }
      }
      return null;
    },
    [getToken],
  );

  const endSession = useCallback((message: string | null) => {
    tokenRef.current = null;
    fileIdRef.current = undefined;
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
      const synced = await withDrive(async (accessToken) => {
        const profile = await fetchGoogleUser(accessToken);
        const fileId = await findProgressFile(accessToken);
        const remote = fileId ? parseProgress(await readProgressFile(accessToken, fileId)) : null;
        // Inne konto niż ostatnio: postęp w przeglądarce należy do poprzedniego — nie mieszamy go z nowym
        const local = remembered && remembered.id !== profile.id ? emptyProgress : progressRef.current;
        const merged = remote ? mergeProgress(local, remote) : local;
        // Zwykłe otwarcie strony bez nowych postępów nie musi nic zapisywać na Dysku
        const unchanged = fileId !== undefined && remote !== null && JSON.stringify(merged) === JSON.stringify(remote);
        return { profile, merged, fileId: unchanged ? fileId : await writeProgressFile(accessToken, merged, fileId) };
      });
      if (!synced) {
        // Brak sesji: zwykły niezalogowany stan; komunikat tylko, jeśli konto było wcześniej połączone
        endSession(remembered ? SESSION_ENDED : null);
        return;
      }
      fileIdRef.current = synced.fileId;
      savedRef.current = synced.merged;
      replace(synced.merged);
      setUser(synced.profile);
      storeUser(synced.profile);
      setLastSavedAt(Date.now());
      setError(null);
      setStatus('connected');
    } catch {
      setStatus(remembered ? 'unavailable' : 'signed-out');
      setError('Nie udało się połączyć z kontem Google — postęp zapisuje się w przeglądarce, spróbuję ponownie za chwilę.');
    }
  }, [withDrive, endSession, replace]);

  const save = useCallback(
    async (snapshot: WordProgress) => {
      setSaving(true);
      try {
        const fileId = await withDrive((accessToken) => writeProgressFile(accessToken, snapshot, fileIdRef.current));
        if (fileId === null) {
          endSession(SESSION_ENDED);
          return;
        }
        fileIdRef.current = fileId;
        savedRef.current = snapshot;
        setLastSavedAt(Date.now());
        setError(null);
        setRetryAt(0);
      } catch {
        setError('Nie udało się zapisać na koncie Google — spróbuję ponownie za chwilę.');
        setRetryAt(Date.now() + RETRY_DELAY_MS);
      } finally {
        setSaving(false);
      }
    },
    [withDrive, endSession],
  );

  // Start: wynik powrotu z Google, czy logowanie jest włączone, a jeśli jest sesja — połącz bez klikania
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const result = takeLoginResult();
    void (async () => {
      if (!(await isGoogleLoginEnabled())) return;
      setEnabled(true);
      await connect();
      // Po connect(), bo udane połączenie czyści komunikaty
      if (result && result !== 'ok') setError(LOGIN_MESSAGES[result]);
    })();
  }, [connect]);

  // Konto chwilowo niedostępne: kolejna próba sama, po chwili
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

  const signIn = useCallback(() => startGoogleLogin(), []);

  const retry = useCallback(() => void connect(), [connect]);

  const signOut = useCallback(() => {
    if (status === 'unavailable' && !window.confirm('Konto Google jest chwilowo niedostępne, więc ostatnie postępy mogą nie być na nim zapisane. Wylogować i wyczyścić tę przeglądarkę?')) {
      return;
    }
    void (async () => {
      // Najpierw dopisz na konto to, co jeszcze czeka — po wylogowaniu przeglądarka zostanie wyczyszczona
      if (status === 'connected' && progressRef.current !== savedRef.current) await save(progressRef.current);
      try {
        await logoutGoogle();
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
    () => ({ enabled, status, user, saving, lastSavedAt, error, signIn, signOut, retry }),
    [enabled, status, user, saving, lastSavedAt, error, signIn, signOut, retry],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
