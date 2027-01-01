import { useMemo } from 'react';
import { useOwnProfileQuery } from '@api-hooks/profile/useProfileHooks';
import { Button, StatusPage } from '@shared-components/ui';
import type { ProfileDataResponseDto, PublicProfileDto } from '@typings/profileApi';
import './visit.css';
import { VisitStage } from './components/VisitStage';

/** The saved profile, as the visitor's page takes it. */
const asVisited = (profile: ProfileDataResponseDto): PublicProfileDto => ({
  ...profile,
  agentName: profile.agentPersona.agentName,
  keepsConversations: profile.agentPersona.keepConversations,
});

/**
 * The visitor's page for its owner to look round in, whoever may open it: made
 * from the owner's own profile, so a private page shows too and nobody has to
 * type a password. It makes no calls, which would use the owner's minutes.
 */
export function OwnPage() {
  const query = useOwnProfileQuery(true);
  const profile = useMemo(() => query.data && asVisited(query.data), [query.data]);

  if (profile) return <VisitStage profile={profile} preview />;
  if (query.isError) {
    return (
      <StatusPage
        title="Couldn’t load your page"
        body="What you saved is safe. Check your connection and try again."
        action={<Button variant="primary" icon="refresh" loading={query.isFetching} onClick={() => void query.refetch()}>Try again</Button>}
      />
    );
  }
  return <div className="pv-visit" aria-busy="true" aria-label="Loading" />;
}
