/**
 * Grupuje cyfry twardą spacją: 1248 → „1 248”, 10000 → „10 000”.
 * Intl dla pl-PL nie grupuje liczb czterocyfrowych, a makieta tego wymaga.
 */
export function formatNumber(value: number): string {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}
