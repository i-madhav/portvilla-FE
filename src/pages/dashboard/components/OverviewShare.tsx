import { Link } from 'react-router-dom';
import type { ProfileVisibility } from '@typings/profileApi';
import { ROUTES } from '@routes/index';
import { ButtonAnchor, Icon, Panel, Tag } from '@shared-components/ui';
import { publicProfileLabel, publicProfileUrl } from '@app/lib/api';
import { VISIBILITY_OPTIONS } from '@app/lib/profile/options';
import { OverviewCopyLink } from './OverviewCopyLink';

const ACCESS_NOTE: Record<ProfileVisibility, string> = {
  public: 'Anyone with the link can talk to it.',
  protected: 'Visitors need your password, so send it with the link.',
  private: 'The link shows visitors nothing. Change who can see it before you test or share.',
};

interface OverviewShareProps {
  agentName: string;
  username: string;
  visibility: ProfileVisibility;
  /** It has little more than a name to answer from. */
  knowsLittle: boolean;
}

/** Whether the agent is up, its address, and who can reach it. */
export function OverviewShare({ agentName, username, visibility, knowsLittle }: OverviewShareProps) {
  const isPrivate = visibility === 'private';
  const url = publicProfileUrl(username);

  return (
    <Panel as="section" className="pv-overview-share" aria-labelledby="pv-overview-status">
      <div className="pv-overview-share-copy">
        <div className="pv-overview-status">
          <h2 className="pv-h3" id="pv-overview-status">{agentName} is {isPrivate ? 'private' : knowsLittle ? 'live, but knows very little yet' : 'live'}</h2>
          <Tag tone={isPrivate ? 'neutral' : 'live'}>
            {VISIBILITY_OPTIONS.find((option) => option.value === visibility)?.label}
          </Tag>
        </div>
        <a className="pv-overview-address pv-link pv-focusable" href={url} target="_blank" rel="noopener noreferrer">
          <span>{publicProfileLabel(username)}</span>
          <Icon name="external" size="sm" />
          <span className="pv-sr">(opens in a new tab)</span>
        </a>
        <p className="pv-small">
          {ACCESS_NOTE[visibility]}{' '}
          {knowsLittle && !isPrivate ? 'Add a few answers before you share it. ' : null}
          <Link className="pv-overview-inline pv-link pv-focusable" to={`${ROUTES.AGENT}/access`}>Change visibility</Link>
        </p>
      </div>
      <div className="pv-overview-share-actions">
        <OverviewCopyLink username={username} />
        {isPrivate ? null : (
          <ButtonAnchor variant="action" icon="mic" href={url} target="_blank" rel="noopener noreferrer">
            Test your agent
          </ButtonAnchor>
        )}
      </div>
    </Panel>
  );
}
