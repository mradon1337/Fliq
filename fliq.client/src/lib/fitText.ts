import type { CSSProperties } from 'react';

/**
 * Do dużych słów (quiz, fiszki, strona słowa): liczba znaków najdłuższego wyrazu jako zmienna CSS `--chars`.
 * CSS dobiera z niej rozmiar czcionki względem szerokości karty (jednostki cqi), żeby długie słowo
 * mieściło się w jednej linii na telefonie zamiast łamać się w środku („victoriou-s”).
 */
export function fitText(text: string): CSSProperties {
  const longest = Math.max(...text.split(/\s+/).map((part) => part.length), 4);
  return { '--chars': longest } as CSSProperties;
}
