import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { Panel } from './Panel';
import { SplitShell } from './SplitShell';

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** What an account buys, said once beside every account route. */
const PROMISES: readonly { icon: IconName; text: string }[] = [
  { icon: 'mic', text: 'Visitors talk to a voice agent that knows your work.' },
  { icon: 'layers', text: 'It puts the matching project on screen while it speaks.' },
  { icon: 'check', text: 'It answers only from what you save — nothing is invented.' },
];

/** Shared shell, card, heading and footer for every account route. */
export function AuthShell({ eyebrow, title, description, children, footer }: AuthShellProps) {
  return (
    <SplitShell width="auth" label="Account" aside={<AuthPitch />}>
      <Panel className="pv-auth-card">
        <div className="pv-auth-head">
          <p className="pv-eyebrow" data-tone="accent">{eyebrow}</p>
          <h1 className="pv-hero">{title}</h1>
          <p className="pv-body">{description}</p>
        </div>
        {children}
        {footer ? <div className="pv-auth-foot">{footer}</div> : null}
      </Panel>
    </SplitShell>
  );
}

function AuthPitch() {
  return (
    <>
      <div className="pv-split-copy">
        <p className="pv-eyebrow">Portvilla</p>
        <p className="pv-display">A portfolio that talks back.</p>
      </div>
      <ul className="pv-split-points">
        {PROMISES.map((promise) => (
          <li key={promise.text}>
            <span className="pv-split-point-icon" aria-hidden="true"><Icon name={promise.icon} size="sm" /></span>
            <span className="pv-body">{promise.text}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
