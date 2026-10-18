import { useContext } from 'react';
import { AccentContext, type AccentContextValue } from './accentContext';

export function useAccent(): AccentContextValue {
  const ctx = useContext(AccentContext);
  if (!ctx) {
    throw new Error('useAccent musi być użyty wewnątrz <AccentProvider>.');
  }
  return ctx;
}
