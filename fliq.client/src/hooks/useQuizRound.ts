import { useCallback, useState } from 'react';
import type { OptionState } from '@/components/ui';
import type { QuizQuestion } from '@/types/models';

interface QuizRoundOptions {
  roundLength: number;
  startCombo: number;
}

/**
 * Logika quizu z 4 odpowiedziami (Web.dc.html → `q`).
 * `nextQuestion` tworzy kolejne pytanie, więc quiz nie kończy się po jednej rundzie.
 */
export function useQuizRound(nextQuestion: () => QuizQuestion, { roundLength, startCombo }: QuizRoundOptions) {
  const [index, setIndex] = useState(0);
  const [question, setQuestion] = useState(nextQuestion);
  const [picked, setPicked] = useState<number | null>(null);
  const [combo, setCombo] = useState(startCombo);

  const answered = picked !== null;
  const isCorrect = picked === question.correctIndex;
  const progress = ((index % roundLength) + (answered ? 1 : 0)) / roundLength;

  const pick = useCallback(
    (optionIndex: number) => {
      if (picked !== null) return;
      setPicked(optionIndex);
      setCombo((c) => (optionIndex === question.correctIndex ? c + 1 : 0));
    },
    [picked, question.correctIndex],
  );

  const next = useCallback(() => {
    setIndex((i) => i + 1);
    setQuestion(nextQuestion());
    setPicked(null);
  }, [nextQuestion]);

  const optionState = (optionIndex: number): OptionState => {
    if (!answered) return 'idle';
    if (optionIndex === question.correctIndex) return 'correct';
    return optionIndex === picked ? 'wrong' : 'idle';
  };

  return { question, index, answered, isCorrect, combo, progress, pick, next, optionState };
}
