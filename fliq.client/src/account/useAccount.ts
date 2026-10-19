import { useContext } from 'react';
import { AccountContext, type AccountContextValue } from './accountContext';

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error('useAccount musi być użyty wewnątrz <AccountProvider>.');
  }
  return ctx;
}
