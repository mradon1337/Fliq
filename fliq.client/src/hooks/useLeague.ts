import { useEffect, useState } from 'react';
import { useAccount } from '@/account/useAccount';
import type { LeagueStanding } from '@/lib/league';
import { fetchLeague } from '@/lib/leagueApi';

/**
 * - `signed-out` — liga jest tylko dla zalogowanych (`loginEnabled`: czy w ogóle da się zalogować),
 * - `loading` — łączenie z kontem albo pobieranie rankingu,
 * - `error` — serwer nie odpowiada,
 * - `ready` — ranking bieżącego tygodnia.
 */
export type LeagueState =
  | { status: 'signed-out'; loginEnabled: boolean }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; standing: LeagueStanding };

interface Fetched {
  userId: string;
  standing: LeagueStanding | null;
}

/** Ranking ligi zalogowanego użytkownika; odświeża się po każdym zapisie postępu na koncie (XP liczy serwer). */
export function useLeague(): LeagueState {
  const { enabled, status, user, lastSavedAt } = useAccount();
  const userId = status === 'connected' ? (user?.id ?? null) : null;
  const [fetched, setFetched] = useState<Fetched | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchLeague().then(
      (standing) => {
        if (!cancelled) setFetched({ userId, standing });
      },
      // Po chwilowym błędzie zostaje ostatni ranking tego konta
      () => {
        if (!cancelled) setFetched((prev) => (prev?.userId === userId && prev.standing ? prev : { userId, standing: null }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [userId, lastSavedAt]);

  if (status === 'signed-out') return { status: 'signed-out', loginEnabled: enabled };
  if (status === 'unavailable') return { status: 'error' };
  // Wynik poprzedniego konta (wylogowanie i logowanie na inne) nie może mignąć na ekranie
  if (!userId || fetched?.userId !== userId) return { status: 'loading' };
  return fetched.standing ? { status: 'ready', standing: fetched.standing } : { status: 'error' };
}
