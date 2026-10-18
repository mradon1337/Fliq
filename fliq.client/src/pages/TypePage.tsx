import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { FeedbackPanel } from '@/components/FeedbackPanel';
import { Button, Card, LetterTile } from '@/components/ui';
import { typeConfig } from '@/data/mock';
import { useTypeAnswer, type AnswerTile } from '@/hooks/useTypeAnswer';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { buildTypeTask, randomWord } from '@/lib/words';
import type { TypeTask } from '@/types/models';
import anim from '@/styles/animations.module.css';
import styles from './TypePage.module.css';

/** Dzieli kafelki na wyrazy, żeby zawijanie nie rozrywało słowa w połowie. */
function groupByWord(tiles: readonly AnswerTile[]): AnswerTile[][] {
  const groups: AnswerTile[][] = [[]];
  for (const tile of tiles) {
    if (tile.space) groups.push([]);
    else groups[groups.length - 1]?.push(tile);
  }
  return groups.filter((group) => group.length > 0);
}

export function TypePage() {
  const words = useWords();
  const [round, setRound] = useState(0);
  const [task, setTask] = useState(() => buildTypeTask(randomWord(words)));

  const next = () => {
    setTask(buildTypeTask(randomWord(words)));
    setRound((r) => r + 1);
  };

  // Nowe słowo = świeży stan kafelków i pola, więc remontujemy całą rundę
  return <TypeRound key={round} task={task} autoFocus={round > 0} onNext={next} />;
}

interface TypeRoundProps {
  task: TypeTask;
  autoFocus: boolean;
  onNext: () => void;
}

function TypeRound({ task, autoFocus, onNext }: TypeRoundProps) {
  const { value, setValue, tiles, done, wrongAttempts, hint, check } = useTypeAnswer(task.answer, task.accepted);
  const inputId = useId();
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  // Po poprawnej odpowiedzi fokus na „Dalej”
  useEffect(() => {
    if (done) nextButtonRef.current?.focus();
  }, [done]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!done) check();
  };

  const otherAnswers = task.accepted.filter((answer) => answer !== task.answer);

  // Na zmianę dwie klasy z tą samą animacją, żeby potrząsnąć przy każdym kolejnym błędzie
  const shakeClass = wrongAttempts === 0 ? undefined : wrongAttempts % 2 ? anim.bad : anim.badAgain;
  const status = done ? `Perfekcyjnie! +${typeConfig.xpPerAnswer} XP` : wrongAttempts > 0 ? `Jeszcze nie. Próba ${wrongAttempts}, spróbuj ponownie.` : '';

  return (
    <div className={styles.page}>
      <title>Wpisz sam · Fliq</title>

      <Card tone="p3" enter="cardIn" className={styles.prompt}>
        <span className={styles.label}>Przetłumacz · {task.level}</span>
        <h1 className={styles.word} lang="en">
          {task.word}
        </h1>
        <span className={styles.meta}>{task.ipa ? `${task.ipa} · ${task.partOfSpeech}` : task.partOfSpeech}</span>
      </Card>

      <div className={styles.tiles} aria-hidden="true">
        {groupByWord(tiles).map((group, g) => (
          <span key={g} className={styles.tileWord}>
            {group.map((tile, i) => (
              <LetterTile key={i} char={tile.char} revealed={tile.revealed} />
            ))}
          </span>
        ))}
      </div>

      <form className={cx(styles.form, shakeClass)} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor={inputId} className={styles.fieldLabel}>
            Twoja odpowiedź
          </label>
          <input
            id={inputId}
            className={styles.input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="wpisz po polsku…"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            lang="pl"
            autoFocus={autoFocus}
            readOnly={done}
            aria-invalid={wrongAttempts > 0 && !done ? true : undefined}
          />
        </div>
        <Button variant="outline" size="lg" onClick={hint} disabled={done}>
          Podpowiedź
        </Button>
        <Button type="submit" size="lg" disabled={done}>
          Sprawdź
        </Button>
      </form>

      {done && (
        <FeedbackPanel
          tone="success"
          title={`Perfekcyjnie! +${typeConfig.xpPerAnswer} XP`}
          detail={
            <>
              <span lang="en">{task.word}</span> = {task.answer}
              {otherAnswers.length > 0 && <> · też: {otherAnswers.join(', ')}</>}
              {task.example && (
                <>
                  {' '}
                  · „<span lang="en">{task.example}</span>” — {task.examplePl}
                </>
              )}
            </>
          }
          action={
            <Button ref={nextButtonRef} variant="ink" onClick={onNext}>
              Dalej
            </Button>
          }
        />
      )}

      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
