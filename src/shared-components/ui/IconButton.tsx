import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@app/lib/ui/cx';
import { Icon, type IconName, type IconSize } from './Icon';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** The whole accessible name — the icon is the only visible content. */
  label: string;
  name: IconName;
  size?: IconSize;
  className?: string;
}

export function IconButton({ label, name, size = 'md', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button type={type} className={cx('pv-icon-btn pv-focusable', className)} title={label} aria-label={label} {...rest}>
      <Icon name={name} size={size} />
    </button>
  );
}
