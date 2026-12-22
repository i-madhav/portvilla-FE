import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAgentStackCatalog } from '@api-hooks/profile/useProfileHooks';
import { ErrorState, SettingsGroup, Skeleton } from '@shared-components/ui';
import { ROUTES } from '@routes/index';
import { useDashboard } from '../../lib/context';
import { useVoiceChange } from './VoiceChange';
import { VoiceChoices } from './VoiceChoices';
import { VoiceLanguage } from './VoiceLanguage';

/** How the agent sounds and which languages it handles. Choices save at once. */
export function VoicePanel() {
  const { profile } = useDashboard();
  const change = useVoiceChange();
  const catalog = useAgentStackCatalog();
  // Held here so it stays open while a choice inside it saves.
  const [ownOpen, setOwnOpen] = useState(() => profile.agentStack.preset === null);
  const stack = profile.agentStack;

  return (
    <div className="pv-stack">
      {catalog.data ? (
        <SettingsGroup
          title="Voice"
          description={(
            <>
              A ready-made voice also sets speed, the listening and thinking models, turn-taking, and what is understood
              and replied in. Your language and recognised terms stay.{' '}
              <Link className="pv-link" to={`${ROUTES.AGENT}/models`}>See models and listening</Link>
            </>
          )}
        >
          <VoiceChoices
            stack={stack}
            catalog={catalog.data}
            change={change}
            ownOpen={ownOpen}
            onToggleOwn={() => setOwnOpen((open) => !open)}
          />
        </SettingsGroup>
      ) : catalog.isError ? (
        <ErrorState
          title="Couldn’t load the voices"
          reason="The list of voices and languages did not arrive. Your current voice is unchanged."
          onRetry={() => void catalog.refetch()}
          retrying={catalog.isFetching}
        />
      ) : (
        <div className="pv-stack" aria-busy="true" aria-label="Loading voices">
          {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} height={56} />)}
        </div>
      )}
      {catalog.isLoading ? <Skeleton height={200} /> : <VoiceLanguage stack={stack} catalog={catalog.data} change={change} />}
    </div>
  );
}
