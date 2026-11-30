import { useEffect, useState } from 'react';
import { ErrorState, Skeleton } from '@shared-components/ui';
import { useAgentStackCatalog } from '@api-hooks/profile/useProfileHooks';
import type { SectionProps } from '../types';
import { FlowCard } from './FlowCard';
import { LanguageCard } from './LanguageCard';
import { ModelsCard } from './ModelsCard';
import { VoiceCard } from './VoiceCard';
import { VoiceSetup, type StackMode } from './VoiceSetup';

/**
 * What the agent runs on. The first card is the decision — ready-made character
 * or custom — and everything below follows from it. Language shows in both
 * modes, because it is the owner's decision whichever engine speaks. Every
 * option is rendered from the catalog the server owns — nothing about a model
 * or a voice is hardcoded here.
 */
export function AgentStackSection({ profile, save }: SectionProps) {
  const catalog = useAgentStackCatalog();
  const savedMode: StackMode = profile.agentStack.preset === null ? 'custom' : 'preset';
  // The tiles may be explored without saving, so they hold their own state and
  // snap back to the saved mode whenever a save changes it.
  const [mode, setMode] = useState<StackMode>(savedMode);
  useEffect(() => setMode(savedMode), [savedMode]);

  if (catalog.isLoading) {
    return (
      <div className="pv-stack" aria-busy="true">
        <Skeleton height={112} />
        <Skeleton height={112} />
      </div>
    );
  }
  if (catalog.isError || !catalog.data) {
    return (
      <ErrorState
        title="Couldn’t load the options"
        reason="The list of voices and models did not arrive."
        onRetry={() => void catalog.refetch()}
        retrying={catalog.isFetching}
      />
    );
  }

  const shared = { stack: profile.agentStack, catalog: catalog.data, save };
  return (
    <div className="pv-stack">
      <VoiceSetup {...shared} mode={mode} onModeChange={setMode} />
      <LanguageCard {...shared} />
      {mode === 'custom' ? (
        <>
          <VoiceCard {...shared} />
          <ModelsCard {...shared} />
          <FlowCard {...shared} />
        </>
      ) : null}
    </div>
  );
}
