import { useCallback, useEffect, useRef } from 'react';
import { FeedbackPanel } from '@/components/FeedbackPanel';
import { Button, Card, OptionButton, ProgressBar } from '@/components/ui';
import { quizConfig } from '@/data/mock';
import { useQuizRound } from '@/hooks/useQuizRound';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { buildQuizQuestion, randomWord } from '@/lib/words';
import anim from '@/styles/animations.module.css';
import styles from './QuizPage.module.css';

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

export function QuizPage() {
  const words = useWords();
  const nextQuestion = useCallback(() => buildQuizQuestion(randomWord(words), words), [words]);
  const { question, index, answered, isCorrect, combo, progress, pick, next, optionState } = useQuizRound(nextQuestion, quizConfig);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const wordRef = useRef<HTMLHeadingElement>(null);
  const focusWordOnNext = useRef(false);

  const correctLabel = question.options[question.correctIndex] ?? '';
  const verdict = isCorrect ? 'Brawo! Seria rośnie' : `Prawie! To: ${correctLabel}`;

  // Skróty 1–4 jak na kwadracikach przy odpowiedziach
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
      const optionIndex = Number(e.key) - 1;
      if (Number.isInteger(optionIndex) && optionIndex >= 0 && optionIndex < question.options.length) {
        pick(optionIndex);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pick, question.options.length]);

  // Po odpowiedzi fokus na „Dalej”, po przejściu dalej — na nowe słowo
  useEffect(() => {
    if (answered) nextButtonRef.current?.focus();
  }, [answered]);

  useEffect(() => {
    if (focusWordOnNext.current) {
      focusWordOnNext.current = false;
      wordRef.current?.focus();
    }
  }, [index]);

  const handleNext = () => {
    focusWordOnNext.current = true;
    next();
  };

  return (
    <div className={styles.page}>
      <title>Quiz · Fliq</title>

      <div className={styles.top}>
        <ProgressBar value={progress} label="Postęp rundy" className={styles.progress} />
        <span className={styles.combo}>seria {combo}x</span>
      </div>

      <Card key={question.id + index} enter="cardIn" className={styles.question}>
        <span className={styles.label}>{question.level} · co to znaczy?</span>
        <h1 ref={wordRef} tabIndex={-1} className={styles.word} lang="en">
          {question.word}
        </h1>
        {question.ipa && <span className={styles.ipa}>{question.ipa}</span>}
        {answered && isCorrect && (
          <span className={cx(styles.xp, anim.xp)} aria-hidden="true">
            +{quizConfig.xpPerAnswer} XP
          </span>
        )}
      </Card>

      <div role="group" aria-label="Odpowiedzi" className={styles.options}>
        {question.options.map((label, k) => (
          <OptionButton
            key={`${index}-${k}`}
            label={label}
            shortcut={String(k + 1)}
            state={optionState(k)}
            disabled={answered}
            onSelect={() => pick(k)}
          />
        ))}
      </div>

      {answered && (
        <FeedbackPanel
          tone={isCorrect ? 'success' : 'error'}
          title={verdict}
          action={
            <Button ref={nextButtonRef} variant="ink" onClick={handleNext}>
              Dalej
            </Button>
          }
        />
      )}

      <p className="sr-only" aria-live="polite">
        {answered ? `${verdict}${isCorrect ? `, +${quizConfig.xpPerAnswer} XP` : ''}` : ''}
      </p>
    </div>
  );
}
