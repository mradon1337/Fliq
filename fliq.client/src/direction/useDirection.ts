import { useContext } from 'react';
import { DirectionContext, type DirectionContextValue } from './directionContext';

export function useDirection(): DirectionContextValue {
  const ctx = useContext(DirectionContext);
  if (!ctx) {
    throw new Error('useDirection musi być użyty wewnątrz <DirectionProvider>.');
  }
  return ctx;
}
