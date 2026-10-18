import { createContext } from 'react';
import type { Direction } from '@/types/models';

export interface DirectionContextValue {
  direction: Direction;
  setDirection: (direction: Direction) => void;
  toggleDirection: () => void;
}

export const DirectionContext = createContext<DirectionContextValue | null>(null);

export const DIRECTION_STORAGE_KEY = 'fliq-direction';
