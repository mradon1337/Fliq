import { useState } from 'react';
import type { FlashcardData, FlashcardGrade } from '@/types/models';

interface Rating {
  cardId: string;
  grade: FlashcardGrade;
}

/** Logika powtórek fiszek (Web.dc.html → `f`). */
export function useFlashcardSession(cards: readonly FlashcardData[], dueCount: number) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState<readonly Rating[]>([]);

  const card = cards[index % cards.length];
  if (!card) {
    throw new Error('useFlashcardSession: lista fiszek jest pusta.');
  }

  const left = Math.max(dueCount - index, 0);

  const flip = () => setFlipped((f) => !f);

  const rate = (grade: FlashcardGrade) => {
    setRatings((r) => [...r, { cardId: card.id, grade }]);
    setIndex((i) => i + 1);
    setFlipped(false);
  };

  return { card, index, left, flipped, ratings, flip, rate };
}
