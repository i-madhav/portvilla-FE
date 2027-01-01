import type { ReactNode } from 'react';

interface BubbleProps {
  who: 'visitor' | 'agent';
  name: string;
  /** Show the name over it: the first time each side speaks. */
  named?: boolean;
  /** The agent did not know. */
  missed?: boolean;
  children: ReactNode;
}

/** One side of a talk, drawn like any chat: the visitor on the left, the agent on the right. */
export function Bubble({ who, name, named = false, missed = false, children }: BubbleProps) {
  return (
    <div className="pv-bubble-row" data-who={who}>
      <span className={named ? 'pv-bubble-name' : 'pv-sr'}>{name}</span>
      <p className="pv-bubble" data-missed={missed || undefined}>{children}</p>
    </div>
  );
}
