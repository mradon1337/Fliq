/** Dokąd prowadzi „Wróć” na stronie słowa — przekazywane w stanie nawigacji przez wyszukiwarkę i talie. */
export interface WordLinkState {
  backTo: string;
  backLabel: string;
}

export function readWordLinkState(state: unknown): WordLinkState | undefined {
  if (typeof state !== 'object' || state === null || !('backTo' in state) || !('backLabel' in state)) return undefined;
  const { backTo, backLabel } = state;
  return typeof backTo === 'string' && typeof backLabel === 'string' ? { backTo, backLabel } : undefined;
}
