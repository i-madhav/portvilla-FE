import { Link } from 'react-router-dom';
import { cx } from '@app/lib/ui/cx';

export interface BrandProps {
  /** Hide the wordmark; the mark alone carries the name. */
  compact?: boolean;
  className?: string;
}

/**
 * The mark and the wordmark. The mark carries the spectrum ring at 1px — the
 * same motif that frames the setup card — and inverts with its ground through
 * `data-ground`. There is no orb here on purpose (decision 2026-08-23).
 */
export function Brand({ compact = false, className }: BrandProps) {
  return (
    <Link to="/" aria-label="Portvilla home" className={cx('pv-brand pv-focusable', className)}>
      <span className="pv-mark" aria-hidden="true">P</span>
      <span className={cx('pv-wordmark', compact && 'pv-sr')}>portvilla</span>
    </Link>
  );
}
