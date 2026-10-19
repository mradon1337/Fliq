import { createContext } from 'react';
import type { AccountUser } from '@/lib/accountApi';

/**
 * - `signed-out` — postęp tylko w tej przeglądarce,
 * - `connecting` — sprawdzanie sesji albo synchronizacja z kontem,
 * - `connected` — postęp zapisuje się na koncie,
 * - `unavailable` — sesja jest, ale serwer chwilowo nie odpowiada; postęp czeka w przeglądarce.
 */
export type AccountStatus = 'signed-out' | 'connecting' | 'connected' | 'unavailable';

export interface AccountContextValue {
  /** `false`, gdy serwer nie ma skonfigurowanego logowania — przycisk Google jest wtedy nieaktywny. */
  enabled: boolean;
  /** Serwer deweloperski bez kluczy Google — przycisk loguje na konto testowe. */
  testMode: boolean;
  status: AccountStatus;
  user: AccountUser | null;
  saving: boolean;
  /** Kiedy ostatnio zapisano postęp na koncie (ms). */
  lastSavedAt: number | null;
  error: string | null;
  signOut: () => void;
  /** Ponowna próba połączenia, gdy serwer był chwilowo niedostępny. */
  retry: () => void;
}

export const AccountContext = createContext<AccountContextValue | null>(null);

/** Ostatnio połączone konto — do wyświetlenia w trakcie łączenia i do rozpoznania zmiany konta na tym urządzeniu. */
export const ACCOUNT_STORAGE_KEY = 'fliq-account';
