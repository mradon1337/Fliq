/**
 * Normalizuje odpowiedź do porównania: bez wielkich liter, spacji na brzegach i polskich znaków,
 * więc „Podróż”, „podroz” i „ podróż ” są równoważne.
 */
export function normalizeAnswer(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}
