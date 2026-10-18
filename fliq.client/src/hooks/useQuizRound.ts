import { useCallback, useState } from 'react';
import type { OptionState } from '@/components/ui';
import type { QuizQuestion } from '@/types/models';

interface QuizRoundOptions {
  roundLength: number;
  startCombo: number;
  /** Wywoływane raz na pytanie, zaraz po wyborze odpowiedzi. */
  onAnswer?: (question: QuizQuestion, correct: boolean) => void;
}

/**
 * Logika quizu z 4 odpowiedziami (Web.dc.html → `q`).
 * `nextQuestion` tworzy kolejne pytanie (dostaje poprzednie, żeby nie powtórzyć słowa), więc quiz nie kończy się po jednej rundzie.
 */
export function useQuizRound(
  nextQuestion: (previous: QuizQuestion | null) => QuizQuestion,
  { roundLength, startCombo, onAnswer }: QuizRoundOptions,
) {
  const [index, setIndex] = useState(0);
  const [question, setQuestion] = useState(() => nextQuestion(null));
  const [picked, setPicked] = useState<number | null>(null);
  const [combo, setCombo] = useState(startCombo);

  const answered = picked !== null;
  const isCorrect = picked === question.correctIndex;
  const progress = ((index % roundLength) + (answered ? 1 : 0)) / roundLength;

  const pick = useCallback(
    (optionIndex: number) => {
      if (picked !== null) return;
      const correct = optionIndex === question.correctIndex;
      setPicked(optionIndex);
      setCombo((c) => (correct ? c + 1 : 0));
      onAnswer?.(question, correct);
    },
    [picked, question, onAnswer],
  );

  const next = useCallback(() => {
    setIndex((i) => i + 1);
    setQuestion(nextQuestion(question));
    setPicked(null);
  }, [nextQuestion, question]);

  const optionState = (optionIndex: number): OptionState => {
    if (!answered) return 'idle';
    if (optionIndex === question.correctIndex) return 'correct';
    return optionIndex === picked ? 'wrong' : 'idle';
  };

  return { question, index, answered, isCorrect, combo, progress, pick, next, optionState };
}
