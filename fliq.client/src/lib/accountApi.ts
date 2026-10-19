/*
 * Konto i postęp na serwerze (Fliq.Server): logowanie przez Google, sesja w ciasteczku HttpOnly,
 * postęp w bazie (/api/progress). Bez logowania aplikacja działa na postępie z przeglądarki.
 */

/** Wynik powrotu z logowania — serwer dopisuje go do adresu jako ?logowanie=… */
export type LoginResult = 'ok' | 'anulowano' | 'blad';

const LOGIN_PARAM = 'logowanie';

export interface AccountUser {
  id: string;
  name: string;
  email: string;
  picture?: string;
}

/** Sesja wygasła albo użytkownik się wylogował (np. w innej karcie). */
export class UnauthorizedError extends Error {
  constructor() {
    super('Sesja wygasła.');
    this.name = 'UnauthorizedError';
  }
}

export interface LoginConfig {
  /** Czy logowanie działa (Google albo konto testowe). */
  enabled: boolean;
  /** Konto testowe zamiast Google — tylko na serwerze deweloperskim bez kluczy Google. */
  test: boolean;
}

/** Jak można się zalogować. Brak serwera = logowanie wyłączone. */
export async function fetchLoginConfig(): Promise<LoginConfig> {
  try {
    const response = await fetch('/api/auth/config');
    if (!response.ok) return { enabled: false, test: false };
    const data = (await response.json()) as { enabled?: unknown; test?: unknown };
    return { enabled: data.enabled === true, test: data.test === true };
  } catch {
    return { enabled: false, test: false };
  }
}

/** Adres logowania przez Google; po zalogowaniu serwer wraca na `returnTo`. */
export function loginUrl(returnTo: string): string {
  return `/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
}

/** Odczytuje i usuwa z adresu wynik powrotu z logowania, żeby odświeżenie strony nie pokazało go ponownie. */
export function takeLoginResult(): LoginResult | null {
  const url = new URL(window.location.href);
  const result = url.searchParams.get(LOGIN_PARAM);
  if (result === null) return null;
  url.searchParams.delete(LOGIN_PARAM);
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  return result === 'ok' || result === 'anulowano' ? result : 'blad';
}

/** Zalogowany użytkownik albo `null`, gdy nie ma sesji. Rzuca, gdy serwer nie odpowiada. */
export async function fetchCurrentUser(): Promise<AccountUser | null> {
  const response = await fetch('/api/auth/me');
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Serwer odpowiedział błędem ${response.status}.`);
  const data = (await response.json()) as Partial<Record<keyof AccountUser, unknown>>;
  const text = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined);
  const id = text(data.id);
  if (!id) throw new Error('Serwer zwrócił nieoczekiwane dane konta.');
  return { id, name: text(data.name) ?? 'Konto Google', email: text(data.email) ?? '', picture: text(data.picture) };
}

export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' });
}

/** Postęp zapisany na koncie (niezweryfikowany JSON) albo `null`, gdy konto nie ma jeszcze zapisu. */
export async function loadServerProgress(): Promise<unknown> {
  const response = await fetch('/api/progress');
  if (response.status === 401) throw new UnauthorizedError();
  if (!response.ok) throw new Error(`Serwer odpowiedział błędem ${response.status}.`);
  const body = (await response.json()) as { data?: unknown };
  return body.data ?? null;
}

export async function saveServerProgress(progress: unknown): Promise<void> {
  const response = await fetch('/api/progress', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(progress),
  });
  if (response.status === 401) throw new UnauthorizedError();
  if (!response.ok) throw new Error(`Serwer odpowiedział błędem ${response.status}.`);
}
