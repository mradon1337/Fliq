import { useState } from 'react';
import { normalizeAnswer } from '@/lib/normalize';
import { isAcceptedAnswer } from '@/lib/words';

export interface AnswerTile {
  char: string;
  revealed: boolean;
  /** Spacja między wyrazami — rysowana jako przerwa, nie kafelek. */
  space: boolean;
}

const isLetter = (char: string) => /\p{L}/u.test(char);

/**
 * Logika trybu „Wpisz sam” (Web.dc.html → `ty`).
 * Kafelki pokazują `answer`, ale za poprawne uznaje się każde tłumaczenie z `accepted`.
 */
export function useTypeAnswer(answer: string, accepted: readonly string[]) {
  const [value, setValue] = useState('');
  const [revealed, setRevealed] = useState(1);
  const [done, setDone] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);

  const letters = Array.from(answer);
  const typed = Array.from(value);

  // Litera jest odkryta po podpowiedzi albo gdy użytkownik wpisał ją na właściwej pozycji; znaki inne niż litery są zawsze widoczne
  const tiles: AnswerTile[] = letters.map((char, i) => ({
    char,
    revealed: done || !isLetter(char) || i < revealed || normalizeAnswer(typed[i] ?? '') === normalizeAnswer(char),
    space: char === ' ',
  }));

  // Podpowiedź odkrywa kolejną literę, przeskakując spacje i myślniki
  const hint = () =>
    setRevealed((r) => {
      let next = r;
      while (next < letters.length && !isLetter(letters[next] ?? '')) next++;
      return Math.min(letters.length, next + 1);
    });

  const check = (): boolean => {
    const ok = isAcceptedAnswer(value, accepted);
    if (ok) setDone(true);
    else setWrongAttempts((n) => n + 1);
    return ok;
  };

  return { value, setValue, tiles, done, wrongAttempts, hint, check };
}
