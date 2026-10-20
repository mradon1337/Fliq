import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { FeedbackPanel } from '@/components/FeedbackPanel';
import { MasteryDots } from '@/components/MasteryDots';
import { RoundSummary } from '@/components/RoundSummary';
import { SpeakButton } from '@/components/SpeakButton';
import { Button, Card, OptionButton, ProgressBar } from '@/components/ui';
import { quizConfig } from '@/data/mock';
import { XP_REWARD } from '@/lib/xp';
import { useDirection } from '@/direction/useDirection';
import { useQuizRound } from '@/hooks/useQuizRound';
import { useWordProgress } from '@/progress/useWordProgress';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { deckPage, deckWords, findDeck, type DeckDefinition } from '@/lib/decks';
import { isMastered, MASTERY_TARGET, pickNextWord, wordStreak } from '@/lib/mastery';
import { buildQuizQuestion, findWord, learnableWords } from '@/lib/words';
import type { Direction, QuizQuestion, RoundAnswer } from '@/types/models';
import anim from '@/styles/animations.module.css';
import styles from './QuizPage.module.css';
import { fitText } from '@/lib/fitText';

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

export function QuizPage() {
  const { direction } = useDirection();
  // ?talia=… zawęża quiz do jednej talii
  const [params] = useSearchParams();
  const deck = findDeck(params.get('talia'));
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<readonly RoundAnswer[] | null>(null);

  if (results) {
    return (
      <RoundSummary
        results={results}
        onAgain={() => {
          setResults(null);
          setRound((r) => r + 1);
        }}
      />
    );
  }
  // Zmiana kierunku, talii albo nowa runda = świeża sesja od pierwszego pytania
  return <QuizStart key={`${direction}-${deck?.id ?? ''}-${round}`} direction={direction} deck={deck} onFinish={setResults} />;
}

/**
 * Talia zależna od postępu (trudne słowa) może być pusta — wtedy nie ma z czego układać pytań.
 * Sprawdzane raz na start sesji: gdy talia opustoszeje w trakcie rundy, runda kończy się podsumowaniem.
 */
function QuizStart(props: QuizSessionProps) {
  const words = useWords();
  const { progress } = useWordProgress();
  const [empty] = useState(() => props.deck !== undefined && deckWords(props.deck, words, progress).length === 0);
  if (props.deck && empty) return <EmptyDeck deck={props.deck} />;
  return <QuizSession {...props} />;
}

function EmptyDeck({ deck }: { deck: DeckDefinition }) {
  return (
    <div className={styles.page}>
      <title>{`${deck.name} · Quiz · Fliq`}</title>
      <Card enter="cardIn" className={styles.empty}>
        <h1 className={styles.emptyTitle}>„{deck.name}” — na razie pusto</h1>
        <p className={styles.emptyText}>{deck.description}</p>
        <div className={styles.emptyActions}>
          <Button to="/quiz">Zwykły quiz</Button>
          <Button variant="outline" to={deckPage(deck).to}>
            {deckPage(deck).label}
          </Button>
        </div>
      </Card>
    </div>
  );
}

interface QuizSessionProps {
  direction: Direction;
  deck: DeckDefinition | undefined;
  onFinish: (results: readonly RoundAnswer[]) => void;
}

function QuizSession({ direction, deck, onFinish }: QuizSessionProps) {
  const words = useWords();
  const { progress: wordProgress, record } = useWordProgress();
  const [results, setResults] = useState<readonly RoundAnswer[]>([]);

  const nextQuestion = useCallback(
    (previous: QuizQuestion | null) => {
      // W talii tylko jej słowa; poza talią najpierw słowa dodane ręcznie z wyszukiwarki
      const pool = deck ? deckWords(deck, words, wordProgress) : learnableWords(words);
      const fromQueue = deck ? undefined : (id: string) => findWord(words, id);
      return buildQuizQuestion(pickNextWord(pool, wordProgress, previous?.id, fromQueue), words, direction);
    },
    [words, wordProgress, direction, deck],
  );
  const onAnswer = useCallback(
    (q: QuizQuestion, correct: boolean) => {
      // Stan sprzed tej odpowiedzi: zalicza, jeśli to trzecia dobra z rzędu
      const mastered = correct && !isMastered(wordProgress, q.id) && wordStreak(wordProgress, q.id) + 1 >= MASTERY_TARGET;
      const answer = q.options[q.correctIndex] ?? '';
      setResults((r) => [...r, { id: q.id, prompt: q.word, answer, lang: q.lang, answerLang: q.answerLang, correct, mastered }]);
      record(q.id, correct);
    },
    [record, wordProgress],
  );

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

  // Trudne słowa mogą się skończyć przed 50. pytaniem — wtedy runda kończy się podsumowaniem wcześniej
  const deckExhausted = deck !== undefined && deckWords(deck, words, wordProgress).length === 0;
  const isLastQuestion = index + 1 >= quizConfig.roundLength || deckExhausted;

  const handleNext = () => {
    if (isLastQuestion) {
      onFinish(results);
      return;
    }
    focusWordOnNext.current = true;
    next();
  };

  return (
    <div className={styles.page}>
      <title>{deck ? `${deck.name} · Quiz · Fliq` : 'Quiz · Fliq'}</title>

      {deck && (
        <Link to="/quiz" className={styles.deck} aria-label={`Ćwiczysz: ${deck.name}. Wróć do zwykłego quizu`}>
          Ćwiczysz: {deck.name}
          <span aria-hidden="true">✕</span>
        </Link>
      )}

      <div className={styles.top}>
        <ProgressBar value={progress} label="Postęp rundy" className={styles.progress} />
        <span className={styles.count}>
          {index + 1}/{quizConfig.roundLength}
        </span>
        <span className={styles.combo}>seria {combo}x</span>
      </div>

      <Card key={question.id + index} enter="cardIn" className={styles.question}>
        {showSpeak && <SpeakButton text={englishWord} className={styles.speak} />}
        <span className={styles.label}>{question.level} · co to znaczy?</span>
        <h1 ref={wordRef} tabIndex={-1} className={styles.word} style={fitText(question.word)} lang={question.lang}>
          {question.word}
        </h1>
        {question.ipa && <span className={styles.ipa}>{question.ipa}</span>}
        <MasteryDots value={streak} max={MASTERY_TARGET} className={styles.mastery} />
        {answered && isCorrect && (
          <span className={cx(styles.xp, anim.xp)} aria-hidden="true">
            +{XP_REWARD.quiz} XP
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
              {isLastQuestion ? 'Podsumowanie' : 'Dalej'}
            </Button>
          }
        />
      )}

      <p className="sr-only" aria-live="polite">
        {answered ? `${verdict}${streakStatus}${isCorrect ? `, +${XP_REWARD.quiz} XP` : ''}` : ''}
      </p>
    </div>
  );
}
