import { useCallback, useEffect, useRef } from 'react';
import { FeedbackPanel } from '@/components/FeedbackPanel';
import { MasteryDots } from '@/components/MasteryDots';
import { SpeakButton } from '@/components/SpeakButton';
import { Button, Card, OptionButton, ProgressBar } from '@/components/ui';
import { quizConfig } from '@/data/mock';
import { useDirection } from '@/direction/useDirection';
import { useQuizRound } from '@/hooks/useQuizRound';
import { useWordProgress } from '@/progress/useWordProgress';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { MASTERY_TARGET, pickNextWord, wordStreak } from '@/lib/mastery';
import { buildQuizQuestion, findWord, learnableWords } from '@/lib/words';
import type { Direction, QuizQuestion } from '@/types/models';
import anim from '@/styles/animations.module.css';
import styles from './QuizPage.module.css';

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

export function QuizPage() {
  const { direction } = useDirection();
  // Zmiana kierunku zaczyna nową rundę z pytaniami w drugą stronę
  return <QuizSession key={direction} direction={direction} />;
}

function QuizSession({ direction }: { direction: Direction }) {
  const words = useWords();
  const { progress: wordProgress, record } = useWordProgress();

  const nextQuestion = useCallback(
    (previous: QuizQuestion | null) =>
      buildQuizQuestion(
        pickNextWord(learnableWords(words), wordProgress, previous?.id, (id) => findWord(words, id)),
        words,
        direction,
      ),
    [words, wordProgress, direction],
  );
  const onAnswer = useCallback((q: QuizQuestion, correct: boolean) => record(q.id, correct), [record]);

  const { question, index, answered, isCorrect, combo, progress, pick, next, optionState } = useQuizRound(nextQuestion, {
    ...quizConfig,
    onAnswer,
  });
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const wordRef = useRef<HTMLHeadingElement>(null);
  const focusWordOnNext = useRef(false);

  const correctLabel = question.options[question.correctIndex] ?? '';
  const streak = wordStreak(wordProgress, question.id);
  const justMastered = answered && isCorrect && streak === MASTERY_TARGET;
  const verdict = !answered ? '' : justMastered ? 'Zaliczone! Słowo opanowane' : isCorrect ? 'Brawo! Seria rośnie' : `Prawie! To: ${correctLabel}`;
  const streakStatus = justMastered ? '' : isCorrect ? `, słowo ${streak} z ${MASTERY_TARGET}` : ', licznik słowa od zera';
  // W kierunku PL → EN angielskie słowo jest odpowiedzią, więc wymowa pojawia się dopiero po wyborze
  const englishWord = question.lang === 'en' ? question.word : correctLabel;
  const showSpeak = question.lang === 'en' || answered;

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
        {showSpeak && <SpeakButton text={englishWord} className={styles.speak} />}
        <span className={styles.label}>{question.level} · co to znaczy?</span>
        <h1 ref={wordRef} tabIndex={-1} className={cx(styles.word, question.word.length > 14 && styles.long)} lang={question.lang}>
          {question.word}
        </h1>
        {question.ipa && <span className={styles.ipa}>{question.ipa}</span>}
        <MasteryDots value={streak} max={MASTERY_TARGET} className={styles.mastery} />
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
            lang={question.answerLang}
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
        {answered ? `${verdict}${streakStatus}${isCorrect ? `, +${quizConfig.xpPerAnswer} XP` : ''}` : ''}
      </p>
    </div>
  );
}
