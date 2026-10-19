import { useId } from 'react';
import { dailyGoal, goalOptions } from '@/lib/goal';
import { plural } from '@/lib/format';
import { useWordProgress } from '@/progress/useWordProgress';
import { cx } from '@/lib/cx';
import styles from './GoalPicker.module.css';

interface GoalPickerProps {
  className?: string;
  /** Po wyborze (np. zwinięcie listy na stronie głównej). */
  onPicked?: () => void;
}

/** Wybór celu dnia: ile słów zaliczać dziennie. Zapis od razu (z kontem — także na serwerze). */
export function GoalPicker({ className, onPicked }: GoalPickerProps) {
  const { progress, setGoal } = useWordProgress();
  const current = dailyGoal(progress);
  const name = useId();

  return (
    <fieldset className={cx(styles.picker, className)}>
      <legend className="sr-only">Cel dnia</legend>
      {goalOptions.map((option) => (
        <label key={option.words} className={cx(styles.option, option.words === current && styles.selected)}>
          <input
            type="radio"
            name={name}
            className={styles.input}
            checked={option.words === current}
            onChange={() => {
              setGoal(option.words);
              onPicked?.();
            }}
          />
          <span className={styles.words}>
            {option.words} {plural(option.words, 'słowo', 'słowa', 'słów')}
          </span>
          <span className={styles.label}>{option.label}</span>
          <span className={styles.hint}>{option.hint}</span>
        </label>
      ))}
    </fieldset>
  );
}
