import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import styles from './button.module.css';

type Variant = 'primary' | 'secondary' | 'icon';

const className = (variant: Variant, extra?: string) =>
  [styles['button'], styles[variant], extra].filter(Boolean).join(' ');

/** Botão. A variante `icon` precisa de `aria-label`. */
export function Button({
  variant = 'primary',
  className: extra,
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type="button" {...props} className={className(variant, extra)} />;
}

/** Ligação com aspeto de botão. */
export function ButtonLink({
  variant = 'primary',
  className: extra,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={className(variant, extra)} />;
}
