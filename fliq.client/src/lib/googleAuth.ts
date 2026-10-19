/*
 * Logowanie przez Google przez Fliq.Server (Controllers/AuthController.cs): serwer trzyma refresh token
 * w zaszyfrowanym ciasteczku HttpOnly i wydaje przeglądarce krótkie tokeny dostępu. Przeglądarka używa ich
 * do profilu i do zapisu postępu na Dysku Google (lib/googleDrive.ts) — sesja trwa, dopóki się nie wylogujesz.
 */

/** Wynik powrotu z Google — serwer dopisuje go do adresu jako ?logowanie=… */
export type LoginResult = 'ok' | 'anulowano' | 'blad' | 'brak-dysku';

const LOGIN_PARAM = 'logowanie';

/** Czy serwer ma skonfigurowane logowanie. Brak serwera albo konfiguracji = logowanie ukryte. */
export async function isGoogleLoginEnabled(): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/config');
    if (!response.ok) return false;
    const data = (await response.json()) as { enabled?: unknown };
    return data.enabled === true;
  } catch {
    return false;
  }
}

/** Przechodzi do Google; po zalogowaniu serwer wraca na bieżącą stronę. Postęp czeka w localStorage. */
export function startGoogleLogin(): void {
  const here = window.location.pathname + window.location.search;
  window.location.assign(`/api/auth/google/start?returnTo=${encodeURIComponent(here)}`);
}

/** Odczytuje i usuwa z adresu wynik powrotu z Google, żeby odświeżenie strony nie pokazało go ponownie. */
export function takeLoginResult(): LoginResult | null {
  const url = new URL(window.location.href);
  const result = url.searchParams.get(LOGIN_PARAM);
  if (result === null) return null;
  url.searchParams.delete(LOGIN_PARAM);
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  return result === 'ok' || result === 'anulowano' || result === 'brak-dysku' ? result : 'blad';
}

export interface GoogleToken {
  accessToken: string;
  /** Znacznik czasu (ms), po którym token przestaje działać. */
  expiresAt: number;
}

/** Świeży token dostępu albo `null`, gdy nie ma sesji (niezalogowany, wylogowany, dostęp cofnięty). */
export async function fetchAccessToken(): Promise<GoogleToken | null> {
  const response = await fetch('/api/auth/token', { method: 'POST' });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Serwer logowania nie odpowiada. Postęp czeka w przeglądarce.');
  const data = (await response.json()) as { accessToken: string; expiresIn: number };
  return { accessToken: data.accessToken, expiresAt: Date.now() + data.expiresIn * 1000 };
}

export async function logoutGoogle(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' });
}

export interface GoogleUser {
  id: string;
  name: string;
  email: string;
  picture?: string;
}

export async function fetchGoogleUser(accessToken: string): Promise<GoogleUser> {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error('Nie udało się pobrać profilu Google.');
  const data = (await response.json()) as Partial<Record<'sub' | 'name' | 'email' | 'picture', unknown>>;
  const text = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined);
  const id = text(data.sub);
  if (!id) throw new Error('Google zwrócił nieoczekiwane dane profilu.');
  return { id, name: text(data.name) ?? text(data.email) ?? 'Konto Google', email: text(data.email) ?? '', picture: text(data.picture) };
}
