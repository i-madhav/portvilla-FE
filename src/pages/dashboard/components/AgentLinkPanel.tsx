import { Button, ButtonAnchor, Notice, Panel, SectionHead } from '@shared-components/ui';
import { useClipboard } from '@app/hooks/useClipboard';
import { publicProfileLabel, publicProfileUrl } from '@app/lib/api';

interface AgentLinkPanelProps {
  username: string;
  isPrivate: boolean;
}

/** The public conversation address, as an actual address, with copy and open. */
export function AgentLinkPanel({ username, isPrivate }: AgentLinkPanelProps) {
  const url = publicProfileUrl(username);
  const label = publicProfileLabel(username);
  const { copied, copy } = useClipboard();

  const share = async () => {
    if (!navigator.share) {
      await copy(url, 'Copy your agent link:');
      return;
    }
    try {
      await navigator.share({ title: label, url });
    } catch {
      // The user dismissed the sheet — not an error worth reporting.
    }
  };

  return (
    <Panel>
      <SectionHead level="h3" title="Agent link" description="Visitors open this address to talk to your agent." />
      <div className="pv-stack-tight">
        <div className="pv-address">
          <a className="pv-address-url pv-focusable" href={url} target="_blank" rel="noopener noreferrer">{label}</a>
          <div className="pv-address-actions">
            <Button icon={copied ? 'check' : 'copy'} disabled={isPrivate} onClick={() => void copy(url, 'Copy your agent link:')}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button icon="share" disabled={isPrivate} onClick={() => void share()}>Share</Button>
            <ButtonAnchor variant="primary" icon="external" href={url} target="_blank" rel="noopener noreferrer">Open visitor view</ButtonAnchor>
          </div>
        </div>
        {isPrivate ? (
          <Notice>Visitors cannot open this link while the agent is private. Choose Public or Password above to share it.</Notice>
        ) : null}
      </div>
    </Panel>
  );
}
