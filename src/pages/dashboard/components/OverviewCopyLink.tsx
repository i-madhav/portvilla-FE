import { Button } from '@shared-components/ui';
import { useClipboard } from '@app/hooks/useClipboard';
import { publicProfileUrl } from '@app/lib/api';

export function OverviewCopyLink({ username }: { username: string }) {
  const { copied, copy } = useClipboard();

  return (
    <>
      <Button
        icon={copied ? 'check' : 'copy'}
        onClick={() => void copy(publicProfileUrl(username), 'Copy your agent link:')}
      >
        {copied ? 'Link copied' : 'Copy link'}
      </Button>
      <span className="pv-sr" role="status">{copied ? 'Link copied' : ''}</span>
    </>
  );
}
