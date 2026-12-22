import type { ReactNode } from 'react';

/** A card of setting rows under one heading. */
export function SettingsGroup({ title, description, action, children }: {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="pv-settings" aria-label={title}>
      {title ? (
        <header className="pv-settings-head">
          <div>
            <h2 className="pv-settings-title">{title}</h2>
            {description ? <p className="pv-settings-note">{description}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

/**
 * One setting: what it is on the left, its control on the right. The control
 * keeps its own accessible label (`hideLabel` on a field), because the text on
 * the left is a caption, not a `<label>`.
 */
export function SettingRow({ label, description, stacked = false, children }: {
  label: string;
  description?: ReactNode;
  /** The control needs the full width: a list, a gallery, a long text. */
  stacked?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="pv-setting" data-stacked={stacked ? 'true' : undefined}>
      <div className="pv-setting-copy">
        <p className="pv-setting-label">{label}</p>
        {description ? <p className="pv-settings-note">{description}</p> : null}
      </div>
      <div className="pv-setting-control">{children}</div>
    </div>
  );
}
