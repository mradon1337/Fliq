/** Losowa liczba całkowita z przedziału [0, max). */
export function randomInt(max: number): number {
  return Math.floor(Math.random() * max);
}

/** Zwraca nową tablicę w losowej kolejności (Fisher–Yates). */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

/** Losuje `count` różnych elementów (lub wszystkie, jeśli jest ich mniej). */
export function sample<T>(items: readonly T[], count: number): T[] {
  if (count >= items.length) return shuffle(items);
  const picked = new Set<number>();
  while (picked.size < count) picked.add(randomInt(items.length));
  return Array.from(picked, (i) => items[i] as T);
}
