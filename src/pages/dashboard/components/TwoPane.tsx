import type { ReactNode } from 'react';
import { Button } from '@shared-components/ui';

interface TwoPaneProps {
  /** Names the list for a screen reader. */
  label: string;
  list: ReactNode;
  children: ReactNode;
  /** Something was picked: on a narrow screen it takes the list's place. */
  open: boolean;
  backLabel: string;
  onBack: () => void;
}

/** Pick on the left, read on the right. On a narrow screen, one at a time. */
export function TwoPane({ label, list, children, open, backLabel, onBack }: TwoPaneProps) {
  return (
    <div className="pv-two" data-open={open || undefined}>
      <section className="pv-two-list" aria-label={label}>{list}</section>
      <div className="pv-two-main">
        <div className="pv-two-back"><Button variant="tertiary" icon="chevron-left" onClick={onBack}>{backLabel}</Button></div>
        {children}
      </div>
    </div>
  );
}
