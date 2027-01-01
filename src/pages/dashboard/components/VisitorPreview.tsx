import { Icon } from '@shared-components/ui';
import { publicProfileUrl } from '@app/lib/api';
import { useDashboard } from '../lib/context';

/**
 * The owner's real page, small, as a visitor gets it right now: open, asking for
 * the password, or not found. It is looked at, not used, so it takes no focus
 * and no clicks. Loaded again after each save, so a change shows once it is real.
 */
export function VisitorPreview() {
  const { profile } = useDashboard();
  const { username, updatedAt } = profile;

  return (
    <aside className="pv-visitor" aria-label="What visitors see now">
      <p className="pv-visitor-title"><Icon name="eye" size="sm" /> What visitors see now</p>
      <div className="pv-visitor-frame" ref={(node) => node?.setAttribute('inert', '')}>
        <iframe key={updatedAt} src={publicProfileUrl(username)} title="Your page, as a visitor sees it" tabIndex={-1} loading="lazy" />
      </div>
    </aside>
  );
}
