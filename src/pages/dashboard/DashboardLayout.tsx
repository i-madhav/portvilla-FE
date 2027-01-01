import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAppDispatch, useAppSelector } from '@stores/store';
import { logout } from '@stores/authSlice';
import { resetProfileState } from '@stores/profileSlice';
import { ROUTES } from '@routes/index';
import { useOwnProfileQuery } from '@api-hooks/profile/useProfileHooks';
import { useQuestions } from '@api-hooks/conversation/useConversationHooks';
import { useToast } from '@app/providers/toast';
import { isApiError, publicProfileLabel, publicProfileUrl } from '@app/lib/api';
import { ErrorState, Skeleton } from '@shared-components/ui';

import './dashboard.css';
import { AppShell } from './components/AppShell';
import { DirtyGuard } from './components/DirtyGuard';
import { SaveIndicator } from './components/SaveIndicator';
import type { ShellAccount } from './components/Sidebar';
import { useAutosave } from './hooks/useAutosave';
import { useProfileCompleteness } from './hooks/useProfileCompleteness';
import { touches, type Edits } from './lib/autosave';
import type { DashboardContext } from './lib/context';
import type { KnowledgeSectionId } from './lib/knowledgeSections';
import { buildNavItems } from './lib/navItems';

/**
 * The dashboard: the app frame around the routed view. It loads the profile,
 * owns the one autosave queue, and hands each view what it needs through the
 * outlet context.
 */
export function DashboardLayout() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const { showToast, dismissToast } = useToast();
  const { accessToken } = useAppSelector((state) => state.auth);
  const query = useOwnProfileQuery(Boolean(accessToken));
  const saved = useAppSelector((state) => state.profile.data);
  const autosave = useAutosave(saved);
  const { profile, save: queueSave, commit: send, flush } = autosave;
  const completeness = useProfileCompleteness(profile);

  // Only "there is no profile" means setup was never done. Any other failure is
  // an outage, and sending an owner back to the first step of setup for one
  // told them their work was gone.
  const noProfile = isApiError(query.error) && query.error.status === 404;
  useEffect(() => {
    if (noProfile) navigate(ROUTES.ONBOARDING, { replace: true });
  }, [noProfile, navigate]);

  // The one Undo on offer. It holds the old value of what it would restore, so
  // it goes away as soon as that is edited again: pressing it then would undo
  // the later edit too.
  const undo = useRef<{ toast: string; previous: Edits } | null>(null);
  const withdrawUndo = useCallback((edits?: Edits) => {
    if (!undo.current || (edits && !touches(undo.current.previous, edits))) return;
    dismissToast(undo.current.toast);
    undo.current = null;
  }, [dismissToast]);

  const save = useCallback<DashboardContext['save']>((edits) => {
    withdrawUndo(edits);
    queueSave(edits);
  }, [queueSave, withdrawUndo]);

  const offerUndo = useCallback<DashboardContext['offerUndo']>((message, previous, restore) => {
    withdrawUndo();
    const toast = showToast({ type: 'info', title: message, message: '', action: { label: 'Undo', onAction: restore } });
    undo.current = { toast, previous };
  }, [showToast, withdrawUndo]);

  const saveWithUndo = useCallback<DashboardContext['saveWithUndo']>((message, edits, previous) => {
    queueSave(edits);
    offerUndo(message, previous, () => queueSave(previous));
  }, [offerUndo, queueSave]);

  const commit = useCallback<DashboardContext['commit']>(async (edits) => {
    try {
      await send(edits);
      withdrawUndo(edits);
      return true;
    } catch (error) {
      showToast({ type: 'error', title: 'Couldn’t save that', message: (error as Error).message });
      return false;
    }
  }, [send, showToast, withdrawUndo]);

  const jumpToKnowledge = useCallback((section: KnowledgeSectionId) => navigate(`${ROUTES.KNOWLEDGE}/${section}`), [navigate]);

  const handleLogout = useCallback(async () => {
    await flush();
    await dispatch(logout());
    // The next person to sign in here must not see this one's profile.
    dispatch(resetProfileState());
    queryClient.clear();
    navigate(ROUTES.LOGIN, { replace: true });
  }, [flush, dispatch, queryClient, navigate]);

  // For the number beside Questions. Without it the dashboard works the same.
  const waiting = useQuestions(Boolean(accessToken) && profile !== null).data?.waiting.length ?? 0;
  const items = useMemo(() => buildNavItems(profile, completeness, waiting), [profile, completeness, waiting]);

  if (!profile) {
    return (
      <AppShell items={items} account={null} onLogout={() => void handleLogout()} busy={!query.isError}>
        <div className="pv-view">
          {query.isError && !noProfile ? (
            <ErrorState
              title="Couldn’t load your dashboard"
              reason="Your profile is safe; this page just couldn’t reach it. Check your connection and try again."
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : (
            <div className="pv-stack"><Skeleton height={96} /><Skeleton height={240} /></div>
          )}
        </div>
      </AppShell>
    );
  }

  const account: ShellAccount = {
    name: profile.identity.name,
    handle: publicProfileLabel(profile.username),
    image: profile.identity.primaryImage,
    url: publicProfileUrl(profile.username),
    visibility: profile.visibility,
    accessPath: `${ROUTES.AGENT}/access`,
  };

  const context: DashboardContext = {
    profile, completeness, enabled: Boolean(accessToken), save, saveWithUndo, offerUndo, commit, jumpToKnowledge,
  };

  return (
    <DirtyGuard>
      <AppShell
        items={items}
        account={account}
        onLogout={() => void handleLogout()}
        status={<SaveIndicator status={autosave.status} onRetry={() => void flush()} />}
      >
        <Outlet context={context} />
      </AppShell>
    </DirtyGuard>
  );
}
