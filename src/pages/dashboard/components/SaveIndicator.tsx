import { Button, Icon } from '@shared-components/ui';
import type { SaveStatus } from '../hooks/useAutosave';

/** What became of the last edit. The only save feedback in the dashboard. */
export function SaveIndicator({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  return (
    <div className="pv-save" data-state={status.state} role="status">
      {status.state === 'saving' ? <><Icon name="refresh" size="sm" className="pv-btn-spin" /><span>Saving…</span></> : null}
      {status.state === 'saved' ? <><Icon name="check" size="sm" /><span>Saved</span></> : null}
      {status.state === 'error' ? (
        <>
          <Icon name="alert" size="sm" />
          <span className="pv-truncate" title={status.message}>Not saved: {status.message}</span>
          <Button size="sm" icon="refresh" onClick={onRetry}>Retry</Button>
        </>
      ) : null}
    </div>
  );
}
