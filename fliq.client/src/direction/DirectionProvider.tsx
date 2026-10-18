import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { Direction } from '@/types/models';
import { DIRECTION_STORAGE_KEY, DirectionContext } from './directionContext';

function readStoredDirection(): Direction {
  try {
    return localStorage.getItem(DIRECTION_STORAGE_KEY) === 'pl-en' ? 'pl-en' : 'en-pl';
  } catch {
    return 'en-pl';
  }
}

export function DirectionProvider({ children }: { children: ReactNode }) {
  const [direction, setStored] = useState<Direction>(readStoredDirection);

  const setDirection = useCallback((next: Direction) => {
    setStored(next);
    try {
      localStorage.setItem(DIRECTION_STORAGE_KEY, next);
    } catch {
      // Brak dostępu do localStorage — wybór działa do odświeżenia strony.
    }
  }, []);

  const toggleDirection = useCallback(() => setDirection(direction === 'en-pl' ? 'pl-en' : 'en-pl'), [direction, setDirection]);

  const value = useMemo(() => ({ direction, setDirection, toggleDirection }), [direction, setDirection, toggleDirection]);

  return <DirectionContext.Provider value={value}>{children}</DirectionContext.Provider>;
}
