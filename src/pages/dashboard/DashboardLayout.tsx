import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@stores/store';
import { logout } from '@stores/authSlice';
import { ROUTES } from '@routes/index';
import { useOwnProfileQuery, useUpdateProfile } from '@api-hooks/profile/useProfileHooks';
import type { UpdateProfilePayload } from '@typings/profileApi';
import { publicProfileLabel, publicProfileUrl } from '@app/lib/api';

import './dashboard.css';
import { DirtyGuard } from './components/DirtyGuard';
import { PageHead } from './components/PageHead';
import { Rail, type RailAccount } from './components/Rail';
import { SandField } from './components/SandField';
import { useProfileCompleteness } from './hooks/useProfileCompleteness';
import type { DashboardContext } from './lib/context';
import { buildNavItems } from './lib/navItems';

/**
 * The dashboard shell: an animated ground, a collapsible rail sitting on it,
 * and one stage card where the routed view renders. It loads the profile,
 * guards unsaved edits, and hands each view what it needs through the outlet
 * context. Each view owns its own further requests.
 */
export function DashboardLayout() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { accessToken } = useAppSelector((state) => state.auth);
  const query = useOwnProfileQuery(Boolean(accessToken));
  const profile = useAppSelector((state) => state.profile.data);
  const updateMutation = useUpdateProfile();
  const completeness = useProfileCompleteness(profile);
  const [expanded, setExpanded] = useState(true);

  const toggle = useCallback(() => setExpanded((open) => !open), []);

  const save = useCallback(
    async (payload: UpdateProfilePayload) => {
      await updateMutation.mutateAsync(payload);
    },
    [updateMutation],
  );

  useEffect(() => {
    if (!query.isLoading && !profile) navigate(ROUTES.ONBOARDING, { replace: true });
  }, [query.isLoading, profile, navigate]);

  const jumpToKnowledge = useCallback(
    (section: string) => navigate(`${ROUTES.KNOWLEDGE}/${section}`),
    [navigate],
  );

  const handleLogout = useCallback(() => {
    void dispatch(logout());
    navigate(ROUTES.LOGIN, { replace: true });
  }, [dispatch, navigate]);

  const items = useMemo(() => buildNavItems(completeness), [completeness]);

  if (query.isLoading || !profile) {
    // The shell appears at once; only the stage waits for the profile.
    return (
      <Shell expanded={expanded}>
        <div />
        <main className="pv-stage" aria-busy="true">
          <div className="pv-view"><PageHead title="" lede=" " loading /></div>
        </main>
      </Shell>
    );
  }

  const account: RailAccount = {
    name: profile.identity.name,
    handle: publicProfileLabel(profile.username),
    image: profile.identity.primaryImage,
    url: publicProfileUrl(profile.username),
    isLive: profile.visibility !== 'private',
  };

  const context: DashboardContext = {
    profile,
    completeness,
    enabled: Boolean(accessToken),
    save,
    jumpToKnowledge,
  };

  return (
    <DirtyGuard>
      <Shell expanded={expanded}>
        <Rail items={items} expanded={expanded} onToggle={toggle} account={account} onLogout={handleLogout} />
        {/* Everything the routed view renders scrolls here, so the frame and
            rail never move. */}
        <main className="pv-stage" id="pv-stage" tabIndex={-1}>
          <Outlet context={context} />
        </main>
      </Shell>
    </DirtyGuard>
  );
}

function Shell({ expanded, children }: { expanded: boolean; children: ReactNode }) {
  return (
    <div className="pv-root">
      <SandField />
      <div className="pv-shell">
        <div className="pv-frame" data-expanded={expanded ? 'true' : 'false'}>
          {children}
        </div>
      </div>
    </div>
  );
}
