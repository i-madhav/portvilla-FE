import { useSessionActivity } from '@api-hooks/session/useSessionActivity';
import { useDashboard } from '../lib/context';
import { OverviewActivity } from '../components/OverviewActivity';
import { OverviewSetup } from '../components/OverviewSetup';
import { OverviewShare } from '../components/OverviewShare';

/**
 * The owner's landing page, in the order they need it: is the agent up and how
 * to share it, what is still missing, what happened. "Test your agent" lives
 * beside the address, not in the top bar, which already has "View page".
 */
export function OverviewView() {
  const { profile, completeness, enabled, jumpToKnowledge } = useDashboard();
  const activity = useSessionActivity(enabled);
  const unfinished = completeness.done < completeness.total;

  return (
    <div className="pv-view pv-overview" data-setup={unfinished}>
      <OverviewShare
        agentName={profile.agentPersona.agentName}
        username={profile.username}
        visibility={profile.visibility}
        knowsLittle={completeness.knowsLittle}
      />
      {unfinished ? <OverviewSetup completeness={completeness} onOpen={jumpToKnowledge} /> : null}
      <OverviewActivity activity={activity} visibility={profile.visibility} />
    </div>
  );
}
