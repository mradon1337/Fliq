import { cx } from '@/lib/cx';
import styles from './LetterTile.module.css';

interface LetterTileProps {
  char: string;
  revealed: boolean;
}

export function LetterTile({ char, revealed }: LetterTileProps) {
  return <span className={cx(styles.tile, revealed && styles.revealed)}>{revealed ? char : ''}</span>;
}
