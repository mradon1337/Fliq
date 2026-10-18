/**
 * Grupuje cyfry twardą spacją: 1248 → „1 248”, 10000 → „10 000”.
 * Intl dla pl-PL nie grupuje liczb czterocyfrowych, a makieta tego wymaga.
 */
export function formatNumber(value: number): string {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** Polska odmiana po liczebniku: 1 słówko, 2 słówka, 5 słówek, 22 słówka, 12 słówek. */
export function plural(count: number, one: string, few: string, many: string): string {
  if (count === 1) return one;
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  return lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}
