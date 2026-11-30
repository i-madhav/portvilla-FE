import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx } from '@app/lib/ui/cx';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'default' | 'primary' | 'ghost' | 'danger';
/** `md` is the 36px pointer control; `lg` the 44px touch control for form submits. */
export type ButtonSize = 'md' | 'lg';

interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  icon?: IconName;
  iconEnd?: IconName;
  className?: string;
}

function buttonClass({ fullWidth, className }: ButtonStyleProps) {
  return cx('pv-btn pv-focusable', fullWidth && 'pv-btn-full', className);
}

/** Icon, label, trailing icon — with the leading icon swapped for a spinner while loading. */
function Content({ icon, iconEnd, loading = false, children }: {
  icon?: IconName;
  iconEnd?: IconName;
  loading?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      {loading ? <Icon name="refresh" className="pv-btn-spin" /> : icon ? <Icon name={icon} /> : null}
      {children}
      {iconEnd && !loading ? <Icon name={iconEnd} /> : null}
    </>
  );
}

export interface ButtonProps extends ButtonStyleProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** Keeps the label and disables the control; the leading icon becomes a spinner. */
  loading?: boolean;
}

export function Button({
  variant = 'default', size = 'md', fullWidth, icon, iconEnd, className,
  loading = false, disabled, type = 'button', children, ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ fullWidth, className })}
      data-variant={variant}
      data-size={size}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <Content icon={icon} iconEnd={iconEnd} loading={loading}>{children}</Content>
    </button>
  );
}

export interface ButtonLinkProps extends ButtonStyleProps, Omit<LinkProps, 'className'> {}

/** Internal navigation with button treatment. */
export function ButtonLink({
  variant = 'default', size = 'md', fullWidth, icon, iconEnd, className, children, ...rest
}: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ fullWidth, className })} data-variant={variant} data-size={size} {...rest}>
      <Content icon={icon} iconEnd={iconEnd}>{children}</Content>
    </Link>
  );
}

export interface ButtonAnchorProps extends ButtonStyleProps, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'> {}

/** External navigation with button treatment. */
export function ButtonAnchor({
  variant = 'default', size = 'md', fullWidth, icon, iconEnd, className, children, ...rest
}: ButtonAnchorProps) {
  return (
    <a className={buttonClass({ fullWidth, className })} data-variant={variant} data-size={size} {...rest}>
      <Content icon={icon} iconEnd={iconEnd}>{children}</Content>
    </a>
  );
}
