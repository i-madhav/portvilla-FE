import { useCallback, useEffect, useMemo } from 'react';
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
import { AppShell } from './components/AppShell';
import type { ShellAccount } from './components/Sidebar';
import { useProfileCompleteness } from './hooks/useProfileCompleteness';
import type { DashboardContext } from './lib/context';
import { buildNavItems } from './lib/navItems';

/**
 * The dashboard: the app frame (sidebar, top bar, content) around the routed
 * view. It loads the profile,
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
    // The frame appears at once; only the content waits for the profile.
    return (
      <AppShell items={items} account={null} onLogout={handleLogout} busy>
        <div className="pv-view"><PageHead title="" lede=" " loading /></div>
      </AppShell>
    );
  }

  const account: ShellAccount = {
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
      <AppShell items={items} account={account} onLogout={handleLogout}>
        <Outlet context={context} />
      </AppShell>
    </DirtyGuard>
  );
}

