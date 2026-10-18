import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cx } from '@/lib/cx';
import type { Tone } from '@/types/models';
import tones from '@/styles/tones.module.css';
import styles from './Button.module.css';

type Variant = 'cta' | 'outline' | 'ink' | 'pastel';
type Size = 'md' | 'lg' | 'xl';

interface StyleProps {
  variant?: Variant;
  size?: Size;
  /** Kolor tła dla wariantu `pastel`. */
  tone?: Tone;
  block?: boolean;
  className?: string;
}

interface CommonProps extends StyleProps {
  children: ReactNode;
}

type ButtonAsButton = CommonProps & Omit<ComponentPropsWithRef<'button'>, keyof CommonProps> & { to?: undefined };
type ButtonAsLink = CommonProps & Omit<LinkProps, keyof CommonProps | 'to'> & { to: string };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

function buttonClasses({ variant = 'cta', size = 'md', tone, block, className }: StyleProps): string {
  return cx(
    styles.button,
    styles[variant],
    styles[size],
    variant === 'pastel' && tone && tones[tone],
    block && styles.block,
    className,
  );
}

/** Przycisk; z propem `to` renderuje link react-routera o tym samym wyglądzie. */
export function Button(props: ButtonProps) {
  if (props.to !== undefined) {
    const { variant, size, tone, block, className, ...linkProps } = props;
    return <Link {...linkProps} className={buttonClasses({ variant, size, tone, block, className })} />;
  }

  const { variant, size, tone, block, className, to: _to, type = 'button', ...buttonProps } = props;
  return <button {...buttonProps} type={type} className={buttonClasses({ variant, size, tone, block, className })} />;
}
