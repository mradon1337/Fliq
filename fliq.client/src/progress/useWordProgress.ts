import { useContext } from 'react';
import { ProgressContext, type ProgressContextValue } from './progressContext';

export function useWordProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useWordProgress musi być użyty wewnątrz <ProgressProvider>.');
  }
  return ctx;
}
