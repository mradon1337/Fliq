import { createContext } from 'react';
import type { Accent } from '@/lib/speech';

export interface AccentContextValue {
  accent: Accent;
  /** Czy przeglądarka ma głos dla wybranego akcentu; jeśli nie, czyta innym angielskim. */
  accentAvailable: boolean;
  setAccent: (accent: Accent) => void;
  /** Czyta słowo po angielsku wybranym akcentem. */
  say: (text: string) => void;
}

export const AccentContext = createContext<AccentContextValue | null>(null);

export const ACCENT_STORAGE_KEY = 'fliq-accent';
