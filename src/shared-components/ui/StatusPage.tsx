import type { ReactNode } from 'react';
import { Brand } from './Brand';

/** A dead end with a way out: what happened, and one thing to do next. */
export function StatusPage({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return (
    <div className="pv-centered">
      <div className="pv-centered-brand"><Brand /></div>
      <div className="pv-centered-copy">
        <h1 className="pv-h2">{title}</h1>
        <p className="pv-body">{body}</p>
        <div className="pv-centered-actions">{action}</div>
      </div>
    </div>
  );
}
