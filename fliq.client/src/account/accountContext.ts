import { createContext } from 'react';
import type { GoogleUser } from '@/lib/googleAuth';

/**
 * - `signed-out` — postęp tylko w tej przeglądarce,
 * - `connecting` — sprawdzanie sesji albo synchronizacja z kontem,
 * - `connected` — postęp zapisuje się na koncie Google,
 * - `unavailable` — sesja jest, ale serwer albo Google chwilowo nie odpowiadają; postęp czeka w przeglądarce.
 */
export type AccountStatus = 'signed-out' | 'connecting' | 'connected' | 'unavailable';

export interface AccountContextValue {
  /** `false`, gdy serwer nie ma skonfigurowanego logowania — przycisk jest wtedy ukryty. */
  enabled: boolean;
  status: AccountStatus;
  user: GoogleUser | null;
  saving: boolean;
  /** Kiedy ostatnio zapisano postęp na koncie (ms). */
  lastSavedAt: number | null;
  error: string | null;
  /** Przejście do logowania Google (cała strona wraca tu po zalogowaniu). */
  signIn: () => void;
  signOut: () => void;
  /** Ponowna próba połączenia, gdy konto było chwilowo niedostępne. */
  retry: () => void;
}

export const AccountContext = createContext<AccountContextValue | null>(null);

/** Ostatnio połączone konto (imię, e-mail, zdjęcie) — do wyświetlenia w trakcie łączenia i do rozpoznania zmiany konta. */
export const ACCOUNT_STORAGE_KEY = 'fliq-account';
