import { createContext } from 'react';
import type { GoogleUser } from '@/lib/googleAuth';

/**
 * - `signed-out` — postęp tylko w tej przeglądarce,
 * - `connecting` — trwa logowanie albo pierwsza synchronizacja,
 * - `connected` — postęp zapisuje się na koncie Google,
 * - `reconnect` — konto zapamiętane, ale sesja Google wygasła; postęp czeka w przeglądarce.
 */
export type AccountStatus = 'signed-out' | 'connecting' | 'connected' | 'reconnect';

export interface AccountContextValue {
  /** `false`, gdy brak Client ID — logowanie jest wtedy ukryte. */
  enabled: boolean;
  status: AccountStatus;
  user: GoogleUser | null;
  saving: boolean;
  /** Kiedy ostatnio zapisano postęp na koncie (ms). */
  lastSavedAt: number | null;
  error: string | null;
  /** Logowanie i ponowne łączenie — wywoływać z kliknięcia (okno Google). */
  signIn: () => void;
  signOut: () => void;
}

export const AccountContext = createContext<AccountContextValue | null>(null);

/** Zapamiętane konto (imię, e-mail, zdjęcie) — żeby po odświeżeniu wiedzieć, z kim się połączyć. */
export const ACCOUNT_STORAGE_KEY = 'fliq-account';
