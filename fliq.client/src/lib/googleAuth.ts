/*
 * Logowanie przez Google bez własnego backendu: Google Identity Services wydaje token dostępu (ważny ~1 h)
 * z dostępem do profilu i do ukrytego folderu aplikacji na Dysku Google (zapis postępu, lib/googleDrive.ts).
 */

/** Client ID z fliq.client/.env.local — bez niego logowanie jest wyłączone, a aplikacja działa jak dotąd. */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || undefined;

export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const SCOPES = `openid email profile ${DRIVE_APPDATA_SCOPE}`;

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

export class GoogleAuthError extends Error {
  /** `true`, gdy użytkownik sam przerwał (zamknął okno) — nie pokazujemy wtedy błędu. */
  readonly cancelled: boolean;

  constructor(message: string, cancelled = false) {
    super(message);
    this.name = 'GoogleAuthError';
    this.cancelled = cancelled;
  }
}

let gisPromise: Promise<typeof google.accounts.oauth2> | undefined;

/** Skrypt Google ładowany dopiero przy pierwszym logowaniu, żeby nie spowalniał startu aplikacji. */
function loadGoogleIdentity(): Promise<typeof google.accounts.oauth2> {
  gisPromise ??= new Promise<typeof google.accounts.oauth2>((resolve, reject) => {
    const ready = () => window.google?.accounts?.oauth2;
    const existing = ready();
    if (existing) return resolve(existing);
    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const oauth2 = ready();
      if (oauth2) resolve(oauth2);
      else reject(new GoogleAuthError('Nie udało się uruchomić logowania Google.'));
    };
    script.onerror = () => reject(new GoogleAuthError('Nie udało się połączyć z Google. Sprawdź internet.'));
    document.head.append(script);
  }).catch((error: unknown) => {
    gisPromise = undefined;
    throw error;
  });
  return gisPromise;
}

export interface GoogleToken {
  accessToken: string;
  /** Znacznik czasu (ms), po którym token przestaje działać. */
  expiresAt: number;
}

/**
 * Otwiera okno Google i zwraca token. Musi być wywołane z kliknięcia — inaczej przeglądarka zablokuje okno.
 * `hint` (e-mail) przy ponownym łączeniu pomija wybór konta, jeśli zgoda została już udzielona.
 */
export async function requestGoogleToken(clientId: string, hint?: string): Promise<GoogleToken> {
  const oauth2 = await loadGoogleIdentity();
  return new Promise<GoogleToken>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      callback: (response) => {
        if (response.error) {
          reject(new GoogleAuthError(response.error_description ?? 'Google odrzucił logowanie.', response.error === 'access_denied'));
          return;
        }
        if (!response.scope.split(' ').includes(DRIVE_APPDATA_SCOPE)) {
          reject(new GoogleAuthError('Bez zgody na dostęp do Dysku Google nie zapiszę postępu na koncie. Zaloguj się ponownie i zaznacz tę zgodę.'));
          return;
        }
        resolve({ accessToken: response.access_token, expiresAt: Date.now() + response.expires_in * 1000 });
      },
      error_callback: (error) => {
        const cancelled = error.type === 'popup_closed';
        reject(
          new GoogleAuthError(
            error.type === 'popup_failed_to_open' ? 'Przeglądarka zablokowała okno logowania — zezwól na wyskakujące okna.' : 'Logowanie przerwane.',
            cancelled,
          ),
        );
      },
    });
    client.requestAccessToken(hint ? { prompt: '', hint } : undefined);
  });
}

export function revokeGoogleToken(accessToken: string): void {
  window.google?.accounts?.oauth2?.revoke(accessToken);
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
  if (!response.ok) throw new GoogleAuthError('Nie udało się pobrać profilu Google.');
  const data = (await response.json()) as Partial<Record<'sub' | 'name' | 'email' | 'picture', unknown>>;
  const text = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined);
  const id = text(data.sub);
  if (!id) throw new GoogleAuthError('Google zwrócił nieoczekiwane dane profilu.');
  return { id, name: text(data.name) ?? text(data.email) ?? 'Konto Google', email: text(data.email) ?? '', picture: text(data.picture) };
}
