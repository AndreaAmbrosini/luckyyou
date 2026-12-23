import type { ComponentProps } from 'react';
import styles from './Button.module.css';

/** One primary button per screen (DESIGN.md); "outline" sits in the bar; "done" is the mint "Done". */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'done';

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
}

export function Button({
  variant = 'secondary',
  className,
  type = 'button',
  onClick,
  ...props
}: ButtonProps) {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(' ');
  return (
    <button
      type={type}
      className={classes}
      onClick={(event) => {
        // The main button goes on to the next step, whose own is in the same
        // place: the second click of a double click mustn't press that too.
        if (variant === 'primary' && event.detail > 1) return;
        onClick?.(event);
      }}
      {...props}
    />
  );
}
