import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import type { ThemedTone, Tone } from '@/types/models';
import anim from '@/styles/animations.module.css';
import tones from '@/styles/tones.module.css';
import styles from './Card.module.css';

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article';
  /** `surface` = biała/ciemna karta z obramowaniem, inaczej pastelowe tło. */
  tone?: 'surface' | Tone | ThemedTone;
  /** Animacja wejścia z makiety. */
  enter?: 'rise' | 'cardIn';
  /** Opóźnienie animacji wejścia w sekundach (kaskada kart). */
  delay?: number;
  children: ReactNode;
}

export function Card({ as: Tag = 'div', tone = 'surface', enter, delay, className, style, children, ...rest }: CardProps) {
  const mergedStyle: CSSProperties | undefined = delay !== undefined ? { ...style, animationDelay: `${delay}s` } : style;
  return (
    <Tag
      {...rest}
      style={mergedStyle}
      className={cx(styles.card, tone === 'surface' ? styles.surface : tones[tone], enter && anim[enter], className)}
    >
      {children}
    </Tag>
  );
}
