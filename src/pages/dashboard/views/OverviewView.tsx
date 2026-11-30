import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { useSessionActivity } from '@api-hooks/session/useSessionActivity';
import { Button, SectionHead } from '@shared-components/ui';
import { useClipboard } from '@app/hooks/useClipboard';
import { publicProfileUrl } from '@app/lib/api';

import { useDashboard } from '../lib/context';
import { ActivityPanel } from '../components/ActivityPanel';
import { AgentCard } from '../components/AgentCard';
import { PageHead } from '../components/PageHead';
import { SetupCard } from '../components/SetupCard';

/**
 * Overview — welcome display type with a computed headline, the setup card,
 * the agent card, and the activity log. Every number on screen is derived
 * from the rows underneath it.
 */
export function OverviewView() {
  const { profile, completeness, enabled, jumpToKnowledge } = useDashboard();
  const navigate = useNavigate();
  const activity = useSessionActivity(enabled);
  const { copied, copy } = useClipboard();

  const agentName = profile.agentPersona.agentName;
  const firstName = (profile.identity.name || profile.username).split(' ')[0];
  const isPrivate = profile.visibility === 'private';
  const url = publicProfileUrl(profile.username);

  // The fortnight count is the sum of the daily rows, so a reviewer can check
  // the headline against the chart below it.
  const fortnight = useMemo(
    () => (activity.data ? activity.data.daily.reduce((sum, day) => sum + day.count, 0) : null),
    [activity.data],
  );

  const title =
    fortnight === null
      ? `${agentName} is ready to represent ${profile.identity.name || profile.username}.`
      : fortnight === 0
        ? `Welcome back, ${firstName}. ${agentName} is waiting for its first visitor.`
        : `Welcome back, ${firstName}. ${agentName} answered ${fortnight} ${fortnight === 1 ? 'person' : 'people'} this fortnight.`;

  const lede = completeness.next
    ? `“${completeness.next.label}” is the most useful next step. ${completeness.next.rationale}`
    : 'Your agent has everything it needs to answer well. Keep the knowledge current and share the link.';

  const goToConfiguration = () => navigate(ROUTES.CONFIGURATION);

  return (
    <div className="pv-view">
      <PageHead title={title} lede={lede} loading={activity.isLoading} />

      <section className="pv-block" aria-labelledby="pv-setup-title">
        <h2 className="pv-sr" id="pv-setup-title">Setup</h2>
        <SetupCard completeness={completeness} onOpen={jumpToKnowledge} />
      </section>

      <section className="pv-block" aria-labelledby="pv-agent-title">
        <SectionHead
          id="pv-agent-title"
          eyebrow="Voice agent"
          title={`${agentName} represents ${profile.identity.name || profile.username}`}
          description="One persona, answering from the facts you keep in Knowledge."
          action={<Button iconEnd="arrow-right" onClick={() => jumpToKnowledge('identity')}>Manage knowledge</Button>}
        />
        <AgentCard
          profile={profile}
          activity={activity.data}
          activityLoading={activity.isLoading}
          onConfigure={goToConfiguration}
        />
      </section>

      <ActivityPanel
        activity={activity}
        emptyAction={
          isPrivate
            ? <Button variant="primary" icon="eye" onClick={goToConfiguration}>Make the agent shareable</Button>
            : <Button variant="primary" icon={copied ? 'check' : 'link'} onClick={() => void copy(url, 'Copy your agent link:')}>
                {copied ? 'Link copied' : 'Copy visitor link'}
              </Button>
        }
      />
    </div>
  );
}
