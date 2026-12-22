import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx } from '@app/lib/ui/cx';
import { Icon, type IconName } from './Icon';

/**
 * Four tiers (docs/design.md §Buttons):
 * - `primary`   ink — the one commit of a view.
 * - `secondary` bordered — alternatives; the default, so nothing is primary by accident.
 * - `action`    violet with an icon — starts AI or voice work.
 * - `tertiary`  text — dismiss, cancel, inline links.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'action' | 'tertiary';
/** Heights follow the density: 32/36/44px expressive, 28/32/36px in the app. */
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonBaseProps {
  size?: ButtonSize;
  fullWidth?: boolean;
  iconEnd?: IconName;
  className?: string;
}

/**
 * `action` always shows what it starts, so its icon is required. Destructive
 * is a modifier, not a colour: `danger` exists only on secondary and tertiary.
 */
type ButtonTierProps =
  | { variant: 'primary'; icon?: IconName; danger?: never }
  | { variant?: 'secondary' | 'tertiary'; icon?: IconName; danger?: boolean }
  | { variant: 'action'; icon: IconName; danger?: never };

type ButtonStyleProps = ButtonBaseProps & ButtonTierProps;

function styleAttrs({ variant = 'secondary', size = 'md', fullWidth, danger, className }: ButtonBaseProps & {
  variant?: ButtonVariant;
  danger?: boolean;
}) {
  return {
    className: cx('pv-btn pv-focusable', fullWidth && 'pv-btn-full', className),
    'data-variant': variant,
    'data-size': size,
    'data-danger': danger ? 'true' : undefined,
  };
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

export type ButtonProps = ButtonStyleProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  /** Keeps the label and disables the control; the leading icon becomes a spinner. */
  loading?: boolean;
};

export function Button({
  variant, size, fullWidth, icon, iconEnd, danger, className,
  loading = false, disabled, type = 'button', children, ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      {...styleAttrs({ variant, size, fullWidth, danger, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <Content icon={icon} iconEnd={iconEnd} loading={loading}>{children}</Content>
    </button>
  );
}

export type ButtonLinkProps = ButtonStyleProps & Omit<LinkProps, 'className'>;

/** Internal navigation with button treatment. */
export function ButtonLink({
  variant, size, fullWidth, icon, iconEnd, danger, className, children, ...rest
}: ButtonLinkProps) {
  return (
    <Link {...styleAttrs({ variant, size, fullWidth, danger, className })} {...rest}>
      <Content icon={icon} iconEnd={iconEnd}>{children}</Content>
    </Link>
  );
}

export type ButtonAnchorProps = ButtonStyleProps & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'>;

/** External navigation with button treatment. */
export function ButtonAnchor({
  variant, size, fullWidth, icon, iconEnd, danger, className, children, ...rest
}: ButtonAnchorProps) {
  return (
    <a {...styleAttrs({ variant, size, fullWidth, danger, className })} {...rest}>
      <Content icon={icon} iconEnd={iconEnd}>{children}</Content>
    </a>
  );
}
